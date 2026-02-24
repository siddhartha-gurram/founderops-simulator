/**
 * Advance-quarter API: server-authoritative quarter transition.
 * Responsible for: auth, input validation, load game, runQuarter(), conditional DB update, history insert, report/runway.
 * Must guarantee: only one advance per quarter (conditional update on current_quarter); reject ended games and invalid input.
 * Relied on by: dashboard (form submit); simulation and db layers are used here.
 */
import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import * as db from "@/lib/db/games";
import { generateQuarterReport } from "@/lib/report";
import { computeRunway } from "@/lib/runway";
import { runQuarter } from "@/lib/simulation";
import type {
  AdvanceQuarterInput,
  AdvanceQuarterResult,
  ApiErrorResponse,
} from "@/types/game";

const SALARY_PCT_MIN = 70;
const SALARY_PCT_MAX = 140;
const GAME_END_QUARTER = 40;

function isGameEnded(game: { cash: number; current_quarter: number }): boolean {
  return game.cash <= 0 || game.current_quarter >= GAME_END_QUARTER;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: AdvanceQuarterInput;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Invalid JSON" },
      { status: 400 }
    );
  }

  const { price, engineers_to_hire, sales_to_hire, salary_pct } = body;

  if (typeof price !== "number" || price <= 0) {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Price must be a number greater than 0" },
      { status: 400 }
    );
  }
  if (
    typeof engineers_to_hire !== "number" ||
    engineers_to_hire < 0
  ) {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Engineers to hire must be a non-negative number" },
      { status: 400 }
    );
  }
  if (typeof sales_to_hire !== "number" || sales_to_hire < 0) {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Sales to hire must be a non-negative number" },
      { status: 400 }
    );
  }
  if (
    typeof salary_pct !== "number" ||
    salary_pct < SALARY_PCT_MIN ||
    salary_pct > SALARY_PCT_MAX
  ) {
    return NextResponse.json<ApiErrorResponse>(
      { error: `Salary % must be between ${SALARY_PCT_MIN} and ${SALARY_PCT_MAX}` },
      { status: 400 }
    );
  }

  const game = await db.getGameByUserId(supabase, user.id);
  if (!game) {
    return NextResponse.json<ApiErrorResponse>(
      { error: "No game found" },
      { status: 404 }
    );
  }

  if (isGameEnded(game)) {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Game has already ended; cannot advance quarter" },
      { status: 409 }
    );
  }

  const state = {
    cash: game.cash,
    engineers: game.engineers,
    sales_staff: game.sales_staff,
    product_quality: game.product_quality,
    current_quarter: game.current_quarter,
  };
  const result = runQuarter(state, {
    price,
    engineers_to_hire,
    sales_to_hire,
    salary_pct,
  });

  const updated = await db.updateGameIfQuarterUnchanged(
    supabase,
    game.id,
    game.current_quarter,
    {
      cash: result.cash_end,
      engineers: result.engineers,
      sales_staff: result.sales_staff,
      product_quality: result.product_quality,
      current_quarter: result.quarter + 1,
    }
  );

  if (!updated) {
    return NextResponse.json<ApiErrorResponse>(
      { error: "Quarter was already advanced; please refresh" },
      { status: 409 }
    );
  }

  await db.insertQuarterHistory(supabase, {
    game_id: game.id,
    quarter: result.quarter,
    revenue: result.revenue,
    net_income: result.net_income,
    units_sold: result.units_sold,
    engineers: result.engineers,
    sales_staff: result.sales_staff,
    cash_end: result.cash_end,
  });

  const report = generateQuarterReport(state, result);
  const runway = computeRunway(updated.cash, result.net_income);

  const payload: AdvanceQuarterResult = {
    game: updated,
    quarterResult: {
      quarter: result.quarter,
      revenue: result.revenue,
      net_income: result.net_income,
      units_sold: result.units_sold,
      engineers: result.engineers,
      sales_staff: result.sales_staff,
      cash_end: result.cash_end,
    },
    report,
    runway,
  };
  return NextResponse.json(payload);
}

import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import * as db from "@/lib/db/games";
import { INITIAL_GAME_STATE, runQuarter } from "@/lib/simulation";

/** Fixed decisions for the two seed quarters. Deterministic baseline for verification. */
const SEED_DECISION = {
  price: 100,
  engineers_to_hire: 0,
  sales_to_hire: 0,
  salary_pct: 100,
} as const;

/**
 * Development-only: reset game to a known state with 2 quarters of history.
 * Only available when NODE_ENV !== "production". Returns game id for verification.
 */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse(null, { status: 404 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const game = await db.getOrCreateGame(supabase, user.id);

  const state0 = {
    cash: INITIAL_GAME_STATE.cash,
    engineers: INITIAL_GAME_STATE.engineers,
    sales_staff: INITIAL_GAME_STATE.sales_staff,
    product_quality: INITIAL_GAME_STATE.product_quality,
    current_quarter: INITIAL_GAME_STATE.current_quarter,
  };
  const result1 = runQuarter(state0, SEED_DECISION);
  const state1 = {
    cash: result1.cash_end,
    engineers: result1.engineers,
    sales_staff: result1.sales_staff,
    product_quality: result1.product_quality,
    current_quarter: 2,
  };
  const result2 = runQuarter(state1, SEED_DECISION);

  await db.overwriteGame(supabase, game.id, {
    cash: result2.cash_end,
    engineers: result2.engineers,
    sales_staff: result2.sales_staff,
    product_quality: result2.product_quality,
    current_quarter: 3,
  });
  await db.insertQuarterHistory(supabase, {
    game_id: game.id,
    quarter: result1.quarter,
    revenue: result1.revenue,
    net_income: result1.net_income,
    units_sold: result1.units_sold,
    engineers: result1.engineers,
    sales_staff: result1.sales_staff,
    cash_end: result1.cash_end,
  });
  await db.insertQuarterHistory(supabase, {
    game_id: game.id,
    quarter: result2.quarter,
    revenue: result2.revenue,
    net_income: result2.net_income,
    units_sold: result2.units_sold,
    engineers: result2.engineers,
    sales_staff: result2.sales_staff,
    cash_end: result2.cash_end,
  });

  return NextResponse.json({ gameId: game.id });
}

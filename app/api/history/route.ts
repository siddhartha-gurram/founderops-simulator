import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import * as db from "@/lib/db/games";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "4", 10) || 4, 20);
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const game = await db.getGameByUserId(supabase, user.id);
  if (!game) {
    return NextResponse.json({ history: [] });
  }
  const history = await db.getRecentQuarterHistory(supabase, game.id, limit);
  return NextResponse.json({ history });
}

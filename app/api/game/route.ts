import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import * as db from "@/lib/db/games";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const game = await db.getOrCreateGame(supabase, user.id);
  return NextResponse.json({ game });
}

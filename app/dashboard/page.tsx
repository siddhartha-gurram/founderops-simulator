import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import * as db from "@/lib/db/games";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    redirect("/login");
  }
  const game = await db.getOrCreateGame(supabase, user.id);
  const history = await db.getRecentQuarterHistory(supabase, game.id, 4);
  return (
    <DashboardClient
      initialGame={game}
      initialHistory={history}
    />
  );
}

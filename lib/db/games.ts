/**
 * Data layer: persistence for games and quarter_history.
 * Responsible for: all reads/writes to games and quarter_history; no raw SQL in routes.
 * Must guarantee: one game per user (getOrCreateGame); advance uses updateGameIfQuarterUnchanged for race safety.
 * Relied on by: app/api/advance-quarter, app/api/game, app/api/history, app/dashboard (via API), app/api/dev/seed-test-game.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Game, QuarterHistory } from "@/types/game";
import { INITIAL_GAME_STATE } from "@/lib/simulation";

const GAMES = "games";
const QUARTER_HISTORY = "quarter_history";

/** Fetches the single game row for this user, if any. Used by advance-quarter and game API. */
export async function getGameByUserId(
  supabase: SupabaseClient,
  userId: string
): Promise<Game | null> {
  const { data, error } = await supabase
    .from(GAMES)
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data as Game | null;
}

/** Inserts a new game with initial state. Called only when the user has no game yet. */
export async function createGame(
  supabase: SupabaseClient,
  userId: string
): Promise<Game> {
  const { data, error } = await supabase
    .from(GAMES)
    .insert({
      user_id: userId,
      cash: INITIAL_GAME_STATE.cash,
      engineers: INITIAL_GAME_STATE.engineers,
      sales_staff: INITIAL_GAME_STATE.sales_staff,
      product_quality: INITIAL_GAME_STATE.product_quality,
      current_quarter: INITIAL_GAME_STATE.current_quarter,
    })
    .select()
    .single();
  if (error) throw error;
  return data as Game;
}

/** Returns existing game or creates one. Ensures every authenticated user has exactly one game. */
export async function getOrCreateGame(
  supabase: SupabaseClient,
  userId: string
): Promise<Game> {
  const existing = await getGameByUserId(supabase, userId);
  if (existing) return existing;
  return createGame(supabase, userId);
}

/** Unconditional update by game id. Not used for advance-quarter; see updateGameIfQuarterUnchanged. */
export async function updateGame(
  supabase: SupabaseClient,
  gameId: string,
  updates: {
    cash: number;
    engineers: number;
    sales_staff: number;
    product_quality: number;
    current_quarter: number;
  }
): Promise<Game> {
  const { data, error } = await supabase
    .from(GAMES)
    .update(updates)
    .eq("id", gameId)
    .select()
    .single();
  if (error) throw error;
  return data as Game;
}

/**
 * Updates the game only if current_quarter matches expectedQuarter (idempotency / race protection).
 * Returns the updated game, or null if no row was updated (e.g. double-submit or concurrent advance).
 */
export async function updateGameIfQuarterUnchanged(
  supabase: SupabaseClient,
  gameId: string,
  expectedQuarter: number,
  updates: {
    cash: number;
    engineers: number;
    sales_staff: number;
    product_quality: number;
    current_quarter: number;
  }
): Promise<Game | null> {
  const { data, error } = await supabase
    .from(GAMES)
    .update(updates)
    .eq("id", gameId)
    .eq("current_quarter", expectedQuarter)
    .select();
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return (row as Game) ?? null;
}

/** Appends one quarter result to history. Called only after a successful conditional game update. */
export async function insertQuarterHistory(
  supabase: SupabaseClient,
  row: {
    game_id: string;
    quarter: number;
    revenue: number;
    net_income: number;
    units_sold: number;
    engineers: number;
    sales_staff: number;
    cash_end: number;
  }
): Promise<QuarterHistory> {
  const { data, error } = await supabase
    .from(QUARTER_HISTORY)
    .insert(row)
    .select()
    .single();
  if (error) throw error;
  return data as QuarterHistory;
}

/** Returns the N most recent quarter rows for the game, newest first. Used for dashboard table and runway. */
export async function getRecentQuarterHistory(
  supabase: SupabaseClient,
  gameId: string,
  limit: number = 4
): Promise<QuarterHistory[]> {
  const { data, error } = await supabase
    .from(QUARTER_HISTORY)
    .select("*")
    .eq("game_id", gameId)
    .order("quarter", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as QuarterHistory[];
}

/**
 * Dev-only: overwrite game to a fixed state. Used by seed-test-game route.
 * Caller must ensure NODE_ENV !== "production".
 */
export async function overwriteGame(
  supabase: SupabaseClient,
  gameId: string,
  state: {
    cash: number;
    engineers: number;
    sales_staff: number;
    product_quality: number;
    current_quarter: number;
  }
): Promise<Game> {
  const { data, error } = await supabase
    .from(GAMES)
    .update(state)
    .eq("id", gameId)
    .select()
    .single();
  if (error) throw error;
  return data as Game;
}

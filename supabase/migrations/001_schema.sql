-- FounderOps Simulator: games and quarter_history
-- Run this in Supabase SQL Editor or via Supabase CLI.

-- Games: one per user, source of truth for current state
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cash numeric not null default 1000000,
  engineers int not null default 4,
  sales_staff int not null default 2,
  product_quality int not null default 50,
  current_quarter int not null default 1,
  created_at timestamptz not null default now(),
  unique(user_id)
);

-- Quarter history: one row per quarter played
create table if not exists public.quarter_history (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  quarter int not null,
  revenue numeric not null,
  net_income numeric not null,
  units_sold int not null,
  engineers int not null,
  sales_staff int not null,
  cash_end numeric not null,
  created_at timestamptz not null default now()
);

-- RLS: users can only access their own game and its history
alter table public.games enable row level security;
alter table public.quarter_history enable row level security;

create policy "Users can read own game"
  on public.games for select
  using (auth.uid() = user_id);

create policy "Users can insert own game"
  on public.games for insert
  with check (auth.uid() = user_id);

create policy "Users can update own game"
  on public.games for update
  using (auth.uid() = user_id);

create policy "Users can read own quarter history"
  on public.quarter_history for select
  using (
    game_id in (select id from public.games where user_id = auth.uid())
  );

create policy "Users can insert own quarter history"
  on public.quarter_history for insert
  with check (
    game_id in (select id from public.games where user_id = auth.uid())
  );

-- Index for loading history by game
create index if not exists quarter_history_game_id_quarter_idx
  on public.quarter_history (game_id, quarter desc);

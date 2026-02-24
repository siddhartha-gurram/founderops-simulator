# Architecture

## System overview

Request flow is: **client (dashboard)** → **Next.js API routes** → **simulation + data layer** → **Supabase (Postgres + Auth)**. The dashboard is server-rendered with initial game and history; it then calls the API to advance quarters. All business outcomes are computed on the server in `lib/simulation.ts`. The data layer in `lib/db/games.ts` is the only place that reads or writes the database; route handlers never execute raw SQL.

## Server-authoritative simulation

The client never calculates revenue, net income, cash, or quality. It sends decisions (price, hires, salary %) to `POST /api/advance-quarter`, which loads the current game, runs `runQuarter()` in `lib/simulation.ts`, and persists the result. This keeps a single source of truth, prevents tampering, and ensures every state change is validated and stored before the UI is updated.

## Canonical state: `games` table

The `games` table holds one row per user and is the **canonical state** for the run: cash, headcount (engineers, sales_staff), product_quality, and current_quarter. All reads for “current state” come from this table. Advances update this row; no other table is used to derive current cash or headcount.

## Historical log: `quarter_history`

Each advance appends one row to `quarter_history` with the quarter number, revenue, net_income, units_sold, headcount, and cash_end for that quarter. This table is an **event log**: append-only, used for the “last N quarters” view and for runway/report derivation. It is not used to recompute current state; `games` remains the source of truth.

## Validation and conditional updates

Inputs are validated before the simulation runs: price > 0, non-negative hires, salary_pct in [70, 140], and the game must not already be ended (cash ≤ 0 or quarter ≥ 40). The only write to `games` for an advance uses **conditional update**: `UPDATE games SET ... WHERE id = ? AND current_quarter = ?`. If another request already advanced the quarter, `current_quarter` no longer matches, so the update affects zero rows. The handler treats that as a lost race and returns 409, preventing inconsistent or duplicate state.

## Double-submit protection

Rapid double-clicks or duplicate requests both read the same game, run the same simulation, but only the first conditional update succeeds. The second gets no row updated and returns 409 with a message to refresh. No transaction or lock is required; the `WHERE current_quarter = expected` clause provides optimistic concurrency.

## Multi-user scaling

The design is already multi-user: each user has a distinct `user_id` and row in `games`, with RLS enforcing access. To scale horizontally: run multiple Next.js instances behind a load balancer; Supabase/Postgres handle concurrent connections. For higher throughput, add connection pooling (e.g. Supabase pooler), consider read replicas for dashboard loads, and keep advance-quarter writes to a single authoritative `games` row per user. No application-level changes are required for multiple users; the constraint is database connection limits and write volume per user.

# Repo guide

Short walkthrough for reviewers. Read in order.

## Start here (2 minutes)

1. **README.md** — What the project does, quick start, env vars, where simulation and APIs live.
2. **lib/simulation.ts** — The economic model: pure functions that take state + decision and return the next quarter result. No I/O.
3. **app/api/advance-quarter/route.ts** — The only place that calls `runQuarter`. Auth, validation, load game, run simulation, conditional DB update, history insert, return payload.

## Core files and why they matter

| File | Role |
|------|------|
| **lib/simulation.ts** | Business model and state transition. Guarantees: quality ∈ [0, 100], units_sold ≥ 0, cash_end finite, result.quarter = state.current_quarter. Only entry point: `runQuarter()`. |
| **app/api/advance-quarter/route.ts** | Server authority: validates input and game state, runs simulation, writes DB. Double-submit protection via conditional update. |
| **lib/db/games.ts** | Persistence boundary. All reads/writes to `games` and `quarter_history` go through here; no raw SQL in routes. |
| **types/game.ts** | Domain model: `Game`, `QuarterHistory`, `AdvanceQuarterInput`, `AdvanceQuarterResult`, `ApiErrorResponse`. |
| **quarter_history** (table) | Append-only log of quarter outcomes. Used for “last N quarters” and runway/report; current state lives in `games` only. |

## How a quarter actually progresses

1. User submits decisions (price, hires, salary %) from the dashboard.
2. **POST /api/advance-quarter** receives the body; returns 401 if not authenticated.
3. Validate: price > 0, hires ≥ 0, salary_pct ∈ [70, 140], game not ended.
4. Load game from DB (`getGameByUserId`).
5. **runQuarter(state, decision)** in `lib/simulation.ts` → result. Invariants checked inside `runQuarter`.
6. **updateGameIfQuarterUnchanged**(gameId, current_quarter, updates). If no row updated → 409 (double-submit or race).
7. **insertQuarterHistory** with the quarter result.
8. Build report and runway; return `{ game, quarterResult, report, runway }`.
9. Dashboard receives response and re-renders metrics, history table, and optional quarter report.

# FounderOps Simulator

## Overview
FounderOps Simulator is a single-player, turn-based startup operations simulator.  
Each turn represents one business quarter. The user chooses pricing, hiring, and salary decisions. The server executes a deterministic economic model, persists the resulting company state, and the UI displays financial performance and runway.

The goal is to demonstrate clear architecture, server-authoritative state transitions, and reproducible setup rather than complex UI.

## Tech Stack
- Next.js 14 (App Router, TypeScript)
- Supabase (Auth + Postgres)
- TailwindCSS

## Core Architecture
The system is **server-authoritative**.

The client collects decisions only.  
All business logic runs on the server (`/api/advance-quarter`), which:
1. Loads the current game state
2. Executes the simulation model
3. Persists state and history
4. Returns updated metrics

The simulation itself is isolated in `lib/simulation.ts` as a pure function (no database or framework dependencies).

Key files:
- `lib/simulation.ts` — quarter simulation model
- `app/api/advance-quarter/route.ts` — state transition endpoint
- `ARCHITECTURE.md` — detailed system explanation

## Running Locally (Quick Setup)

1. Create a Supabase project at https://supabase.com
2. In Supabase → SQL Editor, run the SQL in:
   `supabase/migrations/001_schema.sql`

3. From Supabase → Project Settings → API, copy:
   - Project URL
   - anon public key

4. Create `.env.local` in the project root:

NEXT_PUBLIC_SUPABASE_URL=YOUR_PROJECT_URL  
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY

5. In Supabase → Authentication → URL Configuration:
   Site URL: http://localhost:3000  
   Redirect URL: http://localhost:3000/auth/callback

6. Install and run:

npm install  
npm run dev

Open http://localhost:3000 and sign up.

## Tradeoffs
The implementation prioritizes correctness and clarity over visual complexity.  
Visualization is intentionally minimal (grid office and table history). Charts, realtime sync, and multiplayer behavior were intentionally excluded to keep the system focused on state modeling and API design.

## Additional Documentation
- `ARCHITECTURE.md` — system design decisions
- `API.md` — endpoint behavior
- `VERIFICATION.md` — validation steps

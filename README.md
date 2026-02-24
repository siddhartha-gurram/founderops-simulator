# FounderOps Simulator

## Overview
FounderOps Simulator is a single-player, turn-based startup operations simulator.  
Each turn represents one business quarter. The player makes pricing, hiring, and compensation decisions, and the server executes a deterministic economic model to update the company’s financial state.

The purpose of this project is not visual polish but to demonstrate system design, server-authoritative state transitions, and reproducible setup.

Core flow:
Sign up → Dashboard → Submit quarterly decisions → Server runs simulation → Updated metrics and runway displayed

---

## Tech Stack
- Next.js 14 (App Router, TypeScript)
- Supabase (Authentication + PostgreSQL)
- TailwindCSS

---

## Architecture

The system is **server-authoritative**.

The client collects user decisions only.  
All business logic executes on the server via:

`POST /api/advance-quarter`

The endpoint:
1. Loads the current game state from the database
2. Runs the simulation model
3. Persists updated state
4. Stores quarter history
5. Returns updated metrics

The simulation model is isolated in `lib/simulation.ts` as a pure function with no database or framework dependencies.

Key files:
- `lib/simulation.ts` — deterministic quarter model
- `app/api/advance-quarter/route.ts` — state transition endpoint
- `ARCHITECTURE.md` — detailed system explanation

---

## Running Locally (Quick Setup)

1. Create a Supabase project: https://supabase.com
2. In Supabase → SQL Editor, run:
   `supabase/migrations/001_schema.sql`

3. In Supabase → Project Settings → API, copy:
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

Then open http://localhost:3000 and sign up.

---

## What Was Built
- Email/password authentication
- Persistent per-user game state
- Server-side simulation model
- Quarter history tracking
- Financial dashboard (cash, revenue, net income, headcount, runway)
- Office visualization (role-based grid)

---

## Tradeoffs (Intentional Descoping)
To stay within the intended scope, the implementation prioritizes clarity and correctness over UI complexity.

The following were intentionally excluded:
- charts and analytics libraries
- real-time updates
- multiplayer state
- animations or complex graphics
- background jobs or scheduling

A simple table and grid visualization were used instead to focus on API design and state modeling.

---

## Known Limitations
- The economic model is intentionally simplified and deterministic.
- Assumes a single active game per user.
- No concurrency protection beyond normal session usage.
- No deployment configuration (local development focused).
- Authentication uses default Supabase behavior (no customized email templates or password recovery flows).

---

## Additional Documentation
- `ARCHITECTURE.md` — system design decisions
- `API.md` — endpoint behavior
- `VERIFICATION.md` — validation steps

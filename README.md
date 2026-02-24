## FounderOps Simulator

A persistent decision system that models operational tradeoffs in an early-stage SaaS company. Each step represents one business quarter: you set price, hiring, and salary; the server runs the economic model and persists state; the UI displays results. Built with Next.js 14 (App Router), Supabase (Auth + Postgres), and TailwindCSS.

### For take‑home reviewers

- **Tech stack**: Next.js 14 (App Router), TypeScript, Supabase (Auth + Postgres), TailwindCSS.
- **Core flow**: sign up → dashboard → choose decisions per quarter → advance quarter via API → see updated metrics and runway.
- **Secrets**: Supabase URL and anon key live only in `.env.local`, which is git‑ignored and not committed.

## Where to review first

1. **lib/simulation.ts** — Deterministic quarter model (state + decision → result); pure, no I/O.
2. **app/api/advance-quarter/route.ts** — Server-authoritative transition: validation, runQuarter, conditional update, history insert.
3. **ARCHITECTURE.md** — System overview, canonical state vs history, validation, and tradeoffs.

## Quick start (≤5 commands)

```bash
git clone <repo-url>
cd "FounderOps Simulation"
npm install
cp .env.local.example .env.local
```

Edit `.env.local` with your Supabase URL and anon key (see [Environment variables](#required-environment-variables)), then run the migration in the Supabase SQL Editor (see [Migrations](#migrations)). Finally:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign up, and use the dashboard.

## Required environment variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (Project Settings → API) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key (Project Settings → API) |

Both are required for auth and database access. No server-only secrets are needed for the app to run.

## Authentication

Supabase Auth is used with **email/password**. Sign up and login are handled by `supabase.auth.signUp` and `signInWithPassword`. Session is stored in cookies and refreshed by Next.js middleware so it persists across page reloads. The auth callback route (`/auth/callback`) exchanges the email confirmation code for a session when needed. All API routes that need the current user call `supabase.auth.getUser()` and return 401 if unauthenticated.

## Migrations

Database schema is in `supabase/migrations/001_schema.sql`. To apply it:

1. Open your [Supabase Dashboard](https://supabase.com/dashboard) and select your project.
2. Go to **SQL Editor**.
3. Paste the contents of `supabase/migrations/001_schema.sql` and run it.

This creates the `games` and `quarter_history` tables and RLS policies. There is no CLI migration runner in this repo; the SQL file is the single source of truth.

## Simulation and API

Simulation lives in `lib/simulation.ts` (`runQuarter`); the only caller is `POST /api/advance-quarter`. See [REPO_GUIDE.md](./REPO_GUIDE.md) for file-by-file orientation.

## API endpoint summary

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/advance-quarter` | Submit decisions for one quarter; returns updated game, quarter result, report, runway. |
| GET | `/api/game` | Return current game for the authenticated user (creates one if missing). |
| GET | `/api/history` | Return recent quarter history for the user’s game (`?limit=4` default, max 20). |

See [API.md](./API.md) for request/response shapes and error cases.

## Architecture and tradeoffs

See [ARCHITECTURE.md](./ARCHITECTURE.md) for system overview, server authority, canonical state vs `quarter_history`, validation, and scaling. Summary: one game per user, table (no charts), no real-time sync; double-submit returns 409; runway and report use last quarter only.


## Verifying the simulation

1. **Seed route (dev only)** — While logged in, open `http://localhost:3000/api/dev/seed-test-game`. Expect `{ "gameId": "..." }`. Refresh dashboard: quarter 3 and two history rows.
2. **Sanity script** — Run `npm run sanity`. Expect one line per quarter and "Sanity check passed."
3. For step-by-step checks and scenario expectations, see [VERIFICATION.md](./VERIFICATION.md).

---

## Running the project from a fresh clone

These steps assume the reviewer has never used Supabase.

1. **Clone and install**
   ```bash
   git clone <repo-url>
   cd "FounderOps Simulation"
   npm install
   ```

2. **Create a Supabase project**
   - Go to [supabase.com](https://supabase.com) and sign in (or create an account).
   - Click **New project**, choose an organization, set a name and database password, and pick a region. Wait for the project to be ready.

3. **Apply the database schema**
   - In the Supabase dashboard, open your project.
   - In the left sidebar, click **SQL Editor**.
   - Click **New query**, then open `supabase/migrations/001_schema.sql` from this repo in a text editor, copy its full contents, and paste into the SQL Editor.
   - Click **Run**. You should see “Success. No rows returned.” The `games` and `quarter_history` tables and RLS policies are now created.

4. **Get API credentials**
   - In the left sidebar, click **Project Settings** (gear icon), then **API**.
   - Copy the **Project URL** and the **anon public** key (under “Project API keys”).

5. **Configure environment**
   ```bash
   cp .env.local.example .env.local
   ```
   Open `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL from step 4  
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon public key from step 4  

6. **Start the app**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000). Click **Sign up**, create an account (email + password), then open the dashboard. You can advance quarters and see metrics, runway, and the quarterly report.

7. **Optional: typecheck and lint**
   ```bash
   npm run typecheck
   npm run lint
   ```

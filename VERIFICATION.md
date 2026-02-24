# Verification guide

This document describes how to confirm the simulation behaves as intended. It is intended for reviewers and does not replace automated tests.

## Manually validated behaviors

The following were verified during development:

- **Auth and session** — Login and signup persist session across refresh; dashboard loads only when authenticated.
- **Game lifecycle** — First dashboard visit creates a game with initial state ($1M cash, 4 engineers, 2 sales, quality 50, quarter 1); subsequent loads show the same game.
- **Advance quarter** — Submitting decisions updates cash, headcount, quality, and quarter; last-quarter revenue and net income appear in metrics; history table shows the new row.
- **Runway** — When last quarter has negative net income, runway shows a finite number of quarters; when profitable, it shows "Profitable."
- **Game end** — Cash ≤ 0 shows "Company Shut Down"; reaching quarter 40 with positive cash shows "Successful Exit" and cumulative profit.
- **Double-submit** — Advancing twice in quick succession: the second request returns 409 and state does not advance twice.
- **Validation** — Invalid inputs (e.g. negative price, salary_pct &lt; 70 or &gt; 140) return 400 with a clear error message.

## Quick verification (under 5 minutes)

1. **Start the app** — `npm run dev`, open http://localhost:3000, sign up or log in.
2. **Seed a baseline (optional)** — While dev server is running, in another terminal:  
   `curl -X GET http://localhost:3000/api/dev/seed-test-game -b "your-session-cookie"`  
   Or after logging in, open in browser: `http://localhost:3000/api/dev/seed-test-game`.  
   You should see `{ "gameId": "..." }`. Refresh the dashboard; you should see a game at quarter 3 with 2 quarters of history.
3. **Run sanity script** — `npm run sanity`. Expect 8–10 quarters of metrics in the log and a final line like "Sanity check passed."
4. **Spot-check one scenario** — On the dashboard, try **Conservative strategy**: price 80, 0 hires, salary 100%. Advance 2–3 quarters. You should see positive or near-positive net income and runway "Profitable" or a high quarter count.
5. **Check invariants** — In the metrics and history table, confirm: cash is a normal number, revenue/net income are numbers, units sold ≥ 0, headcount non-negative. No NaN or "Company Shut Down" unless you deliberately burn cash.

## Example scenarios and expected outcomes

### A. Conservative strategy

**Inputs**

- Price: moderate (e.g. 80–120)
- Engineers to hire: 0
- Sales to hire: 0
- Salary %: 100 (or 90–110)

**Expected system behavior**

- Low payroll (no new hires); demand and revenue stay modest but positive.
- Net income is positive or near zero; cash declines slowly or grows slightly.
- Runway is "Profitable" or a large number of quarters.

**What to observe on the dashboard**

- Cash remains close to or above $1M for several quarters.
- Revenue (last quarter) and net income (last quarter) are small positive (or small negative) numbers.
- Runway shows "Profitable" or many quarters.
- Quarter report may mention "Demand and revenue are growing" or "Revenue was generated."

---

### B. Aggressive hiring

**Inputs**

- Price: e.g. 100
- Engineers to hire: 5–10
- Sales to hire: 5–10
- Salary %: 100

**Expected system behavior**

- Payroll and one-time hire costs rise sharply.
- Revenue may increase over time (more sales capacity, quality improves) but not enough to offset cost in early quarters.
- Net income becomes strongly negative; cash shrinks quickly.
- Runway drops to a low number of quarters; eventually cash can go to zero and trigger "Company Shut Down."

**What to observe on the dashboard**

- After 1–2 quarters: net income (last quarter) clearly negative, cash decreasing.
- Runway shows a small number of quarters (e.g. &lt; 10).
- Quarter report mentions "Payroll increased with new hires" and "burning cash."
- Continuing this strategy leads to shrinking cash and possibly "Company Shut Down."

---

### C. Overpricing

**Inputs**

- Price: very high (e.g. 5000–50000)
- Engineers to hire: 0
- Sales to hire: 0
- Salary %: 100

**Expected system behavior**

- Demand formula reduces demand as price increases; at very high price, demand goes to zero.
- Units sold become zero (or very small); revenue collapses.
- Net income is strongly negative (payroll unchanged, no revenue).
- Cash decreases every quarter; runway shortens.

**What to observe on the dashboard**

- Revenue (last quarter) is zero or very low.
- Units sold in the history table are 0 or negligible.
- Net income (last quarter) is negative (payroll only).
- Runway drops; quarter report may mention "burning cash" and lack of revenue growth.

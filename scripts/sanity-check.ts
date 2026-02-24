/**
 * Quick sanity check: run 8–10 quarters with varying decisions and verify
 * the simulation never produces NaN, negative units_sold, or quality > 100.
 * Run with: npm run sanity
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { INITIAL_GAME_STATE, runQuarter } = require("../lib/simulation");
type GameState = import("../lib/simulation").GameState;
type QuarterDecision = import("../lib/simulation").QuarterDecision;

function isFiniteNumber(n: number): boolean {
  return typeof n === "number" && Number.isFinite(n);
}

function runSanityCheck(): void {
  const scenarios: { name: string; decision: QuarterDecision }[] = [
    { name: "conservative", decision: { price: 80, engineers_to_hire: 0, sales_to_hire: 0, salary_pct: 100 } },
    { name: "moderate price", decision: { price: 150, engineers_to_hire: 0, sales_to_hire: 1, salary_pct: 100 } },
    { name: "aggressive hire", decision: { price: 100, engineers_to_hire: 2, sales_to_hire: 2, salary_pct: 110 } },
    { name: "high price", decision: { price: 500, engineers_to_hire: 0, sales_to_hire: 0, salary_pct: 100 } },
    { name: "low salary", decision: { price: 100, engineers_to_hire: 0, sales_to_hire: 0, salary_pct: 70 } },
    { name: "high salary", decision: { price: 120, engineers_to_hire: 0, sales_to_hire: 0, salary_pct: 140 } },
    { name: "no hires", decision: { price: 100, engineers_to_hire: 0, sales_to_hire: 0, salary_pct: 100 } },
    { name: "one more", decision: { price: 90, engineers_to_hire: 1, sales_to_hire: 0, salary_pct: 100 } },
    { name: "sales only", decision: { price: 100, engineers_to_hire: 0, sales_to_hire: 2, salary_pct: 100 } },
    { name: "final", decision: { price: 100, engineers_to_hire: 0, sales_to_hire: 0, salary_pct: 100 } },
  ];

  let state: GameState = {
    cash: INITIAL_GAME_STATE.cash,
    engineers: INITIAL_GAME_STATE.engineers,
    sales_staff: INITIAL_GAME_STATE.sales_staff,
    product_quality: INITIAL_GAME_STATE.product_quality,
    current_quarter: INITIAL_GAME_STATE.current_quarter,
  };

  for (let i = 0; i < scenarios.length; i++) {
    const { name, decision } = scenarios[i];
    const result = runQuarter(state, decision);

    if (!isFiniteNumber(result.cash_end)) {
      throw new Error(`Sanity check failed: cash_end is NaN or not a number at quarter ${result.quarter} (${name})`);
    }
    if (result.units_sold < 0) {
      throw new Error(`Sanity check failed: units_sold negative (${result.units_sold}) at quarter ${result.quarter} (${name})`);
    }
    if (result.product_quality < 0 || result.product_quality > 100) {
      throw new Error(`Sanity check failed: product_quality out of range (${result.product_quality}) at quarter ${result.quarter} (${name})`);
    }

    process.stdout.write(
      `Q${result.quarter} (${name}): cash=${result.cash_end.toLocaleString()} revenue=${result.revenue.toLocaleString()} quality=${result.product_quality} units=${result.units_sold}\n`
    );

    state = {
      cash: result.cash_end,
      engineers: result.engineers,
      sales_staff: result.sales_staff,
      product_quality: result.product_quality,
      current_quarter: result.quarter + 1,
    };
  }

  process.stdout.write("Sanity check passed.\n");
}

runSanityCheck();

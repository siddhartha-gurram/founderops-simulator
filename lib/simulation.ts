/**
 * Simulation: deterministic quarter model (quality, demand, units, revenue, payroll, cash).
 * Responsible for: state transition from (state, decision) → QuarterResult. Pure, no I/O.
 * Must guarantee: product_quality ∈ [0, 100], units_sold ≥ 0, cash_end finite, result.quarter = state.current_quarter.
 * Relied on by: app/api/advance-quarter (only caller), scripts/sanity-check.ts, app/api/dev/seed-test-game.
 */

const INDUSTRY_AVERAGE_SALARY = 30000;
const NEW_HIRE_COST_PER_PERSON = 5000;
const PRODUCT_QUALITY_MAX = 100;
const QUALITY_GAIN_PER_ENGINEER = 0.5;
const DEMAND_QUALITY_FACTOR = 10;
const DEMAND_PRICE_SENSITIVITY = 0.0001;
const SALES_CONVERSION_FACTOR = 0.5;

export interface GameState {
  cash: number;
  engineers: number;
  sales_staff: number;
  product_quality: number;
  current_quarter: number;
}

export interface QuarterDecision {
  price: number;
  engineers_to_hire: number;
  sales_to_hire: number;
  salary_pct: number; // 70–140
}

export interface QuarterResult {
  quarter: number;
  revenue: number;
  net_income: number;
  units_sold: number;
  engineers: number;
  sales_staff: number;
  cash_end: number;
  product_quality: number;
}

/** Quality improves with engineering capacity; capped so product cannot exceed max. */
export function computeQuality(state: GameState): number {
  const next = state.product_quality + state.engineers * QUALITY_GAIN_PER_ENGINEER;
  return Math.min(next, PRODUCT_QUALITY_MAX);
}

/** Demand reflects product appeal and price sensitivity; cannot be negative. */
export function computeDemand(quality: number, price: number): number {
  const raw = quality * DEMAND_QUALITY_FACTOR - price * DEMAND_PRICE_SENSITIVITY;
  return Math.max(0, raw);
}

/** Units sold scale with demand and sales capacity. */
export function computeUnitsSold(demand: number, salesStaff: number): number {
  return Math.floor(demand * salesStaff * SALES_CONVERSION_FACTOR);
}

/** Payroll is headcount times salary; salary is a percentage of industry benchmark. */
export function computePayroll(
  engineers: number,
  salesStaff: number,
  salaryPct: number
): number {
  const salaryPerPerson = (salaryPct / 100) * INDUSTRY_AVERAGE_SALARY;
  return salaryPerPerson * (engineers + salesStaff);
}

export interface FinancialsInput {
  revenue: number;
  payroll: number;
  previousCash: number;
  newHiresCount: number;
}

/** End-of-quarter cash: prior cash plus P&L minus one-time hire costs. */
export function computeFinancials(input: FinancialsInput): {
  net_income: number;
  cash_end: number;
} {
  const net_income = input.revenue - input.payroll;
  const newHireCost = input.newHiresCount * NEW_HIRE_COST_PER_PERSON;
  const cash_end = input.previousCash + net_income - newHireCost;
  return { net_income, cash_end };
}

/**
 * Runs one quarter of the simulation. Pure function: no DB or I/O.
 * Composes helpers so the flow is explicit: quality → demand → units → revenue → payroll → financials.
 * Headcount after this quarter = state headcount + hires; quality uses start-of-quarter engineers only.
 */
export function runQuarter(
  state: GameState,
  decision: QuarterDecision
): QuarterResult {
  const product_quality = computeQuality(state);
  const engineers = state.engineers + decision.engineers_to_hire;
  const sales_staff = state.sales_staff + decision.sales_to_hire;

  const demand = computeDemand(product_quality, decision.price);
  const units_sold = computeUnitsSold(demand, sales_staff);
  const revenue = decision.price * units_sold;
  const payroll = computePayroll(
    engineers,
    sales_staff,
    decision.salary_pct
  );
  const { net_income, cash_end } = computeFinancials({
    revenue,
    payroll,
    previousCash: state.cash,
    newHiresCount: decision.engineers_to_hire + decision.sales_to_hire,
  });

  const result: QuarterResult = {
    quarter: state.current_quarter,
    revenue,
    net_income,
    units_sold,
    engineers,
    sales_staff,
    cash_end,
    product_quality,
  };

  assertSimulationInvariants(state, result);
  return result;
}

/**
 * Safety guards: throw if the simulation produced impossible values.
 * Not user-facing validation; catches logic bugs.
 */
function assertSimulationInvariants(
  state: GameState,
  result: QuarterResult
): void {
  if (
    typeof result.product_quality !== "number" ||
    result.product_quality < 0 ||
    result.product_quality > PRODUCT_QUALITY_MAX
  ) {
    throw new Error(
      `Simulation invariant: product_quality must be in [0, ${PRODUCT_QUALITY_MAX}], got ${result.product_quality}`
    );
  }
  if (result.units_sold < 0) {
    throw new Error(
      `Simulation invariant: units_sold must be non-negative, got ${result.units_sold}`
    );
  }
  if (typeof result.cash_end !== "number" || Number.isNaN(result.cash_end)) {
    throw new Error(
      `Simulation invariant: cash_end must be a finite number, got ${result.cash_end}`
    );
  }
  if (result.quarter !== state.current_quarter) {
    throw new Error(
      `Simulation invariant: result.quarter must equal state.current_quarter (${state.current_quarter}), got ${result.quarter}`
    );
  }
}

export const INITIAL_GAME_STATE: Omit<GameState, "cash"> & { cash: number } = {
  cash: 1_000_000,
  engineers: 4,
  sales_staff: 2,
  product_quality: 50,
  current_quarter: 1,
};

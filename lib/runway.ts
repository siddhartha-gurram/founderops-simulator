/**
 * Runway: quarters of operation until cash runs out if last quarter's burn continues.
 * Burn = negative net income (cash consumed in a quarter).
 */

export type RunwayResult =
  | { kind: "profitable" }
  | { kind: "runway"; quarters: number };

/**
 * Returns runway in quarters, or "Profitable" if last quarter was not burning cash.
 * If there is no prior quarter or net income was zero/positive, returns profitable.
 */
export function computeRunway(
  cash: number,
  lastQuarterNetIncome: number | null
): RunwayResult {
  if (lastQuarterNetIncome === null || lastQuarterNetIncome >= 0) {
    return { kind: "profitable" };
  }
  const burn = -lastQuarterNetIncome;
  if (burn <= 0) return { kind: "profitable" };
  const quarters = cash / burn;
  return { kind: "runway", quarters };
}

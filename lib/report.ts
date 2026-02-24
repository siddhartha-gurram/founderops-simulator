/**
 * Human-readable quarterly report based on state change and result.
 * Used to surface key drivers (quality, hiring, burn, demand) in 2–4 sentences.
 */

import type { GameState } from "@/lib/simulation";
import type { QuarterResult } from "@/lib/simulation";

export function generateQuarterReport(
  previousState: GameState,
  result: QuarterResult
): string {
  const sentences: string[] = [];

  const qualityIncreased = result.product_quality > previousState.product_quality;
  if (qualityIncreased) {
    sentences.push("Product quality improved thanks to engineering capacity.");
  }

  const totalHires =
    (result.engineers - previousState.engineers) +
    (result.sales_staff - previousState.sales_staff);
  if (totalHires > 0) {
    sentences.push("Payroll increased with new hires.");
  }

  if (result.net_income < 0) {
    sentences.push("The company is burning cash this quarter.");
  }

  // Revenue growth vs prior implied revenue (we don't have prior revenue in state; use "revenue" as demand signal)
  if (result.revenue > 0 && (qualityIncreased || result.units_sold > 0)) {
    sentences.push("Demand and revenue are growing.");
  } else if (result.revenue > 0) {
    sentences.push("Revenue was generated this quarter.");
  }

  if (sentences.length === 0) {
    return "Quarter complete. No major changes.";
  }
  return sentences.slice(0, 4).join(" ");
}

/** Shape of JSON error responses from API routes. */
export interface ApiErrorResponse {
  error: string;
}

export interface Game {
  id: string;
  user_id: string;
  cash: number;
  engineers: number;
  sales_staff: number;
  product_quality: number;
  current_quarter: number;
  created_at: string;
}

export interface QuarterHistory {
  id: string;
  game_id: string;
  quarter: number;
  revenue: number;
  net_income: number;
  units_sold: number;
  engineers: number;
  sales_staff: number;
  cash_end: number;
  created_at: string;
}

export interface AdvanceQuarterInput {
  price: number;
  engineers_to_hire: number;
  sales_to_hire: number;
  salary_pct: number;
}

export interface AdvanceQuarterResult {
  game: Game;
  quarterResult: {
    quarter: number;
    revenue: number;
    net_income: number;
    units_sold: number;
    engineers: number;
    sales_staff: number;
    cash_end: number;
  };
  report: string;
  runway: { kind: "profitable" } | { kind: "runway"; quarters: number };
}

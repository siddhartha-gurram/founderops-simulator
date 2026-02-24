# API reference

All API routes require an authenticated user. Unauthenticated requests receive `401 Unauthorized`. Responses are JSON.

---

## POST /api/advance-quarter

Advances the current run by one quarter using the provided decisions, runs the simulation, updates the canonical game state, and appends a row to quarter history.

### Request

**Headers:** `Content-Type: application/json`

**Body:**

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| `price` | number | yes | > 0 |
| `engineers_to_hire` | number | yes | ≥ 0 |
| `sales_to_hire` | number | yes | ≥ 0 |
| `salary_pct` | number | yes | 70 ≤ value ≤ 140 |

**Example:**

```json
{
  "price": 100,
  "engineers_to_hire": 0,
  "sales_to_hire": 1,
  "salary_pct": 100
}
```

### Response (200)

| Field | Description |
|-------|-------------|
| `game` | Updated game row (cash, engineers, sales_staff, product_quality, current_quarter, etc.) |
| `quarterResult` | Outcome for the quarter just played (quarter, revenue, net_income, units_sold, engineers, sales_staff, cash_end) |
| `report` | Human-readable 2–4 sentence summary of the quarter |
| `runway` | Either `{ "kind": "profitable" }` or `{ "kind": "runway", "quarters": number }` |

**Example:**

```json
{
  "game": {
    "id": "uuid",
    "user_id": "uuid",
    "cash": 950000,
    "engineers": 4,
    "sales_staff": 3,
    "product_quality": 52,
    "current_quarter": 2,
    "created_at": "2025-01-01T00:00:00Z"
  },
  "quarterResult": {
    "quarter": 1,
    "revenue": 12000,
    "net_income": -50000,
    "units_sold": 120,
    "engineers": 4,
    "sales_staff": 3,
    "cash_end": 950000
  },
  "report": "Product quality improved thanks to engineering capacity. Payroll increased with new hires. The company is burning cash this quarter.",
  "runway": { "kind": "runway", "quarters": 19 }
}
```

### Error cases

| Status | Condition | Body |
|--------|-----------|------|
| 400 | Invalid JSON | `{ "error": "Invalid JSON" }` |
| 400 | `price` missing, not a number, or ≤ 0 | `{ "error": "Price must be a number greater than 0" }` |
| 400 | `engineers_to_hire` or `sales_to_hire` missing, not a number, or negative | `{ "error": "Engineers to hire must be a non-negative number" }` or same for sales |
| 400 | `salary_pct` outside 70–140 | `{ "error": "Salary % must be between 70 and 140" }` |
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |
| 404 | No game for user | `{ "error": "No game found" }` |
| 409 | Game already ended (cash ≤ 0 or quarter ≥ 40) | `{ "error": "Game has already ended; cannot advance quarter" }` |
| 409 | Quarter already advanced (e.g. double-submit) | `{ "error": "Quarter was already advanced; please refresh" }` |

---

## GET /api/game

Returns the current run for the authenticated user. If none exists, a new game is created with initial state (e.g. $1M cash, 4 engineers, 2 sales) and then returned.

### Request

No body. Session is inferred from cookies.

### Response (200)

| Field | Description |
|-------|-------------|
| `game` | Single game object (id, user_id, cash, engineers, sales_staff, product_quality, current_quarter, created_at) |

**Example:**

```json
{
  "game": {
    "id": "uuid",
    "user_id": "uuid",
    "cash": 1000000,
    "engineers": 4,
    "sales_staff": 2,
    "product_quality": 50,
    "current_quarter": 1,
    "created_at": "2025-01-01T00:00:00Z"
  }
}
```

### Error cases

| Status | Condition | Body |
|--------|-----------|------|
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |

---

## GET /api/history

Returns the most recent quarter history entries for the authenticated user’s game, newest first.

### Request

**Query parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | number | 4 | Number of quarters to return (capped at 20) |

**Example:** `GET /api/history?limit=4`

### Response (200)

| Field | Description |
|-------|-------------|
| `history` | Array of quarter history rows (id, game_id, quarter, revenue, net_income, units_sold, engineers, sales_staff, cash_end, created_at) |

If the user has no game, `history` is an empty array.

**Example:**

```json
{
  "history": [
    {
      "id": "uuid",
      "game_id": "uuid",
      "quarter": 2,
      "revenue": 15000,
      "net_income": -40000,
      "units_sold": 150,
      "engineers": 4,
      "sales_staff": 3,
      "cash_end": 910000,
      "created_at": "2025-01-01T00:00:00Z"
    }
  ]
}
```

### Error cases

| Status | Condition | Body |
|--------|-----------|------|
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |

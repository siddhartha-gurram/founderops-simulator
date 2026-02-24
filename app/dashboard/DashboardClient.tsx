"use client";

import { useState } from "react";
import type { Game, QuarterHistory } from "@/types/game";
import { computeRunway } from "@/lib/runway";
import Link from "next/link";

const DESK_GRID_SIZE = 20; // total desks to show in office viz

interface DashboardClientProps {
  initialGame: Game;
  initialHistory: QuarterHistory[];
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function formatRunway(runway: { kind: "profitable" } | { kind: "runway"; quarters: number }): string {
  if (runway.kind === "profitable") return "Profitable";
  const q = runway.quarters;
  if (q < 1) return "<1 quarter";
  if (q === 1) return "1 quarter";
  return `${Math.floor(q)} quarters`;
}

export function DashboardClient({
  initialGame,
  initialHistory,
}: DashboardClientProps) {
  const [game, setGame] = useState(initialGame);
  const [history, setHistory] = useState(initialHistory);
  const [price, setPrice] = useState(100);
  const [engineersToHire, setEngineersToHire] = useState(0);
  const [salesToHire, setSalesToHire] = useState(0);
  const [salaryPct, setSalaryPct] = useState(100);
  const [advancing, setAdvancing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastReport, setLastReport] = useState<string | null>(null);

  const isShutDown = game.cash <= 0;
  const isSuccessExit = game.current_quarter >= 40 && game.cash > 0;
  const gameEnded = isShutDown || isSuccessExit;
  const cumulativeProfit = game.cash - 1_000_000;

  async function advanceQuarter() {
    setError(null);
    setLastReport(null);
    setAdvancing(true);
    try {
      const res = await fetch("/api/advance-quarter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price,
          engineers_to_hire: engineersToHire,
          sales_to_hire: salesToHire,
          salary_pct: salaryPct,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data?.error === "string"
            ? data.error
            : "Failed to advance quarter. Please try again."
        );
        return;
      }
      setGame(data.game);
      setHistory((prev) => [
        { ...data.quarterResult, id: `q-${data.quarterResult.quarter}` },
        ...prev.filter((h) => h.quarter !== data.quarterResult.quarter),
      ].slice(0, 4));
      setEngineersToHire(0);
      setSalesToHire(0);
      if (data.report) setLastReport(data.report);
    } finally {
      setAdvancing(false);
    }
  }

  const lastResult = history[0];
  const runway = computeRunway(
    game.cash,
    lastResult ? lastResult.net_income : null
  );
  const engineers = game.engineers;
  const salesStaff = game.sales_staff;
  const desks = Array.from({ length: DESK_GRID_SIZE }, (_, i) => {
    if (i < engineers) return "engineer";
    if (i < engineers + salesStaff) return "sales";
    return "empty";
  });

  return (
    <main className="min-h-screen p-6 max-w-4xl mx-auto">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600">Q{game.current_quarter}</span>
          <Link
            href="/"
            className="text-sm text-slate-600 hover:text-slate-800"
            onClick={async (e) => {
              e.preventDefault();
              try {
                const { createClient } = await import("@/lib/supabase/client");
                await createClient().auth.signOut();
              } finally {
                window.location.href = "/";
              }
            }}
          >
            Sign out
          </Link>
        </div>
      </header>

      {gameEnded && (
        <div
          className={`mb-6 p-4 rounded-lg ${
            isShutDown ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
          }`}
        >
          <p className="font-semibold">
            {isShutDown
              ? "Company Shut Down"
              : "Successful Exit"}
          </p>
          {isSuccessExit && (
            <p className="text-sm mt-1">
              Cumulative profit: {formatCurrency(cumulativeProfit)}
            </p>
          )}
        </div>
      )}

      <section className="grid gap-6 md:grid-cols-2 mb-8">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <h2 className="font-semibold text-slate-800 mb-3">Metrics</h2>
          <table className="w-full text-sm">
            <tbody>
              <tr>
                <td className="text-slate-600 py-1">Cash</td>
                <td className="text-right font-medium">{formatCurrency(game.cash)}</td>
              </tr>
              <tr>
                <td className="text-slate-600 py-1">Revenue (last quarter)</td>
                <td className="text-right font-medium">
                  {lastResult ? formatCurrency(lastResult.revenue) : "—"}
                </td>
              </tr>
              <tr>
                <td className="text-slate-600 py-1">Net income (last quarter)</td>
                <td className="text-right font-medium">
                  {lastResult ? formatCurrency(lastResult.net_income) : "—"}
                </td>
              </tr>
              <tr>
                <td className="text-slate-600 py-1">Headcount</td>
                <td className="text-right font-medium">
                  {engineers} engineers, {salesStaff} sales
                </td>
              </tr>
              <tr>
                <td className="text-slate-600 py-1">Current quarter</td>
                <td className="text-right font-medium">{game.current_quarter}</td>
              </tr>
              <tr>
                <td className="text-slate-600 py-1">Runway</td>
                <td className="text-right font-medium">{formatRunway(runway)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <h2 className="font-semibold text-slate-800 mb-3">Office</h2>
          <div className="grid grid-cols-5 gap-1">
            {desks.map((kind, i) => (
              <div
                key={i}
                className={`aspect-square rounded ${
                  kind === "engineer"
                    ? "bg-blue-500"
                    : kind === "sales"
                    ? "bg-green-500"
                    : "bg-slate-200"
                }`}
                title={kind === "engineer" ? "Engineer" : kind === "sales" ? "Sales" : "Empty"}
              />
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Blue = engineers, Green = sales, Gray = empty
          </p>
        </div>
      </section>

      {!gameEnded && (
        <section className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm mb-8">
          <h2 className="font-semibold text-slate-800 mb-3">Decisions</h2>
          <form
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(e) => {
              e.preventDefault();
              advanceQuarter();
            }}
          >
            <div>
              <label htmlFor="price" className="block text-sm font-medium text-slate-700 mb-1">
                Price ($)
              </label>
              <input
                id="price"
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="engineers" className="block text-sm font-medium text-slate-700 mb-1">
                Engineers to hire
              </label>
              <input
                id="engineers"
                type="number"
                min={0}
                value={engineersToHire}
                onChange={(e) => setEngineersToHire(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="sales" className="block text-sm font-medium text-slate-700 mb-1">
                Sales to hire
              </label>
              <input
                id="sales"
                type="number"
                min={0}
                value={salesToHire}
                onChange={(e) => setSalesToHire(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="salary" className="block text-sm font-medium text-slate-700 mb-1">
                Salary % (70–140): {salaryPct}
              </label>
              <input
                id="salary"
                type="range"
                min={70}
                max={140}
                value={salaryPct}
                onChange={(e) => setSalaryPct(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              {error && (
                <p className="text-sm text-red-600 mb-2" role="alert">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={advancing}
                className="px-4 py-2 rounded-lg bg-slate-800 text-white font-medium hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-busy={advancing}
              >
                {advancing ? "Advancing…" : "Advance Quarter"}
              </button>
            </div>
          </form>
        </section>
      )}

      {lastReport && (
        <section className="mb-8 p-4 bg-slate-100 border border-slate-200 rounded-lg">
          <h2 className="font-semibold text-slate-800 mb-2">Quarter report</h2>
          <p className="text-sm text-slate-700">{lastReport}</p>
        </section>
      )}

      <section className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
        <h2 className="font-semibold text-slate-800 mb-3">Last 4 quarters</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 text-slate-600 font-medium">Quarter</th>
                <th className="text-right py-2 text-slate-600 font-medium">Revenue</th>
                <th className="text-right py-2 text-slate-600 font-medium">Net income</th>
                <th className="text-right py-2 text-slate-600 font-medium">Units sold</th>
                <th className="text-right py-2 text-slate-600 font-medium">Cash (end)</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-slate-500 text-center">
                    No quarters played yet. Advance a quarter to see history.
                  </td>
                </tr>
              ) : (
                history.map((row) => (
                  <tr key={row.id ?? `q-${row.quarter}`} className="border-b border-slate-100">
                    <td className="py-2">Q{row.quarter}</td>
                    <td className="text-right py-2">{formatCurrency(row.revenue)}</td>
                    <td className="text-right py-2">{formatCurrency(row.net_income)}</td>
                    <td className="text-right py-2">{row.units_sold}</td>
                    <td className="text-right py-2">{formatCurrency(row.cash_end)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

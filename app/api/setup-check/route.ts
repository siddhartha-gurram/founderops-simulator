import { NextResponse } from "next/server";

/**
 * Returns whether Supabase env looks configured (for signup/login page hint).
 * Does not expose actual URL or key.
 */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  if (!url || !key) {
    return NextResponse.json({
      ok: false,
      hint: "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the dev server (Ctrl+C, then npm run dev).",
    });
  }

  if (
    url.includes("your-project") ||
    key.includes("your-anon") ||
    url.length < 30
  ) {
    return NextResponse.json({
      ok: false,
      hint: "Replace the placeholder values in .env.local with your real Project URL and anon key from Supabase Dashboard → Project Settings → API. Then restart the dev server.",
    });
  }

  return NextResponse.json({ ok: true });
}

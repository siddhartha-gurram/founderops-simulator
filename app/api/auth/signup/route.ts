import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    let body: { email?: string; password?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    const { email, password } = body;
    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }
    const trimmedEmail = email.trim().toLowerCase();
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
    });
    if (error) {
      if (process.env.NODE_ENV === "development") {
        console.error("[signup] Supabase error:", error.message, error.status);
      }
      const msg = error.message || "";
      // If the user is already registered, automatically try logging them in
      if (msg.includes("already registered") || msg.includes("already been registered")) {
        const { data: loginData, error: loginError } =
          await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
        if (!loginError && loginData.session) {
          return NextResponse.json({
            hasSession: true,
            message: null,
          });
        }
        return NextResponse.json(
          { error: "An account with this email already exists. Try logging in." },
          { status: 400 }
        );
      }
      const friendly = msg.includes("Password")
        ? "Password must be at least 6 characters."
        : msg || "Sign up failed. Try again.";
      return NextResponse.json({ error: friendly }, { status: 400 });
    }
    return NextResponse.json({
      hasSession: !!data.session,
      message: data.session
        ? null
        : "Account created. Check your email to confirm your account, then log in.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json(
      { error: message.includes("Missing Supabase") ? message : "Sign up failed. Try again." },
      { status: 500 }
    );
  }
}

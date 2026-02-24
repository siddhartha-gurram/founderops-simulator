import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-bold text-slate-800 mb-4">
        FounderOps Simulator
      </h1>
      <p className="text-slate-600 mb-8 max-w-md text-center">
        A turn-based startup operations simulator. Each turn is one business quarter.
      </p>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="px-6 py-3 rounded-lg bg-slate-800 text-white font-medium hover:bg-slate-700"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className="px-6 py-3 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-100"
        >
          Sign up
        </Link>
      </div>
    </main>
  );
}

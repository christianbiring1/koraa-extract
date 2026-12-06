"use client";

import Link from "next/link";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <main className="error-page">
      <div className="card error-card">
        <span className="empty-emoji" aria-hidden="true">
          🌱
        </span>
        <h1>Something went sideways</h1>
        <p>
          We could not load this page. If this is a fresh install, make sure the
          Supabase URL and service role key are configured.
        </p>
        <div className="error-actions">
          <button className="btn primary" onClick={reset}>
            Try again
          </button>
          <Link className="btn ghost" href="/dashboard">
            Back to overview
          </Link>
        </div>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";

export default function GlobalError({ reset }: { reset: () => void }) {
  const { m } = useI18n();

  return (
    <main className="error-page">
      <div className="card error-card">
        <span className="empty-emoji" aria-hidden="true">
          🌱
        </span>
        <h1>{m.errors.pageTitle}</h1>
        <p>{m.errors.pageBody}</p>
        <div className="error-actions">
          <button className="btn primary" onClick={reset}>
            {m.errors.tryAgain}
          </button>
          <Link className="btn ghost" href="/dashboard">
            {m.errors.backOverview}
          </Link>
        </div>
      </div>
    </main>
  );
}

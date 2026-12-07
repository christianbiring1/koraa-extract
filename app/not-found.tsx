import Link from "next/link";
import { getI18n } from "@/lib/preferences";

export default async function NotFound() {
  const { m } = await getI18n();

  return (
    <main className="error-page">
      <div className="card error-card">
        <span className="empty-emoji" aria-hidden="true">
          🧭
        </span>
        <h1>{m.errors.notFoundTitle}</h1>
        <p>{m.errors.notFoundBody}</p>
        <Link className="btn primary" href="/dashboard">
          {m.errors.backOverview}
        </Link>
      </div>
    </main>
  );
}

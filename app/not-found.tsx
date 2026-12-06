import Link from "next/link";

export default function NotFound() {
  return (
    <main className="error-page">
      <div className="card error-card">
        <span className="empty-emoji" aria-hidden="true">
          🧭
        </span>
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist or has moved.</p>
        <Link className="btn primary" href="/dashboard">
          Back to overview
        </Link>
      </div>
    </main>
  );
}

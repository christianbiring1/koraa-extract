"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { fetchVisits, isSupabaseConfigured, type Visit } from "@/lib/supabase";

const csvColumns: { key: keyof Visit; label: string }[] = [
  { key: "created_at", label: "Visited at" },
  { key: "place_path", label: "Place path" },
  { key: "country", label: "Country" },
  { key: "province", label: "Province" },
  { key: "city", label: "City" },
  { key: "locality", label: "Locality" },
  { key: "neighbourhood", label: "Neighbourhood" },
  { key: "latitude", label: "Latitude" },
  { key: "longitude", label: "Longitude" },
  { key: "accuracy", label: "Accuracy (m)" },
  { key: "location_method", label: "Location method" },
  { key: "ip", label: "IP" },
  { key: "browser", label: "Browser" },
  { key: "os", label: "OS" },
  { key: "device", label: "Device" },
  { key: "screen", label: "Screen" },
  { key: "viewport", label: "Viewport" },
  { key: "language", label: "Language" },
  { key: "timezone", label: "Timezone" },
  { key: "cpu_cores", label: "CPU cores" },
  { key: "device_memory", label: "Device memory (GB)" },
  { key: "touch", label: "Touch" },
  { key: "referrer", label: "Referrer" },
  { key: "page", label: "Page" },
  { key: "user_agent", label: "User agent" },
];

function formatLocation(visit: Visit): string {
  return (
    visit.place_path ||
    [visit.neighbourhood, visit.locality, visit.city, visit.province, visit.country]
      .filter(Boolean)
      .join(" / ") ||
    "Unknown"
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function csvCell(value: unknown): string {
  return `"${(value == null ? "" : String(value)).replace(/"/g, '""')}"`;
}

export default function AdminPage() {
  const [passcode, setPasscode] = useState("");
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const rows = await fetchVisits(passcode);
      setVisits(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load visits.");
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      setVisits(await fetchVisits(passcode));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not refresh visits.");
    } finally {
      setLoading(false);
    }
  }

  function lock() {
    setVisits(null);
    setPasscode("");
    setError(null);
  }

  function downloadCsv() {
    if (!visits) return;

    const lines = [
      csvColumns.map((column) => csvCell(column.label)).join(","),
      ...visits.map((visit) =>
        csvColumns.map((column) => csvCell(visit[column.key])).join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `visits-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const gpsCount = visits?.filter((visit) => visit.location_method === "gps").length ?? 0;
  const countryCount = new Set(
    visits?.map((visit) => visit.country).filter(Boolean)
  ).size;

  return (
    <main className="page">
      <div className={`shell ${visits ? "wide" : ""}`}>
        <header className="brand">
          <span className="logo" aria-hidden="true">
            ◉
          </span>
          <span>Visit Tracker</span>
          <Link href="/" className="footer-link brand-link">
            ← Public site
          </Link>
        </header>

        {!isSupabaseConfigured ? (
          <section className="card">
            <h1>Admin setup required</h1>
            <p className="lede">
              The dashboard needs a Supabase project to store and read visits.
              Create a free project, run <code>supabase.sql</code> in the SQL
              editor, then set these environment variables before building:
            </p>
            <pre className="code-block">
              NEXT_PUBLIC_SUPABASE_URL{"\n"}
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </pre>
            <p className="privacy">
              The full setup is documented in the project README.
            </p>
          </section>
        ) : visits === null ? (
          <section className="card narrow">
            <h1>Admin dashboard</h1>
            <p className="lede">
              Enter the admin passcode to view recorded visits. The passcode is
              checked by the database, not in the browser.
            </p>

            <form className="stack" onSubmit={unlock}>
              <label htmlFor="passcode">Admin passcode</label>
              <input
                id="passcode"
                className="input"
                type="password"
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                placeholder="••••••••••••"
                autoComplete="current-password"
                required
              />
              <button className="btn" type="submit" disabled={loading}>
                {loading ? "Checking…" : "Unlock dashboard"}
              </button>
            </form>

            {error && <p className="notice error">{error}</p>}
          </section>
        ) : (
          <>
            <section className="stats">
              <div className="stat">
                <span>Total visits</span>
                <strong>{visits.length}</strong>
              </div>
              <div className="stat">
                <span>Exact (GPS)</span>
                <strong>{gpsCount}</strong>
              </div>
              <div className="stat">
                <span>Countries</span>
                <strong>{countryCount}</strong>
              </div>
            </section>

            <section className="card">
              <div className="admin-head">
                <div>
                  <h1>Recorded visits</h1>
                  <p className="muted small">
                    {loading ? "Refreshing…" : "Showing the 500 most recent visits."}
                  </p>
                </div>
                <div className="actions">
                  <button className="btn btn-ghost" onClick={refresh} disabled={loading}>
                    Refresh
                  </button>
                  <button className="btn btn-ghost" onClick={downloadCsv}>
                    Export CSV
                  </button>
                  <button className="btn btn-ghost" onClick={lock}>
                    Lock
                  </button>
                </div>
              </div>

              {error && <p className="notice error">{error}</p>}

              {visits.length === 0 ? (
                <p className="empty">
                  No visits recorded yet. Open the public site in another tab to
                  create one.
                </p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>When</th>
                        <th>Location</th>
                        <th>Coordinates</th>
                        <th>Source</th>
                        <th>IP</th>
                        <th>Device</th>
                        <th>Screen</th>
                        <th>Locale</th>
                        <th>Referrer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visits.map((visit) => (
                        <tr key={visit.id}>
                          <td className="nowrap">{formatDate(visit.created_at)}</td>
                          <td>
                            <strong>{formatLocation(visit)}</strong>
                            {(visit.locality || visit.neighbourhood) && (
                              <span className="sub">
                                {[visit.city, visit.locality, visit.neighbourhood]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                          </td>
                          <td className="nowrap">
                            {visit.latitude != null && visit.longitude != null ? (
                              <a
                                href={`https://www.google.com/maps?q=${visit.latitude},${visit.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {visit.latitude.toFixed(5)},{" "}
                                {visit.longitude.toFixed(5)}
                                {visit.accuracy != null && (
                                  <span className="sub">
                                    ±{Math.round(visit.accuracy)} m
                                  </span>
                                )}
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td>
                            <span
                              className={`pill ${
                                visit.location_method === "gps" ? "pill-gps" : ""
                              }`}
                            >
                              {visit.location_method === "gps"
                                ? "GPS"
                                : visit.location_method === "ip"
                                  ? "IP"
                                  : "—"}
                            </span>
                          </td>
                          <td className="nowrap">{visit.ip ?? "—"}</td>
                          <td>
                            <strong>
                              {[visit.browser, visit.os].filter(Boolean).join(" / ") || "—"}
                            </strong>
                            <span className="sub">
                              {[visit.device, visit.touch ? "touch" : null]
                                .filter(Boolean)
                                .join(" · ") || "—"}
                            </span>
                            <span className="sub" title={visit.user_agent ?? ""}>
                              {visit.cpu_cores != null
                                ? `${visit.cpu_cores} cores`
                                : ""}
                              {visit.device_memory != null
                                ? ` · ${visit.device_memory} GB RAM`
                                : ""}
                            </span>
                          </td>
                          <td className="nowrap">{visit.screen ?? "—"}</td>
                          <td>
                            <strong>{visit.timezone ?? "—"}</strong>
                            <span className="sub">{visit.language ?? "—"}</span>
                          </td>
                          <td className="referrer">
                            {visit.referrer ? (
                              <a href={visit.referrer} target="_blank" rel="noreferrer">
                                {visit.referrer}
                              </a>
                            ) : (
                              <span className="muted">Direct</span>
                            )}
                            <span className="sub">{visit.page}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

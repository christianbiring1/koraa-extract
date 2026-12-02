"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  collectDeviceInfo,
  collectLocation,
  type DeviceInfo,
  type LocationInfo,
} from "@/lib/collect";
import { saveVisit } from "@/lib/supabase";

type Status = "collecting" | "saved" | "local" | "failed";

const statusLabels: Record<Status, string> = {
  collecting: "Collecting visit details…",
  saved: "Visit recorded",
  local: "Recorded locally only",
  failed: "Visit could not be saved",
};

export default function HomePage() {
  const started = useRef(false);
  const [status, setStatus] = useState<Status>("collecting");
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    (async () => {
      const deviceInfo = collectDeviceInfo();
      setDevice(deviceInfo);

      const locationInfo = await collectLocation();
      setLocation(locationInfo);

      const result = await saveVisit({ ...locationInfo, ...deviceInfo });

      if (result.ok) {
        setStatus("saved");
      } else if (result.demo) {
        setStatus("local");
      } else {
        setStatus("failed");
        setError(result.error ?? "Could not save this visit.");
      }
    })();
  }, []);

  const place =
    location?.place_path ||
    [location?.city, location?.country].filter(Boolean).join(", ") ||
    "Location unavailable";

  return (
    <main className="page">
      <div className="shell">
        <header className="brand">
          <span className="logo" aria-hidden="true">
            ◉
          </span>
          <span>Visit Tracker</span>
        </header>

        <section className="card">
          <div className="status-row">
            <span className={`dot dot-${status}`} aria-hidden="true" />
            <h1>{statusLabels[status]}</h1>
          </div>

          <p className="lede">
            Thanks for stopping by. This page records anonymous visit analytics:
            device details and the approximate or precise place you are visiting
            from.
          </p>

          <dl className="detail-grid">
            <div>
              <dt>Location</dt>
              <dd>{status === "collecting" ? "Detecting…" : place}</dd>
            </div>
            <div>
              <dt>Location source</dt>
              <dd>
                {location?.location_method === "gps"
                  ? "GPS (exact, permission granted)"
                  : location?.location_method === "ip"
                    ? "Approximate (IP-based)"
                    : "Unavailable"}
              </dd>
            </div>
            <div>
              <dt>Device</dt>
              <dd>
                {device
                  ? `${device.browser} on ${device.os} · ${device.device}`
                  : "Detecting…"}
              </dd>
            </div>
            <div>
              <dt>Screen</dt>
              <dd>{device?.screen ?? "—"}</dd>
            </div>
            <div>
              <dt>Language / timezone</dt>
              <dd>
                {device
                  ? `${device.language ?? "—"} · ${device.timezone ?? "—"}`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>CPU cores</dt>
              <dd>{device?.cpu_cores ?? "—"}</dd>
            </div>
          </dl>

          {status === "local" && (
            <p className="notice warn">
              Supabase is not configured yet, so this visit was only printed in
              the browser console. Add your Supabase environment variables and
              redeploy to store visits.
            </p>
          )}

          {status === "failed" && (
            <p className="notice error">
              Could not save the visit{error ? `: ${error}` : "."}
            </p>
          )}

          <p className="privacy">
            Precise coordinates are only collected when you allow the browser
            location prompt. Otherwise the visit falls back to a city-level
            location based on your IP address.
          </p>
        </section>

        <footer className="footer">
          <span>Visit analytics dashboard</span>
          <Link href="/admin" className="footer-link">
            Admin →
          </Link>
        </footer>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  collectDeviceInfo,
  collectLocation,
  type DeviceInfo,
  type LocationInfo,
} from "@/lib/collect";
import { saveVisit } from "@/lib/supabase";

type Status = "waiting" | "collecting" | "saved" | "local" | "failed";

const statusLabels: Record<Status, string> = {
  waiting: "Waiting for your choice",
  collecting: "Collecting visit details…",
  saved: "Visit recorded",
  local: "Recorded locally only",
  failed: "Visit could not be saved",
};

export default function HomePage() {
  const [status, setStatus] = useState<Status>("waiting");
  const [consentOpen, setConsentOpen] = useState(true);
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDevice(collectDeviceInfo());
  }, []);

  useEffect(() => {
    document.body.style.overflow = consentOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [consentOpen]);

  async function recordVisit(requestGps: boolean) {
    if (saving) return;

    setSaving(true);
    setConsentOpen(false);
    setStatus("collecting");

    const deviceInfo = device ?? collectDeviceInfo();
    if (!device) setDevice(deviceInfo);

    const locationInfo = await collectLocation({ requestGps });
    setLocation(locationInfo);

    const result = await saveVisit({ ...locationInfo, ...deviceInfo });
    setSaving(false);

    if (result.ok) {
      setStatus("saved");
    } else if (result.demo) {
      setStatus("local");
    } else {
      setStatus("failed");
      setError(result.error ?? "Could not save this visit.");
    }
  }

  const place =
    status === "waiting"
      ? "Not started yet"
      : status === "collecting"
        ? "Detecting…"
        : location?.place_path ||
          [location?.city, location?.country].filter(Boolean).join(", ") ||
          "Location unavailable";

  const source =
    status === "waiting"
      ? "Waiting for consent"
      : status === "collecting"
        ? "Detecting…"
        : location?.location_method === "gps"
          ? "GPS (exact, permission granted)"
          : location?.location_method === "ip"
            ? "Approximate (IP-based)"
            : "Unavailable";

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
              <dd>{place}</dd>
            </div>
            <div>
              <dt>Location source</dt>
              <dd>{source}</dd>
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
            You are asked in a site popup before anything is recorded. Accepting
            also asks your browser for precise GPS access — the browser's own
            permission prompt still appears and cannot be replaced. If you
            choose approximate location, only city-level IP data is used.
          </p>
        </section>

        <footer className="footer">
          <span>Visit analytics dashboard</span>
          <Link href="/admin" className="footer-link">
            Admin →
          </Link>
        </footer>
      </div>

      {consentOpen && (
        <div className="modal-backdrop">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="consent-title"
            aria-describedby="consent-description"
          >
            <span className="modal-icon" aria-hidden="true">
              ◉
            </span>
            <h2 id="consent-title">Share your visit?</h2>
            <p id="consent-description">
              We record anonymous analytics for this visit: device details and
              where the visit came from. Accept and continue to also share your
              precise location — your browser will ask for permission once.
            </p>
            <button
              className="btn modal-btn"
              type="button"
              onClick={() => recordVisit(true)}
              disabled={saving}
              autoFocus
            >
              Accept and continue
            </button>
            <button
              className="btn btn-ghost modal-btn"
              type="button"
              onClick={() => recordVisit(false)}
              disabled={saving}
            >
              Use approximate location
            </button>
            <p className="modal-note">
              Approximate location is city-level and based on your IP address.
              Precise coordinates are only read if you allow the browser prompt.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

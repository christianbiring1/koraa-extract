"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { AppNotification } from "@/lib/notifications";
import { useI18n } from "./i18n-provider";
import { BellIcon } from "./icons";

export function NotificationBell({
  notifications,
}: {
  notifications: AppNotification[];
}) {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const hasNotifications = notifications.length > 0;

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="notification-bell" ref={rootRef}>
      <button
        type="button"
        className="utility-icon-button"
        aria-label={m.utility.notifications}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <BellIcon />
        {hasNotifications && (
          <span className="notification-count" aria-hidden="true">
            {notifications.length}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`utility-popover notification-popover ${
            hasNotifications ? "has-items" : ""
          }`}
          role="status"
        >
          {hasNotifications ? (
            <div className="notification-list">
              {notifications.map((notification) => (
                <Link
                  key={notification.id}
                  className="notification-item"
                  href={notification.href}
                  onClick={() => setOpen(false)}
                >
                  <span className="notification-dot" aria-hidden="true" />
                  <span>
                    <strong>{notification.title}</strong>
                    <p>{notification.body}</p>
                  </span>
                </Link>
              ))}
              <Link
                className="notification-footer-link"
                href="/savings"
                onClick={() => setOpen(false)}
              >
                {m.notifications.viewRepayments}
              </Link>
            </div>
          ) : (
            <>
              <span className="notification-dot" aria-hidden="true" />
              <div>
                <strong>{m.utility.noNotificationsTitle}</strong>
                <p>{m.utility.noNotificationsBody}</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

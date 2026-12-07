"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "./i18n-provider";
import { BellIcon } from "./icons";

export function NotificationBell() {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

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
      </button>

      {open && (
        <div className="utility-popover notification-popover" role="status">
          <span className="notification-dot" aria-hidden="true" />
          <div>
            <strong>{m.utility.noNotificationsTitle}</strong>
            <p>{m.utility.noNotificationsBody}</p>
          </div>
        </div>
      )}
    </div>
  );
}

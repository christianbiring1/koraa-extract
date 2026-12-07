"use client";

import { LanguageSwitcher } from "./language-switcher";
import { NotificationBell } from "./notification-bell";

export function TopBarActions() {
  return (
    <div className="topbar-actions">
      <NotificationBell />
      <LanguageSwitcher />
    </div>
  );
}

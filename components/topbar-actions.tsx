"use client";

import type { AppNotification } from "@/lib/notifications";
import { LanguageSwitcher } from "./language-switcher";
import { NotificationBell } from "./notification-bell";

export function TopBarActions({
  notifications = [],
}: {
  notifications?: AppNotification[];
}) {
  return (
    <div className="topbar-actions">
      <NotificationBell notifications={notifications} />
      <LanguageSwitcher />
    </div>
  );
}

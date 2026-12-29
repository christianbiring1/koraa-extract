import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { listSavingsReminders } from "@/lib/data";
import { buildSavingsNotifications } from "@/lib/notifications";
import { getI18n, getTheme } from "@/lib/preferences";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, theme, { locale, m }] = await Promise.all([
    requireUser(),
    getTheme(),
    getI18n(),
  ]);
  const reminders = await listSavingsReminders(user.id);
  const notifications = buildSavingsNotifications(
    reminders,
    m,
    locale,
    user.currency
  );

  return (
    <AppShell user={user} theme={theme} notifications={notifications}>
      {children}
    </AppShell>
  );
}

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { getTheme } from "@/lib/preferences";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, theme] = await Promise.all([requireUser(), getTheme()]);

  return (
    <AppShell user={user} theme={theme}>
      {children}
    </AppShell>
  );
}

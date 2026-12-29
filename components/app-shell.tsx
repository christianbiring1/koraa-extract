"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BUCKETS } from "@/lib/budget";
import type { AppNotification } from "@/lib/notifications";
import type { Theme } from "@/lib/theme";
import {
  HomeIcon,
  PlusIcon,
  ReceiptIcon,
  SavingsIcon,
  SettingsIcon,
  UsersIcon,
} from "./icons";
import { Logo } from "./logo";
import { TopBarActions } from "./topbar-actions";
import { UserMenu } from "./user-menu";
import { useI18n } from "./i18n-provider";

type ShellUser = {
  name: string;
  is_admin: boolean;
};

type NavItem = {
  href: string;
  labelKey: "overview" | "savings" | "transactions" | "settings" | "accounts";
  icon: typeof HomeIcon;
};

const baseNav: NavItem[] = [
  { href: "/dashboard", labelKey: "overview", icon: HomeIcon },
  { href: "/savings", labelKey: "savings", icon: SavingsIcon },
  { href: "/transactions", labelKey: "transactions", icon: ReceiptIcon },
  { href: "/settings", labelKey: "settings", icon: SettingsIcon },
];

export function AppShell({
  user,
  theme,
  notifications,
  children,
}: {
  user: ShellUser;
  theme: Theme;
  notifications: AppNotification[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { m } = useI18n();
  const nav: NavItem[] = user.is_admin
    ? [...baseNav, { href: "/admin", labelKey: "accounts", icon: UsersIcon }]
    : baseNav;

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const splitLabel = BUCKETS.map(
    (bucket) => `${m.buckets[bucket.key]} ${bucket.rate}%`
  ).join(", ");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Logo />
        </div>

        <nav className="side-nav" aria-label={m.nav.mainNavigation}>
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`nav-link ${isActive(item.href) ? "is-active" : ""}`}
            >
              <item.icon className="nav-icon" />
              <span>{m.nav[item.labelKey]}</span>
            </Link>
          ))}
        </nav>

        <Link className="btn primary full sidebar-cta" href="/transactions?add=1">
          <PlusIcon className="btn-icon" />
          {m.nav.addExpense}
        </Link>

        <div
          className="sidebar-rule"
          role="img"
          aria-label={`${m.utility.budgetRule}: ${splitLabel}`}
        >
          <div className="sidebar-rule-head">
            <span>{m.utility.budgetRule}</span>
            <span>51·16·7·5·21</span>
          </div>
          <div className="rule-spectrum">
            {BUCKETS.map((bucket) => (
              <span
                key={bucket.key}
                className={`rule-segment bucket-${bucket.key}`}
                style={{ flexGrow: bucket.rate }}
              />
            ))}
          </div>
          <div className="rule-legend">
            {BUCKETS.map((bucket) => (
              <span key={bucket.key}>
                <i className={`rule-dot bucket-${bucket.key}`} />
                {bucket.rate}
              </span>
            ))}
          </div>
        </div>

        <div className="sidebar-foot">
          <UserMenu
            name={user.name}
            isAdmin={user.is_admin}
            theme={theme}
            variant="desktop"
          />
        </div>
      </aside>

      <header className="mobile-bar">
        <div className="mobile-bar-top">
          <Logo />
          <div className="mobile-utility">
            <TopBarActions notifications={notifications} />
            <UserMenu
              name={user.name}
              isAdmin={user.is_admin}
              theme={theme}
              variant="mobile"
            />
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="app-topbar">
          <TopBarActions notifications={notifications} />
        </div>
        {children}
      </main>

      <nav className="mobile-tabs" aria-label={m.nav.mainNavigation}>
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`mobile-tab ${isActive(item.href) ? "is-active" : ""}`}
          >
            <item.icon className="nav-icon" />
            <span>{m.nav[item.labelKey]}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

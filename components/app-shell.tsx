"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import { BUCKETS } from "@/lib/budget";
import { initials } from "@/lib/format";
import {
  HomeIcon,
  LogoutIcon,
  PlusIcon,
  ReceiptIcon,
  SettingsIcon,
  UsersIcon,
} from "./icons";
import { Logo } from "./logo";

type ShellUser = {
  name: string;
  is_admin: boolean;
};

const baseNav = [
  { href: "/dashboard", label: "Overview", icon: HomeIcon },
  { href: "/transactions", label: "Transactions", icon: ReceiptIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const nav = user.is_admin
    ? [...baseNav, { href: "/admin", label: "Accounts", icon: UsersIcon }]
    : baseNav;

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const splitLabel = BUCKETS.map(
    (bucket) => `${bucket.name} ${bucket.rate}%`
  ).join(", ");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Logo />
        </div>

        <nav className="side-nav" aria-label="Main navigation">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`nav-link ${isActive(item.href) ? "is-active" : ""}`}
            >
              <item.icon className="nav-icon" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <Link className="btn primary full sidebar-cta" href="/transactions">
          <PlusIcon className="btn-icon" />
          Add expense
        </Link>

        <div className="sidebar-rule" role="img" aria-label={`Budget split: ${splitLabel}`}>
          <div className="sidebar-rule-head">
            <span>Your budget rule</span>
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
          <div className="user-chip">
            <span className="avatar">{initials(user.name)}</span>
            <span className="user-chip-text">
              <strong>{user.name}</strong>
              <span>{user.is_admin ? "Administrator" : "Member"}</span>
            </span>
          </div>
          <form action={logoutAction}>
            <button
              className="icon-button"
              type="submit"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogoutIcon />
            </button>
          </form>
        </div>
      </aside>

      <header className="mobile-bar">
        <div className="mobile-bar-top">
          <Logo />
          <div className="mobile-user">
            <span className="avatar avatar-sm">{initials(user.name)}</span>
            <form action={logoutAction}>
              <button className="icon-button" type="submit" aria-label="Sign out">
                <LogoutIcon />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="app-main">{children}</main>

      <nav className="mobile-tabs" aria-label="Main navigation">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`mobile-tab ${isActive(item.href) ? "is-active" : ""}`}
          >
            <item.icon className="nav-icon" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

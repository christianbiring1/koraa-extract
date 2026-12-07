"use client";

import Link from "next/link";
import { useI18n } from "./i18n-provider";
import { WalletIcon } from "./icons";

export function Logo({ compact = false }: { compact?: boolean }) {
  const { m } = useI18n();

  return (
    <Link href="/dashboard" className="logo" aria-label={m.meta.title}>
      <span className="logo-mark">
        <WalletIcon className="logo-icon" />
      </span>
      {!compact && (
        <span className="logo-text" aria-hidden="true">
          Budget
          <span>Tracker</span>
        </span>
      )}
    </Link>
  );
}

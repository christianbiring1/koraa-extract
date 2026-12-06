import Link from "next/link";
import { WalletIcon } from "./icons";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="logo" aria-label="Budget Tracker home">
      <span className="logo-mark">
        <WalletIcon className="logo-icon" />
      </span>
      {!compact && (
        <span className="logo-text">
          Budget
          <span>Tracker</span>
        </span>
      )}
    </Link>
  );
}

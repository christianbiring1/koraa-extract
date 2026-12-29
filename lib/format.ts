import type { Locale } from "./i18n";

export const CURRENCIES = ["RWF", "CDF", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export function toCurrency(value: string | null | undefined): Currency {
  return (CURRENCIES as readonly string[]).includes(value ?? "")
    ? (value as Currency)
    : "RWF";
}

export function formatMoney(
  amount: number,
  currency: Currency,
  locale: Locale = "en"
): string {
  const decimals = currency === "USD" ? 2 : 0;
  const localeCode = locale === "fr" ? "fr-FR" : "en-US";
  const formatted = Math.abs(amount).toLocaleString(localeCode, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const value =
    locale === "fr" ? formatted.replace(/[\u202f\u00a0]/g, " ") : formatted;
  const sign = amount < 0 ? "-" : "";
  return currency === "USD" ? `${sign}$${value}` : `${sign}${currency} ${value}`;
}

export function formatMonth(
  key: string,
  variant: "long" | "short" = "long",
  locale: Locale = "en"
): string {
  const [year, month] = key.split("-").map(Number);
  if (!year || !month) return key;

  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    month: variant === "short" ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function formatShortDate(value: string, locale: Locale = "en"): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatJoinDate(value: string, locale: Locale = "en"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    month: "short",
    year: "numeric",
  }).format(date);
}

export const MONTH_COOKIE = "budget_month";

export function resolveSelectedMonth<T extends { month: string }>(
  months: T[],
  ...candidates: (string | null | undefined)[]
): T | null {
  for (const candidate of [...candidates, currentMonthKey()]) {
    if (!candidate) continue;
    const match = months.find((option) => option.month === candidate);
    if (match) return match;
  }
  return months[0] ?? null;
}

export function currentMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export type MonthPace = {
  state: "past" | "current" | "future";
  daysInMonth: number;
  daysLeft: number;
  elapsedPct: number;
};

export function monthPace(month: string): MonthPace {
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  if (!year || !monthNumber) {
    return { state: "current", daysInMonth: 30, daysLeft: 0, elapsedPct: 0 };
  }

  const now = new Date();
  const current = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

  if (month < current) {
    return { state: "past", daysInMonth, daysLeft: 0, elapsedPct: 100 };
  }

  if (month > current) {
    return {
      state: "future",
      daysInMonth,
      daysLeft: daysInMonth,
      elapsedPct: 0,
    };
  }

  const day = now.getUTCDate();
  return {
    state: "current",
    daysInMonth,
    daysLeft: Math.max(0, daysInMonth - day),
    elapsedPct: (day / daysInMonth) * 100,
  };
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

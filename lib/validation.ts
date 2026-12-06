export function normalizeName(value: FormDataEntryValue | null): {
  name: string;
  key: string;
} | null {
  const name = String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (name.length < 2 || name.length > 40) return null;

  return { name, key: name.toLowerCase() };
}

export function cleanPassword(value: FormDataEntryValue | null): string | null {
  const password = String(value ?? "");
  if (password.length < 8 || password.length > 72) return null;
  return password;
}

export function parseSalary(value: FormDataEntryValue | null): number | null {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000_000) {
    return null;
  }
  return Math.round(amount * 100) / 100;
}

export function parseAmount(value: FormDataEntryValue | null): number | null {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
    return null;
  }
  return Math.round(amount * 100) / 100;
}

export function isValidMonth(value: string | null | undefined): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function isValidDate(value: string | null | undefined): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  return !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());
}

export function cleanNotes(value: FormDataEntryValue | null): string | null {
  const notes = String(value ?? "").trim();
  if (!notes) return null;
  return notes.slice(0, 400);
}

export function cleanText(
  value: FormDataEntryValue | null,
  maxLength: number
): string | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  return text.slice(0, maxLength);
}

export const PAID_WITH_OPTIONS = [
  "Cash",
  "Mobile money",
  "Bank",
  "Card",
] as const;

export type PaidWith = (typeof PAID_WITH_OPTIONS)[number];

export function parsePaidWith(value: FormDataEntryValue | null): PaidWith | null {
  const text = String(value ?? "");
  return (PAID_WITH_OPTIONS as readonly string[]).includes(text)
    ? (text as PaidWith)
    : null;
}

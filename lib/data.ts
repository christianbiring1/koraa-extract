import "server-only";
import { db } from "./db";
import type { Currency } from "./format";

export type MonthRecord = {
  id: string;
  month: string;
  salary: number;
  notes: string | null;
};

export type TransactionRecord = {
  id: string;
  name: string;
  amount: number;
  subcategory: string;
  date: string;
  paid_with: string | null;
  notes: string | null;
};

export type EditableTransaction = TransactionRecord & {
  month_id: string;
};

export type AdminUserRecord = {
  id: string;
  name: string;
  is_admin: boolean;
  currency: Currency;
  created_at: string;
};

export async function listMonths(userId: string): Promise<MonthRecord[]> {
  const { data, error } = await db()
    .from("months")
    .select("id, month, salary, notes")
    .eq("user_id", userId)
    .order("month", { ascending: false });

  if (error) throw new Error("Could not load your months.");

  return (data ?? []).map((month) => ({
    ...month,
    salary: Number(month.salary),
  })) as MonthRecord[];
}

export async function getMonth(
  userId: string,
  month: string
): Promise<MonthRecord | null> {
  const { data, error } = await db()
    .from("months")
    .select("id, month, salary, notes")
    .eq("user_id", userId)
    .eq("month", month)
    .maybeSingle();

  if (error) throw new Error("Could not load this month.");

  return data
    ? ({ ...data, salary: Number(data.salary) } as MonthRecord)
    : null;
}

export async function getMonthById(
  userId: string,
  monthId: string
): Promise<MonthRecord | null> {
  const { data, error } = await db()
    .from("months")
    .select("id, month, salary, notes")
    .eq("user_id", userId)
    .eq("id", monthId)
    .maybeSingle();

  if (error) throw new Error("Could not load this month.");

  return data
    ? ({ ...data, salary: Number(data.salary) } as MonthRecord)
    : null;
}

export async function getTransaction(
  userId: string,
  id: string
): Promise<EditableTransaction | null> {
  const { data, error } = await db()
    .from("transactions")
    .select("id, name, amount, subcategory, date, paid_with, notes, month_id")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error("Could not load that expense.");

  return data
    ? ({ ...data, amount: Number(data.amount) } as EditableTransaction)
    : null;
}

export async function listTransactions(
  userId: string,
  monthId: string
): Promise<TransactionRecord[]> {
  const { data, error } = await db()
    .from("transactions")
    .select("id, name, amount, subcategory, date, paid_with, notes")
    .eq("user_id", userId)
    .eq("month_id", monthId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error("Could not load transactions.");

  return (data ?? []).map((transaction) => ({
    ...transaction,
    amount: Number(transaction.amount),
  })) as TransactionRecord[];
}

export async function listUsers(): Promise<AdminUserRecord[]> {
  const { data, error } = await db()
    .from("users")
    .select("id, name, is_admin, currency, created_at")
    .order("created_at", { ascending: true });

  if (error) throw new Error("Could not load accounts.");

  return (data ?? []) as AdminUserRecord[];
}

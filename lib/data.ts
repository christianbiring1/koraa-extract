import "server-only";
import { db } from "./db";
import type { Currency } from "./format";
import { BORROWED_CATEGORY } from "./budget";
import { deriveSavingsReminders, type SavingsReminder } from "./notifications";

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

export async function listMonthSpend(
  userId: string,
  monthId: string
): Promise<{ id: string; amount: number; subcategory: string }[]> {
  const { data, error } = await db()
    .from("transactions")
    .select("id, amount, subcategory")
    .eq("user_id", userId)
    .eq("month_id", monthId);

  if (error) throw new Error("Could not load spending totals.");

  return (data ?? []).map((transaction) => ({
    id: transaction.id,
    amount: Number(transaction.amount),
    subcategory: transaction.subcategory,
  }));
}

export type SavingsRepaymentRecord = {
  id: string;
  borrowing_id: string;
  month_id: string | null;
  amount: number;
  notes: string | null;
  paid_at: string;
};

export type SavingsBorrowingRecord = {
  id: string;
  month_id: string;
  month: string;
  amount: number;
  notes: string | null;
  date: string;
  created_at: string;
  repaid: number;
  outstanding: number;
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function listRepayments(
  userId: string
): Promise<SavingsRepaymentRecord[]> {
  const { data, error } = await db()
    .from("savings_repayments")
    .select("id, borrowing_id, month_id, amount, notes, paid_at")
    .eq("user_id", userId)
    .order("paid_at", { ascending: false });

  if (error) throw new Error("Could not load savings repayments.");

  return (data ?? []).map((repayment) => ({
    ...repayment,
    amount: Number(repayment.amount),
  })) as SavingsRepaymentRecord[];
}

export async function listSavingsBorrowings(
  userId: string
): Promise<SavingsBorrowingRecord[]> {
  const [monthsResult, borrowingsResult, repayments] = await Promise.all([
    db().from("months").select("id, month").eq("user_id", userId),
    db()
      .from("transactions")
      .select("id, month_id, amount, notes, date, created_at")
      .eq("user_id", userId)
      .eq("subcategory", BORROWED_CATEGORY)
      .order("created_at", { ascending: false }),
    listRepayments(userId),
  ]);

  if (monthsResult.error || borrowingsResult.error) {
    throw new Error("Could not load savings borrowings.");
  }

  const monthById = new Map<string, string>(
    (monthsResult.data ?? []).map((month) => [month.id, month.month])
  );
  const repaidByBorrowing = new Map<string, number>();

  for (const repayment of repayments) {
    repaidByBorrowing.set(
      repayment.borrowing_id,
      round2(
        (repaidByBorrowing.get(repayment.borrowing_id) ?? 0) +
          repayment.amount
      )
    );
  }

  const borrowings: SavingsBorrowingRecord[] = [];

  for (const row of borrowingsResult.data ?? []) {
    const month = monthById.get(row.month_id);
    if (!month) continue;

    const amount = Number(row.amount);
    const repaid = Math.min(
      amount,
      round2(repaidByBorrowing.get(row.id) ?? 0)
    );

    borrowings.push({
      id: row.id,
      month_id: row.month_id,
      month,
      amount,
      notes: row.notes,
      date: row.date,
      created_at: row.created_at,
      repaid,
      outstanding: round2(Math.max(0, amount - repaid)),
    });
  }

  return borrowings;
}

export async function listSavingsReminders(
  userId: string
): Promise<SavingsReminder[]> {
  const [months, borrowings] = await Promise.all([
    listMonths(userId),
    listSavingsBorrowings(userId),
  ]);

  return deriveSavingsReminders(months, borrowings);
}

export type TransactionSort = "date" | "name" | "amount" | "category";
export type SortDirection = "asc" | "desc";

export type TransactionTableQuery = {
  userId: string;
  monthId: string;
  page: number;
  pageSize: number;
  search?: string;
  category?: string;
  paidWith?: string;
  sort: TransactionSort;
  direction: SortDirection;
};

export type TransactionTableResult = {
  rows: TransactionRecord[];
  total: number;
  page: number;
  pageCount: number;
};

export async function queryTransactions({
  userId,
  monthId,
  page,
  pageSize,
  search,
  category,
  paidWith,
  sort,
  direction,
}: TransactionTableQuery): Promise<TransactionTableResult> {
  const sortColumn =
    sort === "name" ? "name" : sort === "category" ? "subcategory" : sort;

  let request = db()
    .from("transactions")
    .select("id, name, amount, subcategory, date, paid_with, notes", {
      count: "exact",
    })
    .eq("user_id", userId)
    .eq("month_id", monthId);

  if (search) request = request.ilike("name", `%${search}%`);
  if (category) request = request.eq("subcategory", category);
  if (paidWith) request = request.eq("paid_with", paidWith);

  request = request.order(sortColumn, { ascending: direction === "asc" });
  if (sortColumn !== "date") request = request.order("date", { ascending: false });
  request = request.order("created_at", { ascending: false });

  const from = (page - 1) * pageSize;

  const { data, count, error } = await request.range(from, from + pageSize - 1);

  if (error) throw new Error("Could not load transactions.");

  const total = count ?? 0;

  return {
    rows: (data ?? []).map((transaction) => ({
      ...transaction,
      amount: Number(transaction.amount),
    })) as TransactionRecord[],
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listUsers(): Promise<AdminUserRecord[]> {
  const { data, error } = await db()
    .from("users")
    .select("id, name, is_admin, currency, created_at")
    .order("created_at", { ascending: true });

  if (error) throw new Error("Could not load accounts.");

  return (data ?? []) as AdminUserRecord[];
}

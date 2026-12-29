"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  BORROWED_CATEGORY,
  buildMonthSummary,
  CATEGORY_KEYS,
} from "@/lib/budget";
import { db } from "@/lib/db";
import {
  getMonth,
  getMonthById,
  listRepayments,
  listSavingsBorrowings,
  listTransactions,
} from "@/lib/data";
import {
  cleanNotes,
  cleanText,
  isValidDate,
  isValidMonth,
  parseAmount,
  parsePaidWith,
  parseSalary,
} from "@/lib/validation";

function redirectWith(
  path: string,
  params: Record<string, string>
): never {
  const search = new URLSearchParams(params);
  redirect(`${path}?${search.toString()}`);
}

export async function setSalaryAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const month = String(formData.get("month") ?? "");
  const salary = parseSalary(formData.get("salary"));
  const notes = cleanNotes(formData.get("notes"));

  if (!isValidMonth(month) || salary === null) {
    redirectWith("/dashboard", { error: "month" });
  }

  const { error } = await db()
    .from("months")
    .upsert(
      { user_id: user.id, month, salary, notes },
      { onConflict: "user_id,month" }
    );

  if (error) {
    redirectWith("/dashboard", { error: "month" });
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings");
  revalidatePath("/", "layout");
  redirectWith("/dashboard", { month, ok: "month-saved" });
}

export async function addTransactionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const month = String(formData.get("month") ?? "");
  const name = cleanText(formData.get("name"), 120);
  const amount = parseAmount(formData.get("amount"));
  const subcategory = String(formData.get("subcategory") ?? "");
  const date = String(formData.get("date") ?? "");
  const paidWith = parsePaidWith(formData.get("paid_with"));
  const notes = cleanNotes(formData.get("notes"));
  const from = String(formData.get("from") ?? "transactions");
  const backPath = from === "dashboard" ? "/dashboard" : "/transactions";

  if (!isValidMonth(month)) {
    redirectWith(backPath, { error: "expense" });
  }

  if (!name || amount === null || !CATEGORY_KEYS.has(subcategory) || !isValidDate(date)) {
    redirectWith(backPath, { month, error: "expense" });
  }

  const { data: monthRow, error: monthError } = await db()
    .from("months")
    .select("id")
    .eq("user_id", user.id)
    .eq("month", month)
    .maybeSingle();

  if (monthError || !monthRow) {
    redirectWith("/dashboard", { error: "expense" });
  }

  const { error } = await db().from("transactions").insert({
    user_id: user.id,
    month_id: monthRow.id,
    name,
    amount,
    subcategory,
    date,
    paid_with: paidWith,
    notes,
  });

  if (error) {
    redirectWith(backPath, { month, error: "expense" });
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings");
  redirectWith(backPath, { month, ok: "expense-added" });
}

export async function updateTransactionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const name = cleanText(formData.get("name"), 120);
  const amount = parseAmount(formData.get("amount"));
  const subcategory = String(formData.get("subcategory") ?? "");
  const date = String(formData.get("date") ?? "");
  const paidWith = parsePaidWith(formData.get("paid_with"));
  const notes = cleanNotes(formData.get("notes"));

  if (
    !id ||
    !name ||
    amount === null ||
    !CATEGORY_KEYS.has(subcategory) ||
    !isValidDate(date)
  ) {
    redirectWith("/transactions", { error: "expense" });
  }

  const { data: transaction, error: fetchError } = await db()
    .from("transactions")
    .select("id, month_id, subcategory")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !transaction) {
    redirectWith("/transactions", { error: "transaction" });
  }

  if (transaction.subcategory === BORROWED_CATEGORY) {
    redirectWith("/savings", { error: "borrowed-readonly" });
  }

  const { data: monthRow } = await db()
    .from("months")
    .select("month")
    .eq("id", transaction.month_id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await db()
    .from("transactions")
    .update({
      name,
      amount,
      subcategory,
      date,
      paid_with: paidWith,
      notes,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    redirectWith("/transactions", { error: "transaction" });
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings");
  redirectWith("/transactions", {
    ...(monthRow?.month ? { month: monthRow.month } : {}),
    ok: "expense-updated",
  });
}

export async function deleteTransactionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");

  if (!id) {
    redirectWith("/transactions", { error: "transaction" });
  }

  const { data: transaction, error } = await db()
    .from("transactions")
    .select("id, month_id, subcategory")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !transaction) {
    redirectWith("/transactions", { error: "transaction" });
  }

  if (transaction.subcategory === BORROWED_CATEGORY) {
    redirectWith("/savings", { error: "borrowed-readonly" });
  }

  const { data: monthRow } = await db()
    .from("months")
    .select("month")
    .eq("id", transaction.month_id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error: deleteError } = await db()
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (deleteError) {
    redirectWith("/transactions", { error: "transaction" });
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings");
  redirectWith("/transactions", {
    ...(monthRow?.month ? { month: monthRow.month } : {}),
    ok: "expense-deleted",
  });
}

export async function borrowFromSavingsAction(
  formData: FormData
): Promise<void> {
  const user = await requireUser();
  const month = String(formData.get("month") ?? "");
  const amount = parseAmount(formData.get("amount"));
  const date = String(formData.get("date") ?? "");
  const notes = cleanNotes(formData.get("notes"));
  const from = String(formData.get("from") ?? "savings");
  const backPath = from === "dashboard" ? "/dashboard" : "/savings";

  if (!isValidMonth(month) || amount === null || !isValidDate(date)) {
    redirectWith(backPath, {
      ...(isValidMonth(month) ? { month } : {}),
      error: "borrow",
    });
  }

  const monthData = await getMonth(user.id, month);
  if (!monthData) {
    redirectWith(backPath, { month, error: "borrow" });
  }

  const [transactions, borrowings] = await Promise.all([
    listTransactions(user.id, monthData.id),
    listSavingsBorrowings(user.id),
  ]);
  const repaid = borrowings
    .filter((borrowing) => borrowing.month_id === monthData.id)
    .reduce((sum, borrowing) => sum + borrowing.repaid, 0);
  const summary = buildMonthSummary(monthData.salary, transactions, {
    repaid,
  });

  if (!summary.budgetExceeded) {
    redirectWith(backPath, { month, error: "not-over-budget" });
  }

  if (
    Math.round(amount * 100) > Math.round(summary.savingsAvailable * 100)
  ) {
    redirectWith(backPath, { month, error: "savings-insufficient" });
  }

  const { error } = await db().from("transactions").insert({
    user_id: user.id,
    month_id: monthData.id,
    name: "Borrowed from savings",
    amount,
    subcategory: BORROWED_CATEGORY,
    date,
    paid_with: null,
    notes,
  });

  if (error) {
    redirectWith(backPath, { month, error: "borrow" });
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings");
  revalidatePath("/", "layout");
  redirectWith(backPath, { month, ok: "savings-borrowed" });
}

export async function repaySavingsAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const month = String(formData.get("month") ?? "");
  const amount = parseAmount(formData.get("amount"));
  const notes = cleanNotes(formData.get("notes"));
  const backMonth = isValidMonth(month) ? month : undefined;

  if (!id || amount === null) {
    redirectWith("/savings", {
      ...(backMonth ? { month: backMonth } : {}),
      error: "repayment",
    });
  }

  const { data: borrowing, error } = await db()
    .from("transactions")
    .select("id, month_id, amount, subcategory")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !borrowing || borrowing.subcategory !== BORROWED_CATEGORY) {
    redirectWith("/savings", {
      ...(backMonth ? { month: backMonth } : {}),
      error: "repayment",
    });
  }

  const { data: repaymentRows, error: repayError } = await db()
    .from("savings_repayments")
    .select("amount")
    .eq("user_id", user.id)
    .eq("borrowing_id", id);

  if (repayError) {
    redirectWith("/savings", {
      ...(backMonth ? { month: backMonth } : {}),
      error: "repayment",
    });
  }

  const repaid = (repaymentRows ?? []).reduce(
    (sum, row) => sum + Number(row.amount),
    0
  );
  const outstandingCents = Math.round(
    (Number(borrowing.amount) - repaid) * 100
  );

  if (
    outstandingCents <= 0 ||
    Math.round(amount * 100) > outstandingCents
  ) {
    redirectWith("/savings", {
      ...(backMonth ? { month: backMonth } : {}),
      error: "repayment-too-much",
    });
  }

  let monthId: string | null = null;
  if (isValidMonth(month)) {
    const monthRow = await getMonth(user.id, month);
    monthId = monthRow?.id ?? null;
  }

  const { error: insertError } = await db()
    .from("savings_repayments")
    .insert({
      user_id: user.id,
      borrowing_id: id,
      month_id: monthId,
      amount,
      notes,
    });

  if (insertError) {
    redirectWith("/savings", {
      ...(backMonth ? { month: backMonth } : {}),
      error: "repayment",
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings");
  revalidatePath("/", "layout");
  redirectWith("/savings", {
    ...(backMonth ? { month: backMonth } : {}),
    ok: "savings-repaid",
  });
}

export async function updateBorrowingAction(
  formData: FormData
): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const amount = parseAmount(formData.get("amount"));
  const date = String(formData.get("date") ?? "");
  const notes = cleanNotes(formData.get("notes"));
  const month = String(formData.get("month") ?? "");
  const from = String(formData.get("from") ?? "savings");
  const backPath = from === "dashboard" ? "/dashboard" : "/savings";
  const backMonth = isValidMonth(month) ? month : undefined;

  if (!id || amount === null || !isValidDate(date)) {
    redirectWith(backPath, {
      ...(backMonth ? { month: backMonth } : {}),
      error: "borrow-update",
    });
  }

  const { data: borrowing, error } = await db()
    .from("transactions")
    .select("id, month_id, amount, subcategory")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !borrowing || borrowing.subcategory !== BORROWED_CATEGORY) {
    redirectWith(backPath, {
      ...(backMonth ? { month: backMonth } : {}),
      error: "borrow-update",
    });
  }

  const monthData = await getMonthById(user.id, borrowing.month_id);
  if (!monthData) {
    redirectWith(backPath, {
      ...(backMonth ? { month: backMonth } : {}),
      error: "borrow-update",
    });
  }

  const [transactions, borrowings, repayments] = await Promise.all([
    listTransactions(user.id, monthData.id),
    listSavingsBorrowings(user.id),
    listRepayments(user.id),
  ]);
  const repaid = repayments
    .filter((repayment) => repayment.borrowing_id === id)
    .reduce((sum, repayment) => sum + repayment.amount, 0);

  if (Math.round(amount * 100) < Math.round(repaid * 100)) {
    redirectWith(backPath, {
      month: monthData.month,
      error: "borrow-repaid",
    });
  }

  const repaidForMonth = borrowings
    .filter((item) => item.month_id === monthData.id)
    .reduce((sum, item) => sum + item.repaid, 0);
  const summary = buildMonthSummary(monthData.salary, transactions, {
    repaid: repaidForMonth,
  });
  const previousAmount = Number(borrowing.amount);
  const oldOutstanding = Math.max(0, previousAmount - repaid);
  const maxAmount = summary.savingsAvailable + oldOutstanding + repaid;

  if (amount > previousAmount && !summary.budgetExceeded) {
    redirectWith(backPath, {
      month: monthData.month,
      error: "not-over-budget",
    });
  }

  if (Math.round(amount * 100) > Math.round(maxAmount * 100)) {
    redirectWith(backPath, {
      month: monthData.month,
      error: "savings-insufficient",
    });
  }

  const { error: updateError } = await db()
    .from("transactions")
    .update({ amount, date, notes })
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("subcategory", BORROWED_CATEGORY);

  if (updateError) {
    redirectWith(backPath, {
      month: monthData.month,
      error: "borrow-update",
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings");
  revalidatePath("/", "layout");
  redirectWith(backPath, { month: monthData.month, ok: "savings-borrow-updated" });
}

export async function deleteBorrowingAction(
  formData: FormData
): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const month = String(formData.get("month") ?? "");
  const backMonth = isValidMonth(month) ? month : undefined;

  if (!id) {
    redirectWith("/savings", {
      ...(backMonth ? { month: backMonth } : {}),
      error: "borrow-delete",
    });
  }

  const { data: borrowing, error } = await db()
    .from("transactions")
    .select("id, month_id, subcategory")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !borrowing || borrowing.subcategory !== BORROWED_CATEGORY) {
    redirectWith("/savings", {
      ...(backMonth ? { month: backMonth } : {}),
      error: "borrow-delete",
    });
  }

  const { error: deleteError } = await db()
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("subcategory", BORROWED_CATEGORY);

  if (deleteError) {
    redirectWith("/savings", {
      ...(backMonth ? { month: backMonth } : {}),
      error: "borrow-delete",
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/savings");
  revalidatePath("/", "layout");
  redirectWith("/savings", {
    ...(backMonth ? { month: backMonth } : {}),
    ok: "savings-borrow-deleted",
  });
}

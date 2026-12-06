"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { CATEGORY_KEYS } from "@/lib/budget";
import { db } from "@/lib/db";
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
    .select("id, month_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !transaction) {
    redirectWith("/transactions", { error: "transaction" });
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
    .select("id, month_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !transaction) {
    redirectWith("/transactions", { error: "transaction" });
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
  redirectWith("/transactions", {
    ...(monthRow?.month ? { month: monthRow.month } : {}),
    ok: "expense-deleted",
  });
}

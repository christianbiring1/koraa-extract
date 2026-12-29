"use client";

import { updateBorrowingAction } from "@/app/actions/budget";
import type { Currency } from "@/lib/format";
import { useI18n } from "./i18n-provider";
import { SubmitButton } from "./submit-button";

export function SavingsBorrowEditForm({
  id,
  month,
  currency,
  amount,
  date,
  notes,
}: {
  id: string;
  month: string;
  currency: Currency;
  amount: number;
  date: string;
  notes: string | null;
}) {
  const { m } = useI18n();

  return (
    <form action={updateBorrowingAction} className="form borrow-edit-form">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="month" value={month} />

      <label className="field">
        <span>{m.savings.borrowAmount}</span>
        <span className="money-field">
          <span className="money-prefix">
            {currency === "USD" ? "$" : currency}
          </span>
          <input
            type="number"
            name="amount"
            required
            min="0.01"
            step="0.01"
            inputMode="decimal"
            defaultValue={amount}
          />
        </span>
      </label>

      <label className="field">
        <span>{m.expense.date}</span>
        <input type="date" name="date" required defaultValue={date} />
      </label>

      <label className="field">
        <span>{m.savings.borrowNotes}</span>
        <input
          type="text"
          name="notes"
          maxLength={400}
          defaultValue={notes ?? ""}
          placeholder={m.savings.borrowNotesPlaceholder}
        />
      </label>

      <SubmitButton className="btn primary full">
        {m.common.save}
      </SubmitButton>
    </form>
  );
}

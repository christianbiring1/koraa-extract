"use client";

import { borrowFromSavingsAction } from "@/app/actions/budget";
import {
  currentMonthKey,
  todayISO,
  type Currency,
} from "@/lib/format";
import { useI18n } from "./i18n-provider";
import { SubmitButton } from "./submit-button";

export function SavingsBorrowForm({
  month,
  currency,
  max,
  defaultDate,
  after = "savings",
  compact = false,
  minimal = false,
}: {
  month: string;
  currency: Currency;
  max: number;
  defaultDate?: string;
  after?: "dashboard" | "savings";
  compact?: boolean;
  minimal?: boolean;
}) {
  const { m } = useI18n();
  const date = defaultDate ?? (month === currentMonthKey() ? todayISO() : `${month}-01`);

  if (minimal) {
    return (
      <form action={borrowFromSavingsAction} className="borrow-inline">
        <input type="hidden" name="month" value={month} />
        <input type="hidden" name="from" value={after} />
        <span className="money-field">
          <span className="money-prefix">
            {currency === "USD" ? "$" : currency}
          </span>
          <input
            type="number"
            name="amount"
            required
            min="0.01"
            max={max}
            step="0.01"
            inputMode="decimal"
            placeholder="0"
            aria-label={m.savings.borrowAmount}
          />
        </span>
        <span className="money-field date-field">
          <input
            type="date"
            name="date"
            required
            defaultValue={date}
            aria-label={m.expense.date}
          />
        </span>
        <SubmitButton className="btn primary small">
          {m.savings.borrowShort}
        </SubmitButton>
      </form>
    );
  }

  return (
    <form
      action={borrowFromSavingsAction}
      className={`form borrow-form ${compact ? "compact" : ""}`}
    >
      <input type="hidden" name="month" value={month} />
      <input type="hidden" name="from" value={after} />

      <div className="form-grid">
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
              max={max}
              step="0.01"
              inputMode="decimal"
              placeholder="0"
            />
          </span>
        </label>

        <label className="field">
          <span>{m.expense.date}</span>
          <input
            type="date"
            name="date"
            required
            defaultValue={date}
          />
        </label>

        <label className="field field-wide">
          <span>{m.savings.borrowNotes}</span>
          <input
            type="text"
            name="notes"
            maxLength={400}
            placeholder={m.savings.borrowNotesPlaceholder}
          />
        </label>
      </div>

      <SubmitButton className="btn primary full">
        {m.savings.borrowSubmit}
      </SubmitButton>
    </form>
  );
}

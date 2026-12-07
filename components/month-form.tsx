"use client";

import { setSalaryAction } from "@/app/actions/budget";
import { useI18n } from "./i18n-provider";
import { SubmitButton } from "./submit-button";

export function MonthForm({
  mode,
  month,
  salary,
  notes,
  currency,
  submitLabel,
}: {
  mode: "new" | "edit";
  month: string;
  salary?: number;
  notes?: string | null;
  currency: string;
  submitLabel: string;
}) {
  const { m } = useI18n();

  return (
    <form action={setSalaryAction} className="form">
      {mode === "edit" ? (
        <input type="hidden" name="month" value={month} />
      ) : (
        <label className="field">
          <span>{m.dashboard.month}</span>
          <input type="month" name="month" required defaultValue={month} />
        </label>
      )}

      <label className="field">
        <span>{m.dashboard.netSalary}</span>
        <span className="money-field">
          <span className="money-prefix">{currency === "USD" ? "$" : currency}</span>
          <input
            type="number"
            name="salary"
            required
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="0"
            defaultValue={salary && salary > 0 ? salary : ""}
          />
        </span>
      </label>

      <label className="field">
        <span>{m.expense.notes}</span>
        <input
          type="text"
          name="notes"
          maxLength={400}
          defaultValue={notes ?? ""}
          placeholder={m.dashboard.salaryPlaceholder}
        />
      </label>

      <SubmitButton className="btn primary full">{submitLabel}</SubmitButton>
    </form>
  );
}

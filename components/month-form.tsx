import { setSalaryAction } from "@/app/actions/budget";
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
  return (
    <form action={setSalaryAction} className="form">
      {mode === "edit" ? (
        <input type="hidden" name="month" value={month} />
      ) : (
        <label className="field">
          <span>Month</span>
          <input type="month" name="month" required defaultValue={month} />
        </label>
      )}

      <label className="field">
        <span>Net monthly salary</span>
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
        <span>Notes (optional)</span>
        <input
          type="text"
          name="notes"
          maxLength={400}
          defaultValue={notes ?? ""}
          placeholder="e.g. Net pay after tax"
        />
      </label>

      <SubmitButton pendingText="Saving plan…" className="btn primary full">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}

import {
  addTransactionAction,
  updateTransactionAction,
} from "@/app/actions/budget";
import { BUCKETS, categoriesForBucket } from "@/lib/budget";
import type { EditableTransaction } from "@/lib/data";
import type { Currency } from "@/lib/format";
import { PAID_WITH_OPTIONS } from "@/lib/validation";
import { SubmitButton } from "./submit-button";

export function TransactionForm({
  month,
  currency,
  defaultDate,
  compact = false,
  after = "transactions",
  transaction,
}: {
  month: string;
  currency: Currency;
  defaultDate: string;
  compact?: boolean;
  after?: "dashboard" | "transactions";
  transaction?: EditableTransaction;
}) {
  const editing = Boolean(transaction);

  return (
    <form
      action={editing ? updateTransactionAction : addTransactionAction}
      className="form"
    >
      <input type="hidden" name="month" value={month} />
      <input type="hidden" name="from" value={after} />
      {editing && <input type="hidden" name="id" value={transaction!.id} />}
      {compact && !editing && <input type="hidden" name="date" value={defaultDate} />}

      <div className={compact ? "form-stack" : "form-grid"}>
        <label className="field">
          <span>What was it?</span>
          <input
            type="text"
            name="name"
            required
            maxLength={120}
            placeholder="e.g. Groceries at the market"
            defaultValue={transaction?.name ?? ""}
          />
        </label>

        <label className="field">
          <span>Amount</span>
          <span className="money-field">
            <span className="money-prefix">{currency === "USD" ? "$" : currency}</span>
            <input
              type="number"
              name="amount"
              required
              min="0.01"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              defaultValue={transaction?.amount ?? ""}
            />
          </span>
        </label>

        <label className="field">
          <span>Category</span>
          <select
            name="subcategory"
            required
            defaultValue={transaction?.subcategory ?? ""}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {BUCKETS.map((bucket) => (
              <optgroup key={bucket.key} label={bucket.name}>
                {categoriesForBucket(bucket.key).map((category) => (
                  <option key={category.key} value={category.key}>
                    {category.emoji} {category.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        {!compact && (
          <>
            <label className="field">
              <span>Date</span>
              <input
                type="date"
                name="date"
                required
                defaultValue={transaction?.date ?? defaultDate}
              />
            </label>

            <label className="field">
              <span>Paid with</span>
              <select name="paid_with" defaultValue={transaction?.paid_with ?? ""}>
                <option value="">Not specified</option>
                {PAID_WITH_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="field field-wide">
              <span>Notes (optional)</span>
              <input
                type="text"
                name="notes"
                maxLength={400}
                placeholder="Anything worth remembering"
                defaultValue={transaction?.notes ?? ""}
              />
            </label>
          </>
        )}
      </div>

      <SubmitButton pendingText="Saving…" className="btn primary full">
        {editing ? "Save changes" : "Add expense"}
      </SubmitButton>
    </form>
  );
}

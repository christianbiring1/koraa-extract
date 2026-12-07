import {
  addTransactionAction,
  updateTransactionAction,
} from "@/app/actions/budget";
import { BUCKETS, categoriesForBucket } from "@/lib/budget";
import { categoryLabel } from "@/lib/i18n";
import { useI18n } from "./i18n-provider";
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
  const { m } = useI18n();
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
          <span>{m.expense.what}</span>
          <input
            type="text"
            name="name"
            required
            maxLength={120}
            placeholder={m.expense.whatPlaceholder}
            defaultValue={transaction?.name ?? ""}
          />
        </label>

        <label className="field">
          <span>{m.expense.amount}</span>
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
          <span>{m.expense.category}</span>
          <select
            name="subcategory"
            required
            defaultValue={transaction?.subcategory ?? ""}
          >
            <option value="" disabled>
              {m.expense.chooseCategory}
            </option>
            {BUCKETS.map((bucket) => (
              <optgroup key={bucket.key} label={m.buckets[bucket.key]}>
                {categoriesForBucket(bucket.key).map((category) => (
                  <option key={category.key} value={category.key}>
                    {category.emoji} {categoryLabel(m, category.key, category.name)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        {!compact && (
          <>
            <label className="field">
              <span>{m.expense.date}</span>
              <input
                type="date"
                name="date"
                required
                defaultValue={transaction?.date ?? defaultDate}
              />
            </label>

            <label className="field">
              <span>{m.expense.paidWith}</span>
              <select name="paid_with" defaultValue={transaction?.paid_with ?? ""}>
                <option value="">{m.paidWith.none}</option>
                {PAID_WITH_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {m.paidWith[option]}
                  </option>
                ))}
              </select>
            </label>

            <label className="field field-wide">
              <span>{m.expense.notes}</span>
              <input
                type="text"
                name="notes"
                maxLength={400}
                placeholder={m.expense.notesPlaceholder}
                defaultValue={transaction?.notes ?? ""}
              />
            </label>
          </>
        )}
      </div>

      <SubmitButton className="btn primary full">
        {editing ? m.expense.saveSubmit : m.expense.addSubmit}
      </SubmitButton>
    </form>
  );
}

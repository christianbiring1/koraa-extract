"use client";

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
import { SelectDropdown } from "./select-dropdown";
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

        <div className="field">
          <span>{m.expense.category}</span>
          <SelectDropdown
            name="subcategory"
            defaultValue={transaction?.subcategory ?? ""}
            placeholder={m.expense.chooseCategory}
            ariaLabel={m.expense.category}
            groups={BUCKETS.map((bucket) => ({
              label: m.buckets[bucket.key],
              options: categoriesForBucket(bucket.key).map((category) => ({
                value: category.key,
                label: `${category.emoji} ${categoryLabel(m, category.key, category.name)}`,
              })),
            }))}
          />
        </div>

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

            <div className="field">
              <span>{m.expense.paidWith}</span>
              <SelectDropdown
                name="paid_with"
                defaultValue={transaction?.paid_with ?? ""}
                ariaLabel={m.expense.paidWith}
                options={[
                  { value: "", label: m.paidWith.none },
                  ...PAID_WITH_OPTIONS.map((option) => ({
                    value: option,
                    label: m.paidWith[option],
                  })),
                ]}
              />
            </div>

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

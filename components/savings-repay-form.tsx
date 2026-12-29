"use client";

import { repaySavingsAction } from "@/app/actions/budget";
import type { Currency } from "@/lib/format";
import { useI18n } from "./i18n-provider";
import { SubmitButton } from "./submit-button";

export function SavingsRepayForm({
  borrowingId,
  outstanding,
  currency,
  month,
}: {
  borrowingId: string;
  outstanding: number;
  currency: Currency;
  month?: string;
}) {
  const { m } = useI18n();

  return (
    <form action={repaySavingsAction} className="repay-form">
      <input type="hidden" name="id" value={borrowingId} />
      {month && <input type="hidden" name="month" value={month} />}
      <span className="money-field">
        <span className="money-prefix">
          {currency === "USD" ? "$" : currency}
        </span>
        <input
          type="number"
          name="amount"
          required
          min="0.01"
          max={outstanding}
          step="0.01"
          inputMode="decimal"
          defaultValue={outstanding}
          aria-label={m.savings.repaymentAmount}
        />
      </span>
      <SubmitButton className="btn primary small">
        {m.savings.repaySubmit}
      </SubmitButton>
    </form>
  );
}

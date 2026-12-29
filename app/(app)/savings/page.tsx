import Link from "next/link";
import { deleteBorrowingAction } from "@/app/actions/budget";
import { BorrowDialog } from "@/components/borrow-dialog";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash } from "@/components/flash";
import { MonthSelect } from "@/components/month-select";
import { SavingsRepayForm } from "@/components/savings-repay-form";
import { TrashIcon } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { buildMonthSummary } from "@/lib/budget";
import {
  listMonths,
  listRepayments,
  listSavingsBorrowings,
  listTransactions,
} from "@/lib/data";
import { errorMessage, okMessage } from "@/lib/flash";
import { interpolate } from "@/lib/i18n";
import {
  formatMoney,
  formatMonth,
  formatShortDate,
  resolveSelectedMonth,
} from "@/lib/format";
import { getI18n, getRememberedMonth } from "@/lib/preferences";

type SavingsParams = {
  month?: string;
  ok?: string;
  error?: string;
};

export default async function SavingsPage({
  searchParams,
}: {
  searchParams: Promise<SavingsParams>;
}) {
  const [{ locale, m }, user, params, rememberedMonth] = await Promise.all([
    getI18n(),
    requireUser(),
    searchParams,
    getRememberedMonth(),
  ]);

  const months = await listMonths(user.id);
  const selected = resolveSelectedMonth(
    months,
    params.month,
    rememberedMonth
  );
  const ok = okMessage(params.ok, m);
  const error = errorMessage(params.error, m);

  if (!selected) {
    return (
      <div className="page">
        <header className="page-head">
          <div>
            <p className="eyebrow">{m.savings.eyebrow}</p>
            <h1>{m.savings.title}</h1>
            <p className="page-sub">{m.savings.noMonthSubtitle}</p>
          </div>
        </header>

        <section className="card empty-state">
          <span className="empty-emoji" aria-hidden="true">
            🌱
          </span>
          <h2>{m.savings.noMonthTitle}</h2>
          <p>{m.savings.noMonthBody}</p>
          <Link className="btn primary" href="/dashboard">
            {m.savings.goOverview}
          </Link>
        </section>
      </div>
    );
  }

  const [transactions, borrowings, repayments] = await Promise.all([
    listTransactions(user.id, selected.id),
    listSavingsBorrowings(user.id),
    listRepayments(user.id),
  ]);

  const repaidForMonth = borrowings
    .filter((borrowing) => borrowing.month_id === selected.id)
    .reduce((sum, borrowing) => sum + borrowing.repaid, 0);
  const summary = buildMonthSummary(selected.salary, transactions, {
    repaid: repaidForMonth,
  });
  const selectedBorrowings = borrowings.filter(
    (borrowing) => borrowing.month_id === selected.id
  );
  const outstanding = borrowings.filter(
    (borrowing) => borrowing.outstanding > 0
  );
  const totalOutstanding = outstanding.reduce(
    (sum, borrowing) => sum + borrowing.outstanding,
    0
  );
  const monthByKey = new Map(months.map((month) => [month.id, month.month]));
  const borrowingById = new Map(
    borrowings.map((borrowing) => [borrowing.id, borrowing])
  );
  const currency = user.currency;
  const monthLabel = formatMonth(selected.month, "long", locale);
  const canBorrow = summary.budgetExceeded && summary.savingsAvailable > 0;
  const borrowedShare =
    summary.savingsAllocated > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (summary.savingsOutstanding / summary.savingsAllocated) * 100
          )
        )
      : 0;

  return (
    <div className="page savings-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{m.savings.eyebrow}</p>
          <h1>{m.savings.title}</h1>
          <p className="page-sub">{m.savings.subtitle}</p>
        </div>
        <div className="head-actions">
          <MonthSelect
            months={months}
            value={selected.month}
            basePath="/savings"
          />
        </div>
      </header>

      {ok && <Flash>{ok}</Flash>}
      {error && <Flash tone="error">{error}</Flash>}

      <section className="card savings-hero">
        <div className="savings-hero-main">
          <span className="savings-hero-label">{m.savings.statPlan}</span>
          <strong className="savings-hero-value">
            {formatMoney(summary.savingsPlan, currency, locale)}
          </strong>
          <span className="savings-hero-meta">
            {monthLabel} ·{" "}
            {interpolate(m.savings.borrowUpTo, {
              amount: formatMoney(summary.savingsAvailable, currency, locale),
            })}
          </span>
        </div>

        <div className="savings-hero-stats">
          <div>
            <span>{m.savings.statAllocated}</span>
            <strong>
              {formatMoney(summary.savingsAllocated, currency, locale)}
            </strong>
          </div>
          <div>
            <span>{m.savings.statBorrowed}</span>
            <strong>
              {formatMoney(summary.savingsBorrowed, currency, locale)}
            </strong>
          </div>
          <div>
            <span>{m.savings.statRepaid}</span>
            <strong>
              {formatMoney(summary.savingsRepaid, currency, locale)}
            </strong>
          </div>
          <div>
            <span>{m.savings.statAvailable}</span>
            <strong>
              {formatMoney(summary.savingsAvailable, currency, locale)}
            </strong>
          </div>
        </div>

        <div
          className="savings-hero-bar"
          role="progressbar"
          aria-label={`${m.savings.statBorrowed} — ${formatMoney(
            summary.savingsOutstanding,
            currency,
            locale
          )}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(borrowedShare)}
        >
          <span style={{ width: `${borrowedShare}%` }} />
        </div>
      </section>

      <div className="savings-grid">
        <div className="savings-main">
          <section className="card savings-panel" id="borrow">
            <div className="card-head">
              <div>
                <h2>{m.savings.borrowedTitle}</h2>
                <p className="muted small">
                  {interpolate(m.savings.borrowedSubtitle, {
                    month: monthLabel,
                  })}
                </p>
              </div>
              <BorrowDialog
                mode="create"
                month={selected.month}
                currency={currency}
                max={summary.savingsAvailable}
                disabled={!canBorrow}
                disabledReason={
                  summary.budgetExceeded
                    ? m.savings.borrowNoSavings
                    : m.savings.borrowNotEligible
                }
              />
            </div>

            {canBorrow ? (
              <p className="savings-notice">
                {interpolate(m.savings.borrowEligible, {
                  amount: formatMoney(summary.budgetOverBy, currency, locale),
                  available: formatMoney(
                    summary.savingsAvailable,
                    currency,
                    locale
                  ),
                })}
              </p>
            ) : (
              <p className="savings-status-note">
                {summary.budgetExceeded
                  ? m.savings.borrowNoSavings
                  : m.savings.borrowNotEligible}
              </p>
            )}

            {selectedBorrowings.length === 0 ? (
              <div className="savings-empty">
                <span className="savings-empty-icon" aria-hidden="true">
                  🪙
                </span>
                <p>{m.savings.noBorrowings}</p>
              </div>
            ) : (
              <div className="table-wrap savings-table-wrap">
                <table className="data-table savings-borrow-table">
                  <thead>
                    <tr>
                      <th className="col-date" scope="col">
                        {m.transactions.tableDate}
                      </th>
                      <th scope="col">{m.savings.reason}</th>
                      <th className="col-amount" scope="col">
                        {m.transactions.tableAmount}
                      </th>
                      <th scope="col">{m.savings.status}</th>
                      <th className="col-actions" scope="col">
                        <span className="sr-only">
                          {m.transactions.tableActions}
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedBorrowings.map((borrowing) => (
                      <tr key={borrowing.id} id={`borrow-${borrowing.id}`}>
                        <td className="col-date">
                          {formatShortDate(borrowing.date, locale)}
                        </td>
                        <td>
                          <span className="table-name">
                            {borrowing.notes || "—"}
                          </span>
                        </td>
                        <td className="col-amount">
                          {formatMoney(borrowing.amount, currency, locale)}
                        </td>
                        <td>
                          <span
                            className={`status-pill ${
                              borrowing.outstanding > 0 ? "watch" : "on-track"
                            }`}
                          >
                            {borrowing.outstanding > 0
                              ? m.savings.outstandingBadge
                              : m.savings.repaidBadge}
                          </span>
                        </td>
                        <td className="col-actions">
                          <div className="table-actions">
                            <BorrowDialog
                              mode="edit"
                              id={borrowing.id}
                              month={selected.month}
                              currency={currency}
                              amount={borrowing.amount}
                              date={borrowing.date}
                              notes={borrowing.notes}
                            />
                            <form action={deleteBorrowingAction}>
                              <input
                                type="hidden"
                                name="id"
                                value={borrowing.id}
                              />
                              <input
                                type="hidden"
                                name="month"
                                value={selected.month}
                              />
                              <ConfirmSubmit
                                message={interpolate(
                                  m.savings.deleteBorrowConfirm,
                                  {
                                    amount: formatMoney(
                                      borrowing.amount,
                                      currency,
                                      locale
                                    ),
                                  }
                                )}
                                title={m.savings.deleteBorrow}
                                className="icon-button danger"
                              >
                                <TrashIcon />
                              </ConfirmSubmit>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="savings-aside">
          <section className="card savings-panel" id="repayments">
            <div className="card-head">
              <div>
                <h2>{m.savings.repaymentsTitle}</h2>
                <p className="muted small">{m.savings.repaymentsSubtitle}</p>
              </div>
              {outstanding.length > 0 && (
                <span className="head-total">
                  {formatMoney(totalOutstanding, currency, locale)}
                  <span>{m.savings.outstandingBadge}</span>
                </span>
              )}
            </div>

            <h3 className="savings-subhead">{m.savings.outstandingTitle}</h3>
            {outstanding.length === 0 ? (
              <div className="savings-empty compact">
                <span className="savings-empty-icon" aria-hidden="true">
                  ✓
                </span>
                <p>{m.savings.noOutstanding}</p>
              </div>
            ) : (
              <ul className="outstanding-list">
                {outstanding.map((borrowing) => (
                  <li className="outstanding-item" key={borrowing.id}>
                    <div className="outstanding-info">
                      <span className="savings-row-icon" aria-hidden="true">
                        🪙
                      </span>
                      <div className="savings-row-main">
                        <strong>
                          {interpolate(m.savings.borrowedFrom, {
                            month: formatMonth(borrowing.month, "long", locale),
                          })}
                        </strong>
                        <span>
                          {interpolate(m.savings.remaining, {
                            amount: formatMoney(
                              borrowing.outstanding,
                              currency,
                              locale
                            ),
                          })}
                          {borrowing.notes ? ` · ${borrowing.notes}` : ""}
                        </span>
                      </div>
                    </div>
                    <SavingsRepayForm
                      borrowingId={borrowing.id}
                      outstanding={borrowing.outstanding}
                      currency={currency}
                      month={selected.month}
                    />
                  </li>
                ))}
              </ul>
            )}

            <h3 className="savings-subhead">{m.savings.historyTitle}</h3>
            {repayments.length === 0 ? (
              <div className="savings-empty compact">
                <span className="savings-empty-icon" aria-hidden="true">
                  🧾
                </span>
                <p>{m.savings.noRepayments}</p>
              </div>
            ) : (
              <ul className="savings-list">
                {repayments.map((repayment) => {
                  const borrowing = borrowingById.get(repayment.borrowing_id);
                  const paidMonth = repayment.month_id
                    ? monthByKey.get(repayment.month_id)
                    : undefined;

                  return (
                    <li className="savings-row" key={repayment.id}>
                      <span className="savings-row-icon" aria-hidden="true">
                        ✅
                      </span>
                      <div className="savings-row-main">
                        <strong>
                          {borrowing
                            ? interpolate(m.savings.borrowedFrom, {
                                month: formatMonth(
                                  borrowing.month,
                                  "long",
                                  locale
                                ),
                              })
                            : m.savings.repaymentsTitle}
                        </strong>
                        <span>
                          {formatShortDate(
                            repayment.paid_at.slice(0, 10),
                            locale
                          )}
                          {paidMonth
                            ? ` · ${interpolate(m.savings.paidInMonth, {
                                month: formatMonth(paidMonth, "long", locale),
                              })}`
                            : ""}
                        </span>
                      </div>
                      <div className="savings-row-money">
                        <strong>
                          {formatMoney(repayment.amount, currency, locale)}
                        </strong>
                        <span>{m.savings.repaidBadge}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

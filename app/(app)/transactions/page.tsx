import Link from "next/link";
import { deleteTransactionAction } from "@/app/actions/budget";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash } from "@/components/flash";
import { PencilIcon, TrashIcon } from "@/components/icons";
import { MonthSelect } from "@/components/month-select";
import { TransactionForm } from "@/components/transaction-form";
import { requireUser } from "@/lib/auth";
import { buildMonthSummary, CATEGORY_BY_KEY } from "@/lib/budget";
import { getMonth, listMonths, listTransactions } from "@/lib/data";
import { errorMessage, okMessage } from "@/lib/flash";
import {
  formatMonth,
  formatMoney,
  formatShortDate,
  todayISO,
} from "@/lib/format";

type TransactionsParams = {
  month?: string;
  ok?: string;
  error?: string;
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<TransactionsParams>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const months = await listMonths(user.id);
  const selected =
    months.find((option) => option.month === params.month) ?? months[0] ?? null;
  const monthData = selected ? await getMonth(user.id, selected.month) : null;
  const transactions = monthData
    ? await listTransactions(user.id, monthData.id)
    : [];
  const summary = monthData
    ? buildMonthSummary(monthData.salary, transactions)
    : null;
  const ok = okMessage(params.ok);
  const error = errorMessage(params.error);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Transactions</p>
          <h1>Money in motion</h1>
          <p className="page-sub">
            {monthData
              ? `Everything counted against ${formatMonth(monthData.month)}.`
              : "Add a month on the overview page to start logging expenses."}
          </p>
        </div>
        <div className="head-actions">
          {monthData && (
            <MonthSelect months={months} value={monthData.month} basePath="/transactions" />
          )}
        </div>
      </header>

      {ok && <Flash>{ok}</Flash>}
      {error && <Flash tone="error">{error}</Flash>}

      {!monthData || !summary ? (
        <section className="card empty-state">
          <span className="empty-emoji" aria-hidden="true">
            🧾
          </span>
          <h2>No month to track yet</h2>
          <p>Create your first monthly plan and every expense will land here.</p>
          <Link className="btn primary" href="/dashboard">
            Go to overview
          </Link>
        </section>
      ) : (
        <>
          <section className="inline-stats">
            <div>
              <span>Salary</span>
              <strong>{formatMoney(summary.salary, user.currency)}</strong>
            </div>
            <div>
              <span>Spent</span>
              <strong>{formatMoney(summary.totalSpent, user.currency)}</strong>
            </div>
            <div>
              <span>{summary.totalRemaining < 0 ? "Over" : "Left"}</span>
              <strong className={summary.totalRemaining < 0 ? "negative" : ""}>
                {formatMoney(Math.abs(summary.totalRemaining), user.currency)}
              </strong>
            </div>
            <div>
              <span>Entries</span>
              <strong>{transactions.length}</strong>
            </div>
          </section>

          <div className="transactions-grid">
            <section className="card tx-form-card">
              <div className="card-head">
                <div>
                  <h2>Add expense</h2>
                  <p className="muted small">
                    It will be counted against {formatMonth(monthData.month)}.
                  </p>
                </div>
              </div>
              <TransactionForm
                month={monthData.month}
                currency={user.currency}
                defaultDate={todayISO()}
              />
            </section>

            <section className="card">
              <div className="card-head">
                <div>
                  <h2>Expense log</h2>
                  <p className="muted small">
                    {transactions.length} entr{transactions.length === 1 ? "y" : "ies"}
                  </p>
                </div>
              </div>

              {transactions.length === 0 ? (
                <div className="empty-state small">
                  <span className="empty-emoji" aria-hidden="true">
                    🌿
                  </span>
                  <h3>Nothing recorded yet</h3>
                  <p>Your first expense will show up here.</p>
                </div>
              ) : (
                <div className="tx-list">
                  {transactions.map((transaction) => {
                    const category = CATEGORY_BY_KEY.get(transaction.subcategory);

                    return (
                      <article className="tx-row" key={transaction.id}>
                        <span
                          className={`tx-emoji ${
                            category ? `bucket-${category.bucket}` : ""
                          }`}
                          aria-hidden="true"
                        >
                          {category?.emoji ?? "🧾"}
                        </span>

                        <div className="tx-main">
                          <strong>{transaction.name}</strong>
                          <span>
                            {formatShortDate(transaction.date)} ·{" "}
                            {category?.name ?? transaction.subcategory}
                            {transaction.paid_with
                              ? ` · ${transaction.paid_with}`
                              : ""}
                          </span>
                          {transaction.notes && (
                            <p className="tx-notes">{transaction.notes}</p>
                          )}
                        </div>

                        <span className="tx-amount">
                          -{formatMoney(transaction.amount, user.currency)}
                        </span>

                        <div className="tx-actions">
                          <Link
                            href={`/transactions/${transaction.id}/edit`}
                            className="icon-button"
                            title="Edit expense"
                            aria-label={`Edit ${transaction.name}`}
                          >
                            <PencilIcon />
                          </Link>
                          <form action={deleteTransactionAction}>
                            <input type="hidden" name="id" value={transaction.id} />
                            <ConfirmSubmit
                              message={`Delete “${transaction.name}”?`}
                              title="Delete expense"
                              className="icon-button danger"
                            >
                              <TrashIcon />
                            </ConfirmSubmit>
                          </form>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import { deleteTransactionAction } from "@/app/actions/budget";
import { AddExpenseButton } from "@/components/add-expense-dialog";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash } from "@/components/flash";
import { PencilIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { MonthSelect } from "@/components/month-select";
import { requireUser } from "@/lib/auth";
import {
  BUCKETS,
  buildMonthSummary,
  categoriesForBucket,
  CATEGORY_BY_KEY,
} from "@/lib/budget";
import {
  listMonthSpend,
  listMonths,
  queryTransactions,
  type SortDirection,
  type TransactionSort,
} from "@/lib/data";
import { errorMessage, okMessage } from "@/lib/flash";
import { categoryLabel, interpolate } from "@/lib/i18n";
import { getI18n } from "@/lib/preferences";
import {
  formatMonth,
  formatMoney,
  formatShortDate,
  todayISO,
} from "@/lib/format";
import { PAID_WITH_OPTIONS } from "@/lib/validation";

type TransactionsParams = {
  month?: string;
  page?: string;
  q?: string;
  category?: string;
  paid?: string;
  sort?: string;
  dir?: string;
  add?: string;
  ok?: string;
  error?: string;
};

const PAGE_SIZE = 8;
const SORT_KEYS: TransactionSort[] = ["date", "name", "amount", "category"];

function parsePage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

function pageNumberList(current: number, total: number): (number | "gap")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const wanted = new Set([1, total, current - 1, current, current + 1]);
  const pages = Array.from(wanted)
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const result: (number | "gap")[] = [];
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) result.push("gap");
    result.push(page);
  });
  return result;
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<TransactionsParams>;
}) {
  const [{ locale, m }, user, params] = await Promise.all([
    getI18n(),
    requireUser(),
    searchParams,
  ]);
  const months = await listMonths(user.id);
  const selected =
    months.find((option) => option.month === params.month) ?? months[0] ?? null;
  const monthData = selected;
  const ok = okMessage(params.ok, m);
  const error = errorMessage(params.error, m);

  if (!monthData) {
    return (
      <div className="page">
        <header className="page-head">
          <div>
            <p className="eyebrow">{m.transactions.eyebrow}</p>
            <h1>{m.transactions.title}</h1>
            <p className="page-sub">{m.transactions.noMonthSubtitle}</p>
          </div>
        </header>

        <section className="card empty-state">
          <span className="empty-emoji" aria-hidden="true">
            🧾
          </span>
          <h2>{m.transactions.noMonthTitle}</h2>
          <p>{m.transactions.noMonthBody}</p>
          <Link className="btn primary" href="/dashboard">
            {m.transactions.goOverview}
          </Link>
        </section>
      </div>
    );
  }

  const search = (params.q ?? "").trim().slice(0, 60);
  const category =
    params.category && CATEGORY_BY_KEY.has(params.category)
      ? params.category
      : undefined;
  const paidWith = (PAID_WITH_OPTIONS as readonly string[]).includes(
    params.paid ?? ""
  )
    ? params.paid
    : undefined;
  const sort = SORT_KEYS.includes(params.sort as TransactionSort)
    ? (params.sort as TransactionSort)
    : "date";
  const direction: SortDirection = params.dir === "asc" ? "asc" : "desc";
  const requestedPage = parsePage(params.page);

  let [table, allMonthTransactions] = await Promise.all([
    queryTransactions({
      userId: user.id,
      monthId: monthData.id,
      page: requestedPage,
      pageSize: PAGE_SIZE,
      search: search || undefined,
      category,
      paidWith,
      sort,
      direction,
    }),
    listMonthSpend(user.id, monthData.id),
  ]);

  if (table.total > 0 && table.page > table.pageCount) {
    table = await queryTransactions({
      userId: user.id,
      monthId: monthData.id,
      page: table.pageCount,
      pageSize: PAGE_SIZE,
      search: search || undefined,
      category,
      paidWith,
      sort,
      direction,
    });
  }

  const summary = buildMonthSummary(monthData.salary, allMonthTransactions);
  const hasFilters = Boolean(search || category || paidWith);

  const tableHref = (overrides: Record<string, string | undefined> = {}) => {
    const query = new URLSearchParams({ month: monthData.month });
    if (search) query.set("q", search);
    if (category) query.set("category", category);
    if (paidWith) query.set("paid", paidWith);
    query.set("sort", sort);
    query.set("dir", direction);

    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) query.delete(key);
      else query.set(key, value);
    }

    return `/transactions?${query.toString()}`;
  };

  const sortHref = (key: TransactionSort) => {
    const nextDirection: SortDirection =
      sort === key
        ? direction === "asc"
          ? "desc"
          : "asc"
        : key === "name" || key === "category"
          ? "asc"
          : "desc";
    return tableHref({ sort: key, dir: nextDirection });
  };

  const sortIndicator = (key: TransactionSort) => {
    if (sort !== key) return "↕";
    return direction === "asc" ? "↑" : "↓";
  };

  const startEntry = table.total === 0 ? 0 : (table.page - 1) * PAGE_SIZE + 1;
  const endEntry = Math.min(table.page * PAGE_SIZE, table.total);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{m.transactions.eyebrow}</p>
          <h1>{m.transactions.title}</h1>
          <p className="page-sub">
            {interpolate(m.transactions.subtitle, {
              month: formatMonth(monthData.month, "long", locale),
            })}
          </p>
        </div>
        <div className="head-actions">
          <MonthSelect
            months={months}
            value={monthData.month}
            basePath="/transactions"
          />
          <AddExpenseButton
            month={monthData.month}
            currency={user.currency}
            defaultDate={todayISO()}
            after="transactions"
            autoOpen={params.add === "1"}
          />
        </div>
      </header>

      {ok && <Flash>{ok}</Flash>}
      {error && <Flash tone="error">{error}</Flash>}

      <section className="inline-stats">
        <div>
          <span>{m.transactions.statSalary}</span>
          <strong>{formatMoney(summary.salary, user.currency, locale)}</strong>
        </div>
        <div>
          <span>{m.transactions.statSpent}</span>
          <strong>{formatMoney(summary.totalSpent, user.currency, locale)}</strong>
        </div>
        <div>
          <span>
            {summary.totalRemaining < 0
              ? m.transactions.statOver
              : m.transactions.statLeft}
          </span>
          <strong className={summary.totalRemaining < 0 ? "negative" : ""}>
            {formatMoney(
              Math.abs(summary.totalRemaining),
              user.currency,
              locale
            )}
          </strong>
        </div>
        <div>
          <span>{m.transactions.statRecords}</span>
          <strong>{allMonthTransactions.length}</strong>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>{m.transactions.logTitle}</h2>
            <p className="muted small">
              {table.total === 0
                ? m.transactions.noMatching
                : interpolate(m.transactions.showing, {
                    start: startEntry,
                    end: endEntry,
                    total: table.total,
                  })}
            </p>
          </div>
        </div>

        <form action="/transactions" method="get" className="table-filters">
          <input type="hidden" name="month" value={monthData.month} />
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="dir" value={direction} />

          <label className="filter-search">
            <SearchIcon className="filter-search-icon" />
            <input
              type="search"
              name="q"
              defaultValue={search}
              maxLength={60}
              placeholder={m.transactions.searchPlaceholder}
              aria-label={m.transactions.searchPlaceholder}
            />
          </label>

          <select
            name="category"
            defaultValue={category ?? ""}
            aria-label={m.transactions.tableCategory}
          >
            <option value="">{m.transactions.allCategories}</option>
            {BUCKETS.map((bucket) => (
              <optgroup key={bucket.key} label={m.buckets[bucket.key]}>
                {categoriesForBucket(bucket.key).map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.emoji} {categoryLabel(m, item.key, item.name)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <select
            name="paid"
            defaultValue={paidWith ?? ""}
            aria-label={m.transactions.tablePaidWith}
          >
            <option value="">{m.transactions.allPayments}</option>
            {PAID_WITH_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {m.paidWith[option]}
              </option>
            ))}
          </select>

          <button className="btn primary small" type="submit">
            {m.common.filter}
          </button>
          <Link className="btn ghost small" href={`/transactions?month=${monthData.month}`}>
            {m.common.reset}
          </Link>
        </form>

        {table.rows.length === 0 ? (
          <div className="empty-state small">
            <span className="empty-emoji" aria-hidden="true">
              {hasFilters ? "🔎" : "🌿"}
            </span>
            <h3>
              {hasFilters
                ? m.transactions.noMatchTitle
                : m.transactions.nothingTitle}
            </h3>
            <p>
              {hasFilters
                ? m.transactions.noMatchBody
                : m.transactions.nothingBody}
            </p>
            {hasFilters && (
              <Link className="btn ghost" href={`/transactions?month=${monthData.month}`}>
                {m.transactions.clearFilters}
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {(
                      [
                        ["date", m.transactions.tableDate],
                        ["name", m.transactions.tableExpense],
                      ] as const
                    ).map(([key, label]) => (
                      <th
                        key={key}
                        scope="col"
                        className={key === "date" ? "col-date" : undefined}
                      >
                        <Link
                          className={`sort-link ${sort === key ? "is-active" : ""}`}
                          href={sortHref(key)}
                        >
                          {label}
                          <span className="sort-arrow">{sortIndicator(key)}</span>
                        </Link>
                      </th>
                    ))}
                    <th className="col-category" scope="col">
                      <Link
                        className={`sort-link ${sort === "category" ? "is-active" : ""}`}
                        href={sortHref("category")}
                      >
                        {m.transactions.tableCategory}
                        <span className="sort-arrow">{sortIndicator("category")}</span>
                      </Link>
                    </th>
                    <th className="col-paid" scope="col">
                      {m.transactions.tablePaidWith}
                    </th>
                    <th className="col-amount" scope="col">
                      <Link
                        className={`sort-link ${sort === "amount" ? "is-active" : ""}`}
                        href={sortHref("amount")}
                      >
                        {m.transactions.tableAmount}
                        <span className="sort-arrow">{sortIndicator("amount")}</span>
                      </Link>
                    </th>
                    <th className="col-actions" scope="col">
                      <span className="sr-only">
                        {m.transactions.tableActions}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((transaction) => {
                    const categoryInfo = CATEGORY_BY_KEY.get(
                      transaction.subcategory
                    );

                    return (
                      <tr key={transaction.id}>
                        <td className="col-date">
                          {formatShortDate(transaction.date, locale)}
                        </td>
                        <td>
                          <span className="table-name">{transaction.name}</span>
                          <span className="table-mobile-meta">
                            {[
                              categoryInfo
                                ? categoryLabel(m, categoryInfo.key, categoryInfo.name)
                                : transaction.subcategory,
                              transaction.paid_with
                                ? (m.paidWith as Record<string, string>)[
                                    transaction.paid_with
                                  ]
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          {transaction.notes && (
                            <span className="table-note">{transaction.notes}</span>
                          )}
                        </td>
                        <td className="col-category">
                          <span className="table-category">
                            <span className="table-category-icon" aria-hidden="true">
                              {categoryInfo?.emoji ?? "🧾"}
                            </span>
                            {categoryInfo
                              ? categoryLabel(m, categoryInfo.key, categoryInfo.name)
                              : transaction.subcategory}
                          </span>
                        </td>
                        <td className="col-paid">
                          {transaction.paid_with
                            ? (m.paidWith as Record<string, string>)[
                                transaction.paid_with
                              ]
                            : "—"}
                        </td>
                        <td className="col-amount">
                          -{formatMoney(transaction.amount, user.currency, locale)}
                        </td>
                        <td className="col-actions">
                          <div className="table-actions">
                            <Link
                              className="icon-button"
                              href={`/transactions/${transaction.id}/edit`}
                              title={m.transactions.editExpense}
                              aria-label={`${m.transactions.editExpense}: ${transaction.name}`}
                            >
                              <PencilIcon />
                            </Link>
                            <form action={deleteTransactionAction}>
                              <input type="hidden" name="id" value={transaction.id} />
                              <ConfirmSubmit
                                message={interpolate(
                                  m.transactions.deleteConfirm,
                                  { name: transaction.name }
                                )}
                                title={m.transactions.deleteExpense}
                                className="icon-button danger"
                              >
                                <TrashIcon />
                              </ConfirmSubmit>
                            </form>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <nav
              className="pagination"
              aria-label={m.transactions.logTitle}
            >
              <span className="pagination-note">
                {interpolate(m.transactions.pageOf, {
                  page: table.page,
                  total: table.pageCount,
                })}
              </span>
              <div className="pagination-controls">
                {table.page > 1 ? (
                  <Link
                    className="page-button"
                    href={tableHref({ page: String(table.page - 1) })}
                    aria-label={m.transactions.previousPage}
                  >
                    ‹
                  </Link>
                ) : (
                  <span className="page-button is-disabled" aria-hidden="true">
                    ‹
                  </span>
                )}

                {pageNumberList(table.page, table.pageCount).map((page, index) =>
                  page === "gap" ? (
                    <span className="page-gap" key={`gap-${index}`}>
                      …
                    </span>
                  ) : (
                    <Link
                      key={page}
                      className={`page-button ${page === table.page ? "is-current" : ""}`}
                      href={tableHref({ page: String(page) })}
                      aria-current={page === table.page ? "page" : undefined}
                    >
                      {page}
                    </Link>
                  )
                )}

                {table.page < table.pageCount ? (
                  <Link
                    className="page-button"
                    href={tableHref({ page: String(table.page + 1) })}
                    aria-label={m.transactions.nextPage}
                  >
                    ›
                  </Link>
                ) : (
                  <span className="page-button is-disabled" aria-hidden="true">
                    ›
                  </span>
                )}
              </div>
            </nav>
          </>
        )}
      </section>
    </div>
  );
}

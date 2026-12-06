import Link from "next/link";
import { Flash } from "@/components/flash";
import { MonthForm } from "@/components/month-form";
import { MonthSelect } from "@/components/month-select";
import { StatusPill } from "@/components/status-pill";
import { TransactionForm } from "@/components/transaction-form";
import { ArrowRightIcon, PlusIcon } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import {
  BUCKETS,
  buildMonthSummary,
  CATEGORY_BY_KEY,
  rateLabel,
  type BucketSummary,
} from "@/lib/budget";
import { getMonth, listMonths, listTransactions } from "@/lib/data";
import { errorMessage, okMessage } from "@/lib/flash";
import {
  currentMonthKey,
  formatMoney,
  formatMonth,
  formatShortDate,
  monthPace,
  todayISO,
} from "@/lib/format";

type DashboardParams = {
  month?: string;
  new?: string;
  bucket?: string;
  ok?: string;
  error?: string;
};

function barTone(progress: number): string {
  if (progress > 100) return "over";
  if (progress >= 80) return "watch";
  return "";
}

function bucketHref(month: string, bucket?: string): string {
  const search = new URLSearchParams({ month });
  if (bucket) search.set("bucket", bucket);
  return `/dashboard?${search.toString()}`;
}

function BucketCard({
  bucket,
  currency,
}: {
  bucket: BucketSummary;
  currency: "RWF" | "CDF" | "USD";
}) {
  return (
    <article className={`bucket-card bucket-${bucket.key}`}>
      <div className="bucket-top">
        <span className="bucket-title">
          <span className="bucket-icon" aria-hidden="true">
            {bucket.icon}
          </span>
          {bucket.name}
        </span>
        <strong>{rateLabel(bucket.rate)}</strong>
      </div>
      <p>
        {formatMoney(bucket.spent, currency)}
        <span>of {formatMoney(bucket.allocated, currency)}</span>
      </p>
      <div
        className={`bar sm ${barTone(bucket.progress)}`}
        role="progressbar"
        aria-label={`${bucket.name} budget used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.round(bucket.progress))}
      >
        <span style={{ width: `${Math.min(100, Math.max(0, bucket.progress))}%` }} />
      </div>
    </article>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardParams>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const months = await listMonths(user.id);
  const selected =
    months.find((option) => option.month === params.month) ?? months[0] ?? null;
  const month = selected?.month ?? null;
  const monthData = selected ? await getMonth(user.id, selected.month) : null;
  const transactions = monthData
    ? await listTransactions(user.id, monthData.id)
    : [];
  const summary = monthData
    ? buildMonthSummary(monthData.salary, transactions)
    : null;
  const showNewMonth = Boolean(monthData) && params.new === "1";
  const ok = okMessage(params.ok);
  const error = errorMessage(params.error);
  const firstName = user.name.split(" ")[0];
  const currency = user.currency;

  const activeBucket = BUCKETS.find((bucket) => bucket.key === params.bucket);
  const visibleBuckets = activeBucket ? [activeBucket] : BUCKETS;
  const visibleCategoryCount = activeBucket
    ? summary?.categories.filter(
        (category) => category.bucket === activeBucket.key
      ).length ?? 0
    : 14;

  const pace = monthData ? monthPace(monthData.month) : null;
  const paceOnTrack =
    pace && summary ? summary.progress <= pace.elapsedPct + 5 : true;
  const paceLabel =
    pace?.state === "past"
      ? "Month closed"
      : pace?.state === "future"
        ? "Upcoming"
        : paceOnTrack
          ? "On pace"
          : "Watch pace";
  const recentTransactions = transactions.slice(0, 3);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Hi, {firstName}</h1>
          <p className="page-sub">
            {month
              ? `Here is how ${formatMonth(month)} is shaping up.`
              : "Let's set up your first month."}
          </p>
        </div>
        <div className="head-actions">
          {month && (
            <MonthSelect months={months} value={month} basePath="/dashboard" />
          )}
          {month && (
            <Link
              className="btn ghost"
              href={`/dashboard?month=${month}${showNewMonth ? "" : "&new=1"}`}
            >
              <PlusIcon className="btn-icon" />
              {showNewMonth ? "Close" : "New month"}
            </Link>
          )}
        </div>
      </header>

      {ok && <Flash>{ok}</Flash>}
      {error && <Flash tone="error">{error}</Flash>}

      {!monthData && (
        <>
          <section className="card onboarding">
            <div className="onboarding-copy">
              <p className="eyebrow">Getting started</p>
              <h2>Give every franc a job.</h2>
              <p>
                Enter your net salary once. The tracker splits it into 14
                categories using your 51 / 16 / 7 / 5 / 21 rule, then follows
                every expense against its line.
              </p>

              <div className="rule-chips">
                {BUCKETS.map((bucket) => (
                  <span className={`rule-chip bucket-${bucket.key}`} key={bucket.key}>
                    <span aria-hidden="true">{bucket.icon}</span>
                    <strong>{bucket.rate}%</strong>
                    {bucket.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="onboarding-form">
              <h3>Set up your first month</h3>
              <MonthForm
                mode="new"
                month={currentMonthKey()}
                currency={currency}
                submitLabel="Create my plan"
              />
            </div>
          </section>

          <section className="card muted-card">
            <h2>How it works</h2>
            <div className="how-grid">
              <div>
                <span className="how-number">1</span>
                <strong>Add your salary</strong>
                <p>One number per month. Allocations fill in automatically.</p>
              </div>
              <div>
                <span className="how-number">2</span>
                <strong>Log expenses</strong>
                <p>Pick a category, add the amount, and move on.</p>
              </div>
              <div>
                <span className="how-number">3</span>
                <strong>Watch the bars</strong>
                <p>Green is on track, amber is watch, red is over.</p>
              </div>
            </div>
          </section>
        </>
      )}

      {monthData && summary && (
        <>
          {showNewMonth && (
            <section className="card">
              <div className="card-head">
                <div>
                  <h2>Start another month</h2>
                  <p className="muted small">
                    Each month keeps its own salary and expense history.
                  </p>
                </div>
                <Link className="text-link inline-link" href={`/dashboard?month=${month}`}>
                  Cancel
                </Link>
              </div>
              <MonthForm
                mode="new"
                month={currentMonthKey()}
                currency={currency}
                submitLabel="Create month"
              />
            </section>
          )}

          <section className="hero-card">
            <div className="hero-copy">
              <div className="hero-top">
                <span className="hero-chip">{formatMonth(monthData.month)}</span>
                {summary.salary > 0 && (
                  <span className={`pace-chip ${paceOnTrack ? "good" : "warn"}`}>
                    <span aria-hidden="true" />
                    {paceLabel}
                  </span>
                )}
              </div>
              <h2>{formatMoney(summary.salary, currency)}</h2>
              <p>
                Monthly salary · {formatMoney(summary.totalSpent, currency)} spent
              </p>
              <div
                className={`hero-bar ${barTone(summary.progress)}`}
                role="progressbar"
                aria-label="Share of salary spent"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(100, Math.round(summary.progress))}
              >
                <span
                  style={{ width: `${Math.min(100, Math.max(0, summary.progress))}%` }}
                />
              </div>
              <span className="hero-meta">
                {pace?.state === "current"
                  ? `${Math.round(summary.progress)}% used · ${pace.daysLeft} days left`
                  : pace?.state === "past"
                    ? `${Math.round(summary.progress)}% used · month closed`
                    : "Future month · planning only"}
              </span>
            </div>

            <div className="hero-stats">
              <div>
                <span>Spent</span>
                <strong>{formatMoney(summary.totalSpent, currency)}</strong>
              </div>
              <div>
                <span>{summary.totalRemaining < 0 ? "Over budget" : "Left to spend"}</span>
                <strong className={summary.totalRemaining < 0 ? "negative" : ""}>
                  {formatMoney(Math.abs(summary.totalRemaining), currency)}
                </strong>
              </div>
              <div>
                <span>Savings plan</span>
                <strong>{formatMoney(summary.savingsPlan, currency)}</strong>
              </div>
            </div>
          </section>

          {summary.salary === 0 && (
            <div className="flash error">
              <span className="flash-symbol" aria-hidden="true">
                !
              </span>
              <span>
                This month has no salary yet. Add one under “Monthly plan” to
                activate the allocations.
              </span>
            </div>
          )}

          <section className="bucket-grid" aria-label="Budget buckets">
            {summary.buckets.map((bucket) => (
              <BucketCard key={bucket.key} bucket={bucket} currency={currency} />
            ))}
          </section>

          <div className="dash-grid">
            <section className="card">
              <div className="card-head">
                <div>
                  <h2>Categories</h2>
                  <p className="muted small">
                    {visibleCategoryCount} lines · {formatMonth(monthData.month)}
                  </p>
                </div>
                <span className="head-total">
                  {formatMoney(
                    activeBucket
                      ? summary.buckets.find((bucket) => bucket.key === activeBucket.key)
                          ?.spent ?? 0
                      : summary.totalSpent,
                    currency
                  )}
                  <span>spent</span>
                </span>
              </div>

              <nav className="filter-chips" aria-label="Filter categories by bucket">
                <Link
                  href={bucketHref(monthData.month)}
                  aria-current={!activeBucket ? "page" : undefined}
                  className={`filter-chip ${!activeBucket ? "is-active" : ""}`}
                >
                  All
                </Link>
                {BUCKETS.map((bucket) => (
                  <Link
                    key={bucket.key}
                    href={bucketHref(monthData.month, bucket.key)}
                    aria-current={activeBucket?.key === bucket.key ? "page" : undefined}
                    className={`filter-chip bucket-${bucket.key} ${
                      activeBucket?.key === bucket.key ? "is-active" : ""
                    }`}
                  >
                    <span aria-hidden="true">{bucket.icon}</span>
                    {bucket.name}
                  </Link>
                ))}
              </nav>

              <div className="category-groups">
                {visibleBuckets.map((bucket) => {
                  const bucketSummary = summary.buckets.find(
                    (item) => item.key === bucket.key
                  );
                  const categories = summary.categories.filter(
                    (category) => category.bucket === bucket.key
                  );

                  return (
                    <div className="category-group" key={bucket.key}>
                      <div className="category-group-head">
                        <h3>
                          <span className={`bucket-dot bucket-${bucket.key}`} />
                          {bucket.name}
                        </h3>
                        <span>
                          {formatMoney(bucketSummary?.spent ?? 0, currency)} of{" "}
                          {formatMoney(bucketSummary?.allocated ?? 0, currency)}
                        </span>
                      </div>

                      {categories.map((category) => (
                        <div className="cat-row" key={category.key}>
                          <span
                            className={`cat-emoji bucket-${category.bucket}`}
                            aria-hidden="true"
                          >
                            {category.emoji}
                          </span>

                          <div className="cat-main">
                            <div className="cat-title">
                              <strong>{category.name}</strong>
                              <span>
                                {rateLabel(category.rate)} · {category.suggested}
                              </span>
                            </div>
                            <div
                              className={`bar sm ${category.status}`}
                              role="progressbar"
                              aria-label={`${category.name} budget used`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={Math.min(100, Math.round(category.progress))}
                            >
                              <span
                                style={{
                                  width: `${Math.min(100, Math.max(0, category.progress))}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="cat-money">
                            <strong>{formatMoney(category.spent, currency)}</strong>
                            <span>of {formatMoney(category.allocated, currency)}</span>
                          </div>

                          <div className="cat-side">
                            {category.spent > 0 && (
                              <StatusPill status={category.status} />
                            )}
                            <span className={category.remaining < 0 ? "negative" : ""}>
                              {category.remaining < 0 ? "Over " : "Left "}
                              {formatMoney(Math.abs(category.remaining), currency)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </section>

            <aside className="dash-aside">
              <section className="card">
                <div className="card-head">
                  <div>
                    <h2>Quick expense</h2>
                    <p className="muted small">Add today&apos;s spending.</p>
                  </div>
                </div>
                <TransactionForm
                  month={monthData.month}
                  currency={currency}
                  defaultDate={todayISO()}
                  compact
                  after="dashboard"
                />
                <Link
                  className="text-link"
                  href={`/transactions?month=${monthData.month}`}
                >
                  More options
                  <ArrowRightIcon className="text-link-icon" />
                </Link>
              </section>

              {recentTransactions.length > 0 && (
                <section className="card recent-card">
                  <div className="card-head">
                    <div>
                      <h2>Recent</h2>
                      <p className="muted small">Latest expenses.</p>
                    </div>
                    <Link
                      className="text-link inline-link"
                      href={`/transactions?month=${monthData.month}`}
                    >
                      View all
                    </Link>
                  </div>

                  <ul className="mini-tx-list">
                    {recentTransactions.map((transaction) => {
                      const category = CATEGORY_BY_KEY.get(transaction.subcategory);

                      return (
                        <li key={transaction.id}>
                          <span
                            className={`mini-tx-icon ${
                              category ? `bucket-${category.bucket}` : ""
                            }`}
                            aria-hidden="true"
                          >
                            {category?.emoji ?? "🧾"}
                          </span>
                          <div>
                            <strong>{transaction.name}</strong>
                            <span>
                              {formatShortDate(transaction.date)} ·{" "}
                              {category?.name ?? transaction.subcategory}
                            </span>
                          </div>
                          <span className="mini-tx-amount">
                            -{formatMoney(transaction.amount, currency)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              <section className="card">
                <div className="card-head">
                  <div>
                    <h2>Monthly plan</h2>
                    <p className="muted small">Salary and notes.</p>
                  </div>
                </div>

                <div className="plan-line">
                  <span>Salary</span>
                  <strong>{formatMoney(summary.salary, currency)}</strong>
                </div>

                <details className="disclosure">
                  <summary>Edit salary &amp; notes</summary>
                  <MonthForm
                    mode="edit"
                    month={monthData.month}
                    salary={monthData.salary}
                    notes={monthData.notes}
                    currency={currency}
                    submitLabel="Save plan"
                  />
                </details>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

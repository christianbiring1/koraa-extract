import Link from "next/link";
import type { ReactNode } from "react";
import { AddExpenseButton } from "@/components/add-expense-dialog";
import { Flash } from "@/components/flash";
import { MonthForm } from "@/components/month-form";
import { MonthSelect } from "@/components/month-select";
import { SavingsBorrowForm } from "@/components/savings-borrow-form";
import { StatusPill } from "@/components/status-pill";
import {
  ActivityIcon,
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
  CoinsIcon,
  PlusIcon,
  ReceiptIcon,
  SavingsIcon,
  TargetIcon,
  WalletIcon,
} from "@/components/icons";
import { requireUser } from "@/lib/auth";
import {
  BORROWED_CATEGORY,
  BUCKETS,
  buildMonthSummary,
  CATEGORY_BY_KEY,
  rateLabel,
} from "@/lib/budget";
import {
  listMonths,
  listSavingsBorrowings,
  listTransactions,
} from "@/lib/data";
import { errorMessage, okMessage } from "@/lib/flash";
import { categoryLabel, interpolate } from "@/lib/i18n";
import {
  buildSavingsNotifications,
  deriveSavingsReminders,
} from "@/lib/notifications";
import { getI18n, getRememberedMonth } from "@/lib/preferences";
import {
  currentMonthKey,
  formatMoney,
  formatMonth,
  formatShortDate,
  monthPace,
  resolveSelectedMonth,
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

function KpiCard({
  label,
  value,
  caption,
  icon,
  tone = "slate",
  negative = false,
}: {
  label: string;
  value: string;
  caption: string;
  icon: ReactNode;
  tone?: "slate" | "green" | "danger";
  negative?: boolean;
}) {
  return (
    <article className={`kpi-card tone-${tone} ${negative ? "is-negative" : ""}`}>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className="kpi-icon" aria-hidden="true">
          {icon}
        </span>
      </div>
      <strong className="kpi-value">{value}</strong>
      <span className="kpi-caption">{caption}</span>
    </article>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardParams>;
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
  const month = selected?.month ?? null;
  const monthData = selected;
  const [transactions, savingsBorrowings] = monthData
    ? await Promise.all([
        listTransactions(user.id, monthData.id),
        listSavingsBorrowings(user.id),
      ])
    : [[], []];
  const repaidForMonth = monthData
    ? savingsBorrowings
        .filter((borrowing) => borrowing.month_id === monthData.id)
        .reduce((sum, borrowing) => sum + borrowing.repaid, 0)
    : 0;
  const summary = monthData
    ? buildMonthSummary(monthData.salary, transactions, {
        repaid: repaidForMonth,
      })
    : null;
  const currency = user.currency;
  const reminders = monthData
    ? deriveSavingsReminders(months, savingsBorrowings)
    : [];
  const reminderNotifications = buildSavingsNotifications(
    reminders,
    m,
    locale,
    currency
  );
  const showNewMonth = Boolean(monthData) && params.new === "1";
  const ok = okMessage(params.ok, m);
  const error = errorMessage(params.error, m);
  const firstName = user.name.split(" ")[0];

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
      ? m.dashboard.monthClosed
      : pace?.state === "future"
        ? m.dashboard.upcoming
        : paceOnTrack
          ? m.dashboard.onPace
          : m.dashboard.watchPace;
  const recentTransactions = transactions.slice(0, 3);
  const monthLabel = month ? formatMonth(month, "long", locale) : "";

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{m.dashboard.eyebrow}</p>
          <h1>
            {m.dashboard.greeting}, {firstName}
          </h1>
          <p className="page-sub">
            {month
              ? interpolate(m.dashboard.subtitle, { month: monthLabel })
              : m.dashboard.subtitleEmpty}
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
              {showNewMonth ? m.common.close : m.dashboard.newMonth}
            </Link>
          )}
        </div>
      </header>

      {ok && <Flash>{ok}</Flash>}
      {error && <Flash tone="error">{error}</Flash>}

      {reminderNotifications.map((notification) => (
        <div className="flash error" key={notification.id} role="alert">
          <span className="flash-symbol" aria-hidden="true">
            !
          </span>
          <span>
            <strong>{notification.title}</strong> — {notification.body}{" "}
            <Link className="text-link inline-link" href={notification.href}>
              {m.savings.repayLink}
            </Link>
          </span>
        </div>
      ))}

      {!monthData && (
        <>
          <section className="card onboarding">
            <div className="onboarding-copy">
              <p className="eyebrow">{m.dashboard.onboardingEyebrow}</p>
              <h2>{m.dashboard.onboardingTitle}</h2>
              <p>{m.dashboard.onboardingBody}</p>

              <div className="rule-chips">
                {BUCKETS.map((bucket) => (
                  <span className="rule-chip" key={bucket.key}>
                    <span aria-hidden="true">{bucket.icon}</span>
                    <strong>{bucket.rate}%</strong>
                    {m.buckets[bucket.key]}
                  </span>
                ))}
              </div>
            </div>

            <div className="onboarding-form">
              <h3>{m.dashboard.firstMonth}</h3>
              <MonthForm
                mode="new"
                month={currentMonthKey()}
                currency={currency}
                submitLabel={m.dashboard.createPlan}
              />
            </div>
          </section>

          <section className="card muted-card">
            <h2>{m.dashboard.howTitle}</h2>
            <div className="how-grid">
              {m.dashboard.how.map((step, index) => (
                <div key={step.title}>
                  <span className="how-number">{index + 1}</span>
                  <strong>{step.title}</strong>
                  <p>{step.body}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {monthData && summary && pace && (
        <>
          {showNewMonth && (
            <section className="card">
              <div className="card-head">
                <div>
                  <h2>{m.dashboard.newMonthTitle}</h2>
                  <p className="muted small">{m.dashboard.newMonthBody}</p>
                </div>
                <Link
                  className="text-link inline-link"
                  href={`/dashboard?month=${month}`}
                >
                  {m.common.cancel}
                </Link>
              </div>
              <MonthForm
                mode="new"
                month={currentMonthKey()}
                currency={currency}
                submitLabel={m.dashboard.createMonth}
              />
            </section>
          )}

          <section className="card info-card">
            <div className="info-card-head">
              <h2>{m.dashboard.infoTitle}</h2>
              <span
                className={`status-pill ${paceOnTrack ? "on-track" : "watch"}`}
              >
                {paceOnTrack ? m.dashboard.healthy : m.dashboard.attention}
              </span>
            </div>

            <div className="info-grid">
              <div className="info-item">
                <span className="info-icon" aria-hidden="true">
                  <CalendarIcon />
                </span>
                <div>
                  <span className="info-label">{m.dashboard.month}</span>
                  <strong>{formatMonth(monthData.month, "long", locale)}</strong>
                  <small>{m.dashboard.budgetPeriod}</small>
                </div>
              </div>

              <div className="info-item">
                <span className="info-icon" aria-hidden="true">
                  <ClockIcon />
                </span>
                <div>
                  <span className="info-label">{m.dashboard.daysLeft}</span>
                  <strong>
                    {pace.state === "current"
                      ? interpolate(m.dashboard.daysValue, {
                          days: pace.daysLeft,
                        })
                      : pace.state === "past"
                        ? m.dashboard.closed
                        : m.dashboard.upcoming}
                  </strong>
                  <small>
                    {pace.state === "past"
                      ? m.dashboard.monthCompleted
                      : interpolate(m.dashboard.dayMonth, {
                          days: pace.daysInMonth,
                        })}
                  </small>
                </div>
              </div>

              <div className="info-item">
                <span className="info-icon" aria-hidden="true">
                  <ActivityIcon />
                </span>
                <div>
                  <span className="info-label">{m.dashboard.pace}</span>
                  <strong className={!paceOnTrack ? "warn-text" : ""}>
                    {paceLabel}
                  </strong>
                  <small>
                    {interpolate(m.dashboard.percentSpent, {
                      percent: Math.round(summary.progress),
                    })}
                  </small>
                </div>
              </div>
            </div>
          </section>

          <section className="kpi-grid" aria-label={m.dashboard.kpiAria}>
            <KpiCard
              label={m.dashboard.kpiSalary}
              value={formatMoney(summary.salary, currency, locale)}
              caption={m.dashboard.kpiSalaryCaption}
              icon={<WalletIcon />}
              tone="green"
            />
            <KpiCard
              label={m.dashboard.kpiSpent}
              value={formatMoney(summary.totalSpent, currency, locale)}
              caption={interpolate(m.dashboard.kpiSpentCaption, {
                percent: Math.round(summary.progress),
              })}
              icon={<ReceiptIcon />}
            />
            <KpiCard
              label={m.dashboard.kpiBorrowed}
              value={formatMoney(summary.savingsOutstanding, currency, locale)}
              caption={
                summary.savingsOutstanding > 0
                  ? interpolate(m.dashboard.kpiBorrowedLeft, {
                      amount: formatMoney(
                        summary.savingsBorrowedRemaining,
                        currency,
                        locale
                      ),
                    })
                  : m.dashboard.kpiBorrowedNone
              }
              icon={<SavingsIcon />}
            />
            <KpiCard
              label={
                summary.totalRemaining < 0
                  ? m.dashboard.kpiOver
                  : m.dashboard.kpiLeft
              }
              value={formatMoney(
                Math.abs(summary.totalRemaining),
                currency,
                locale
              )}
              caption={
                summary.totalRemaining < 0
                  ? m.dashboard.kpiOverCaption
                  : m.dashboard.kpiLeftCaption
              }
              icon={<CoinsIcon />}
              tone={summary.totalRemaining < 0 ? "danger" : "slate"}
              negative={summary.totalRemaining < 0}
            />
            <KpiCard
              label={m.dashboard.kpiSavings}
              value={formatMoney(summary.savingsPlan, currency, locale)}
              caption={
                summary.savingsOutstanding > 0
                  ? interpolate(m.dashboard.kpiSavingsCaptionBorrowed, {
                      amount: formatMoney(
                        summary.savingsOutstanding,
                        currency,
                        locale
                      ),
                    })
                  : m.dashboard.kpiSavingsCaption
              }
              icon={<TargetIcon />}
              tone="green"
            />
          </section>

          {summary.budgetExceeded &&
            summary.savingsAvailable > 0 &&
            summary.savingsBorrowedRemaining <= 0 && (
              <section className="card borrow-bar">
                <div className="borrow-bar-copy">
                  <strong>{m.savings.borrowTitle}</strong>
                  <span>
                    {interpolate(m.savings.borrowUpTo, {
                      amount: formatMoney(
                        summary.savingsAvailable,
                        currency,
                        locale
                      ),
                    })}
                  </span>
                </div>
                <SavingsBorrowForm
                  month={monthData.month}
                  currency={currency}
                  max={summary.savingsAvailable}
                  after="dashboard"
                  minimal
                />
              </section>
            )}

          {summary.salary === 0 && (
            <div className="flash error">
              <span className="flash-symbol" aria-hidden="true">
                !
              </span>
              <span>{m.dashboard.salaryMissing}</span>
            </div>
          )}

          <div className="dash-grid">
            <div className="dash-left">
              <section className="card allocation-card">
                <div className="card-head">
                  <div>
                    <h2>{m.dashboard.allocationTitle}</h2>
                    <p className="muted small">
                      {m.dashboard.allocationSubtitle}
                    </p>
                  </div>
                  <span className="head-total">
                    {formatMoney(summary.salary, currency, locale)}
                    <span>{m.dashboard.salaryLabel}</span>
                  </span>
                </div>

                <div className="allocation-list">
                  {summary.buckets.map((bucket) => (
                    <div className="allocation-row" key={bucket.key}>
                      <span className="allocation-icon" aria-hidden="true">
                        {bucket.icon}
                      </span>

                      <div className="allocation-main">
                        <div className="allocation-line">
                          <strong>{m.buckets[bucket.key]}</strong>
                          <span>
                            {formatMoney(bucket.spent, currency, locale)}{" "}
                            {m.common.of}{" "}
                            {formatMoney(bucket.allocated, currency, locale)}
                          </span>
                        </div>
                        <div
                          className={`bar sm ${barTone(bucket.progress)}`}
                          role="progressbar"
                          aria-label={`${m.buckets[bucket.key]} — ${m.dashboard.kpiSpent}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.min(
                            100,
                            Math.round(bucket.progress)
                          )}
                        >
                          <span
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, bucket.progress)
                              )}%`,
                            }}
                          />
                        </div>
                      </div>

                      <span
                        className={`allocation-left ${
                          bucket.remaining < 0 ? "negative" : ""
                        }`}
                      >
                        {bucket.remaining < 0 ? m.common.over : m.common.left}{" "}
                        {formatMoney(
                          Math.abs(bucket.remaining),
                          currency,
                          locale
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card">
                <div className="card-head">
                  <div>
                    <h2>{m.dashboard.categoriesTitle}</h2>
                    <p className="muted small">
                      {interpolate(m.dashboard.categoryLines, {
                        count: visibleCategoryCount,
                        month: formatMonth(monthData.month, "long", locale),
                      })}
                    </p>
                  </div>
                  <span className="head-total">
                    {formatMoney(
                      activeBucket
                        ? summary.buckets.find(
                            (bucket) => bucket.key === activeBucket.key
                          )?.spent ?? 0
                        : summary.totalSpent,
                      currency,
                      locale
                    )}
                    <span>{m.dashboard.spentLabel}</span>
                  </span>
                </div>

                <nav
                  className="filter-chips"
                  aria-label={m.dashboard.categoriesTitle}
                >
                  <Link
                    href={bucketHref(monthData.month)}
                    aria-current={!activeBucket ? "page" : undefined}
                    className={`filter-chip ${!activeBucket ? "is-active" : ""}`}
                  >
                    {m.dashboard.filterAll}
                  </Link>
                  {BUCKETS.map((bucket) => (
                    <Link
                      key={bucket.key}
                      href={bucketHref(monthData.month, bucket.key)}
                      aria-current={
                        activeBucket?.key === bucket.key ? "page" : undefined
                      }
                      className={`filter-chip ${
                        activeBucket?.key === bucket.key ? "is-active" : ""
                      }`}
                    >
                      <span aria-hidden="true">{bucket.icon}</span>
                      {m.buckets[bucket.key]}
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
                          <h3>{m.buckets[bucket.key]}</h3>
                          <span>
                            {formatMoney(
                              bucketSummary?.spent ?? 0,
                              currency,
                              locale
                            )}{" "}
                            {m.common.of}{" "}
                            {formatMoney(
                              bucketSummary?.allocated ?? 0,
                              currency,
                              locale
                            )}
                          </span>
                        </div>

                        {categories.map((category) => {
                          const hasBorrowed =
                            category.borrowed > 0 && category.overBy > 0;
                          const allocatedWidth =
                            hasBorrowed && category.spent > 0
                              ? Math.min(
                                  100,
                                  (Math.min(
                                    category.allocated,
                                    category.spent
                                  ) /
                                    category.spent) *
                                    100
                                )
                              : 0;
                          const borrowedWidth =
                            hasBorrowed && category.spent > 0
                              ? (category.borrowed / category.spent) * 100
                              : 0;
                          const uncoveredWidth =
                            hasBorrowed && category.spent > 0
                              ? Math.max(
                                  0,
                                  100 - allocatedWidth - borrowedWidth
                                )
                              : 0;
                          const borrowedLabel = interpolate(
                            m.savings.catBorrowed,
                            {
                              amount: formatMoney(
                                category.borrowed,
                                currency,
                                locale
                              ),
                            }
                          );

                          return (
                            <div className="cat-row" key={category.key}>
                              <span className="cat-emoji" aria-hidden="true">
                                {category.emoji}
                              </span>

                              <div className="cat-main">
                                <div className="cat-title">
                                  <strong>
                                    {categoryLabel(
                                      m,
                                      category.key,
                                      category.name
                                    )}
                                  </strong>
                                  <span>
                                    {rateLabel(category.rate)} ·{" "}
                                    {category.suggested}
                                  </span>
                                </div>
                                {hasBorrowed ? (
                                  <div
                                    className="bar sm stacked"
                                    role="progressbar"
                                    aria-label={`${categoryLabel(m, category.key, category.name)} — ${m.dashboard.kpiSpent}, ${borrowedLabel}`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={100}
                                  >
                                    <span
                                      className="seg-allocated"
                                      style={{
                                        width: `${Math.max(
                                          0,
                                          allocatedWidth
                                        )}%`,
                                      }}
                                    />
                                    <span
                                      className="seg-borrowed"
                                      style={{
                                        width: `${Math.max(
                                          0,
                                          borrowedWidth
                                        )}%`,
                                      }}
                                    />
                                    {uncoveredWidth > 0 && (
                                      <span
                                        className="seg-over"
                                        style={{ width: `${uncoveredWidth}%` }}
                                      />
                                    )}
                                  </div>
                                ) : (
                                  <div
                                    className={`bar sm ${category.status}`}
                                    role="progressbar"
                                    aria-label={`${categoryLabel(m, category.key, category.name)} — ${m.dashboard.kpiSpent}`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={Math.min(
                                      100,
                                      Math.round(category.progress)
                                    )}
                                  >
                                    <span
                                      style={{
                                        width: `${Math.min(
                                          100,
                                          Math.max(0, category.progress)
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="cat-money">
                                <strong>
                                  {formatMoney(
                                    category.spent,
                                    currency,
                                    locale
                                  )}
                                </strong>
                                <span>
                                  {m.common.of}{" "}
                                  {formatMoney(
                                    category.allocated,
                                    currency,
                                    locale
                                  )}
                                </span>
                                {hasBorrowed && (
                                  <span className="cat-borrowed">
                                    {borrowedLabel}
                                  </span>
                                )}
                              </div>

                              <div className="cat-side">
                                {category.spent > 0 && (
                                  <StatusPill status={category.status} />
                                )}
                                <span
                                  className={
                                    category.remaining < 0 ? "negative" : ""
                                  }
                                >
                                  {category.remaining < 0
                                    ? m.common.over
                                    : m.common.left}{" "}
                                  {formatMoney(
                                    Math.abs(category.remaining),
                                    currency,
                                    locale
                                  )}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            <aside className="dash-aside">
              <section className="card quick-card">
                <div className="card-head">
                  <div>
                    <h2>{m.dashboard.quickTitle}</h2>
                    <p className="muted small">{m.dashboard.quickSubtitle}</p>
                  </div>
                </div>

                <div className="quick-actions">
                  <AddExpenseButton
                    month={monthData.month}
                    currency={currency}
                    defaultDate={todayISO()}
                    after="dashboard"
                    className="quick-action"
                  >
                    <span className="quick-action-icon">
                      <PlusIcon />
                    </span>
                    <span className="quick-action-text">
                      <strong>{m.dashboard.addExpense}</strong>
                      <span>{m.dashboard.addExpenseBody}</span>
                    </span>
                    <ArrowRightIcon className="quick-action-chevron" />
                  </AddExpenseButton>

                  <Link
                    className="quick-action"
                    href={`/transactions?month=${monthData.month}`}
                  >
                    <span className="quick-action-icon">
                      <ReceiptIcon />
                    </span>
                    <span className="quick-action-text">
                      <strong>{m.dashboard.openLedger}</strong>
                      <span>{m.dashboard.openLedgerBody}</span>
                    </span>
                    <ArrowRightIcon className="quick-action-chevron" />
                  </Link>
                </div>
              </section>

              {recentTransactions.length > 0 && (
                <section className="card recent-card">
                  <div className="card-head">
                    <div>
                      <h2>{m.dashboard.recentTitle}</h2>
                      <p className="muted small">
                        {m.dashboard.recentSubtitle}
                      </p>
                    </div>
                    <Link
                      className="text-link inline-link"
                      href={`/transactions?month=${monthData.month}`}
                    >
                      {m.common.viewAll}
                    </Link>
                  </div>

                  <ul className="mini-tx-list">
                    {recentTransactions.map((transaction) => {
                      const borrowed =
                        transaction.subcategory === BORROWED_CATEGORY;
                      const category = borrowed
                        ? null
                        : CATEGORY_BY_KEY.get(transaction.subcategory);
                      const categoryText = borrowed
                        ? categoryLabel(
                            m,
                            BORROWED_CATEGORY,
                            m.categories.borrowed
                          )
                        : category
                          ? categoryLabel(m, category.key, category.name)
                          : transaction.subcategory;

                      return (
                        <li key={transaction.id}>
                          <span className="mini-tx-icon" aria-hidden="true">
                            {borrowed ? "🪙" : category?.emoji ?? "🧾"}
                          </span>
                          <div>
                            <strong>
                              {borrowed ? m.categories.borrowed : transaction.name}
                            </strong>
                            <span>
                              {formatShortDate(transaction.date, locale)} ·{" "}
                              {categoryText}
                            </span>
                          </div>
                          <span className="mini-tx-amount">
                            -{formatMoney(transaction.amount, currency, locale)}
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
                    <h2>{m.dashboard.planTitle}</h2>
                    <p className="muted small">{m.dashboard.planSubtitle}</p>
                  </div>
                </div>

                <div className="plan-line">
                  <span>{m.dashboard.salary}</span>
                  <strong>
                    {formatMoney(summary.salary, currency, locale)}
                  </strong>
                </div>

                <details className="disclosure">
                  <summary>{m.dashboard.editPlan}</summary>
                  <MonthForm
                    mode="edit"
                    month={monthData.month}
                    salary={monthData.salary}
                    notes={monthData.notes}
                    currency={currency}
                    submitLabel={m.dashboard.savePlan}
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

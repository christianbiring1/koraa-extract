import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TransactionForm } from "@/components/transaction-form";
import { requireUser } from "@/lib/auth";
import { BORROWED_CATEGORY } from "@/lib/budget";
import { getMonthById, getTransaction } from "@/lib/data";
import { formatMonth } from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { getI18n } from "@/lib/preferences";

export default async function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ locale, m }, user, { id }] = await Promise.all([
    getI18n(),
    requireUser(),
    params,
  ]);
  const transaction = await getTransaction(user.id, id);

  if (!transaction) notFound();

  if (transaction.subcategory === BORROWED_CATEGORY) redirect("/savings");

  const month = await getMonthById(user.id, transaction.month_id);
  if (!month) notFound();

  return (
    <div className="page page-narrow">
      <header className="page-head">
        <div>
          <p className="eyebrow">{m.expense.editEyebrow}</p>
          <h1>{m.expense.editTitle}</h1>
          <p className="page-sub">
            {interpolate(m.expense.editSubtitle, {
              month: formatMonth(month.month, "long", locale),
            })}
          </p>
        </div>
        <div className="head-actions">
          <Link className="btn ghost" href={`/transactions?month=${month.month}`}>
            {m.common.cancel}
          </Link>
        </div>
      </header>

      <section className="card">
        <TransactionForm
          month={month.month}
          currency={user.currency}
          defaultDate={transaction.date}
          transaction={transaction}
        />
      </section>
    </div>
  );
}

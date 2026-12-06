import Link from "next/link";
import { notFound } from "next/navigation";
import { TransactionForm } from "@/components/transaction-form";
import { requireUser } from "@/lib/auth";
import { getMonthById, getTransaction } from "@/lib/data";
import { formatMonth } from "@/lib/format";

export default async function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const transaction = await getTransaction(user.id, id);

  if (!transaction) notFound();

  const month = await getMonthById(user.id, transaction.month_id);
  if (!month) notFound();

  return (
    <div className="page page-narrow">
      <header className="page-head">
        <div>
          <p className="eyebrow">Edit expense</p>
          <h1>Adjust the details</h1>
          <p className="page-sub">
            Counted against {formatMonth(month.month)}.
          </p>
        </div>
        <div className="head-actions">
          <Link className="btn ghost" href={`/transactions?month=${month.month}`}>
            Cancel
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

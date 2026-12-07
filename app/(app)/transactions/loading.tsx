import { getI18n } from "@/lib/preferences";

export default async function TransactionsLoading() {
  const { m } = await getI18n();

  return (
    <div className="page skeleton-page" aria-busy="true" aria-label={m.common.loadingTransactions}>
      <div className="page-head">
        <div>
          <div className="skeleton skeleton-eyebrow" />
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-subtitle" />
        </div>
        <div className="skeleton skeleton-action" />
      </div>

      <div className="skeleton-stats">
        {Array.from({ length: 4 }).map((_, index) => (
          <div className="skeleton skeleton-stat" key={index} />
        ))}
      </div>

      <div className="card skeleton-table-card">
        <div className="skeleton skeleton-table-title" />
        <div className="skeleton skeleton-filter" />
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="skeleton skeleton-table-row" key={index} />
        ))}
      </div>
    </div>
  );
}

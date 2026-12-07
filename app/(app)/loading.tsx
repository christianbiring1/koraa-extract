import { getI18n } from "@/lib/preferences";

export default async function AppLoading() {
  const { m } = await getI18n();

  return (
    <div className="page skeleton-page" aria-busy="true" aria-label={m.common.loading}>
      <div className="page-head">
        <div>
          <div className="skeleton skeleton-eyebrow" />
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-subtitle" />
        </div>
        <div className="skeleton skeleton-action" />
      </div>

      <div className="skeleton skeleton-info" />

      <div className="skeleton-kpi-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <div className="skeleton skeleton-kpi" key={index} />
        ))}
      </div>

      <div className="skeleton skeleton-panel" />
    </div>
  );
}

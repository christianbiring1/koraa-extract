import type { CategoryStatus } from "@/lib/budget";

const labels: Record<CategoryStatus, string> = {
  "on-track": "On track",
  watch: "Watch",
  over: "Over",
};

export function StatusPill({ status }: { status: CategoryStatus }) {
  return <span className={`status-pill ${status}`}>{labels[status]}</span>;
}

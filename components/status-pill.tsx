"use client";

import { useI18n } from "./i18n-provider";
import type { CategoryStatus } from "@/lib/budget";

export function StatusPill({ status }: { status: CategoryStatus }) {
  const { m } = useI18n();
  return <span className={`status-pill ${status}`}>{m.status[status]}</span>;
}

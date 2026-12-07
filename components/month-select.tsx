"use client";

import { useRouter } from "next/navigation";
import { formatMonth } from "@/lib/format";
import { useI18n } from "./i18n-provider";

type MonthOption = { month: string };

export function MonthSelect({
  months,
  value,
  basePath,
}: {
  months: MonthOption[];
  value: string;
  basePath: string;
}) {
  const router = useRouter();
  const { locale, m } = useI18n();
  const index = months.findIndex((option) => option.month === value);
  const olderMonth = index >= 0 ? months[index + 1]?.month : undefined;
  const newerMonth = index > 0 ? months[index - 1]?.month : undefined;

  function goTo(month: string | undefined) {
    if (!month) return;
    router.push(`${basePath}?month=${encodeURIComponent(month)}`);
  }

  return (
    <div className="month-nav" role="group" aria-label={m.utility.chooseMonth}>
      <button
        type="button"
        className="month-arrow"
        onClick={() => goTo(olderMonth)}
        disabled={!olderMonth}
        aria-label={m.utility.previousMonth}
      >
        ‹
      </button>

      <select
        className="month-select"
        aria-label={m.utility.selectedMonth}
        value={value}
        onChange={(event) => goTo(event.target.value)}
      >
        {months.map((option) => (
          <option key={option.month} value={option.month}>
            {formatMonth(option.month, "long", locale)}
          </option>
        ))}
      </select>

      <button
        type="button"
        className="month-arrow"
        onClick={() => goTo(newerMonth)}
        disabled={!newerMonth}
        aria-label={m.utility.nextMonth}
      >
        ›
      </button>
    </div>
  );
}

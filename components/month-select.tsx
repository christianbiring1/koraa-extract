"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatMonth, MONTH_COOKIE } from "@/lib/format";
import { useI18n } from "./i18n-provider";
import { SelectDropdown } from "./select-dropdown";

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

  function remember(month: string | undefined) {
    if (!month) return;
    document.cookie = `${MONTH_COOKIE}=${month}; path=/; max-age=31536000; samesite=lax`;
  }

  useEffect(() => {
    remember(value);
  }, [value]);

  function goTo(month: string | undefined) {
    if (!month) return;
    remember(month);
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

      <SelectDropdown
        className="month-select-dropdown"
        ariaLabel={m.utility.selectedMonth}
        value={value}
        onValueChange={goTo}
        options={months.map((option) => ({
          value: option.month,
          label: formatMonth(option.month, "long", locale),
        }))}
      />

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

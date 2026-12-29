"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "./i18n-provider";
import { SelectDropdown } from "./select-dropdown";

export function PageSizeSelect({
  value,
  options,
  query,
}: {
  value: number;
  options: number[];
  query: Record<string, string>;
}) {
  const router = useRouter();
  const { m } = useI18n();

  function onChange(next: string) {
    const params = new URLSearchParams(query);
    params.set("per", next);
    params.delete("page");
    router.push(`/transactions?${params.toString()}`);
  }

  return (
    <div className="page-size-select">
      <span>{m.transactions.rowsPerPage}</span>
      <SelectDropdown
        className="page-size-dropdown"
        ariaLabel={m.transactions.rowsPerPage}
        value={String(value)}
        onValueChange={onChange}
        placement="up"
        options={options.map((option) => ({
          value: String(option),
          label: String(option),
        }))}
      />
    </div>
  );
}

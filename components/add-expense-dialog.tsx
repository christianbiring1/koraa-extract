"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Currency } from "@/lib/format";
import { formatMonth } from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { useI18n } from "./i18n-provider";
import { CloseIcon, PlusIcon } from "./icons";
import { TransactionForm } from "./transaction-form";

export function AddExpenseButton({
  month,
  currency,
  defaultDate,
  after = "transactions",
  className = "btn primary",
  autoOpen = false,
  children,
}: {
  month: string;
  currency: Currency;
  defaultDate: string;
  after?: "dashboard" | "transactions";
  className?: string;
  autoOpen?: boolean;
  children?: ReactNode;
}) {
  const { locale, m } = useI18n();
  const [open, setOpen] = useState(autoOpen);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (autoOpen) setOpen(true);
  }, [autoOpen]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    window.addEventListener("keydown", onKeyDown);
    const focusTimer = window.setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>(
        ".expense-dialog input[name=name]"
      );
      input?.focus();
    }, 40);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  function close() {
    setOpen(false);

    if (autoOpen) {
      const url = new URL(window.location.href);
      url.searchParams.delete("add");
      window.history.replaceState({}, "", url);
    }

    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={className}
        onClick={() => setOpen(true)}
      >
        {children ?? (
          <>
            <PlusIcon className="btn-icon" />
            {m.nav.addExpense}
          </>
        )}
      </button>

      {open && (
        <div
          className="expense-layer"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <section
            className="expense-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="expense-dialog-title"
          >
            <header className="expense-dialog-head">
              <div>
                <p className="eyebrow">{m.expense.newExpense}</p>
                <h2 id="expense-dialog-title">{m.expense.addTitle}</h2>
                <p className="muted small">
                  {interpolate(m.expense.countedAgainst, {
                    month: formatMonth(month, "long", locale),
                  })}
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={close}
                aria-label={m.expense.closeDialog}
              >
                <CloseIcon />
              </button>
            </header>

            <div className="expense-dialog-body">
              <TransactionForm
                month={month}
                currency={currency}
                defaultDate={defaultDate}
                after={after}
              />
            </div>
          </section>
        </div>
      )}
    </>
  );
}

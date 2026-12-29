"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Currency } from "@/lib/format";
import { useI18n } from "./i18n-provider";
import { CloseIcon, PencilIcon, PlusIcon } from "./icons";
import { SavingsBorrowEditForm } from "./savings-borrow-edit-form";
import { SavingsBorrowForm } from "./savings-borrow-form";

type CreateDialogProps = {
  mode: "create";
  month: string;
  currency: Currency;
  max: number;
  defaultDate?: string;
  disabled?: boolean;
  disabledReason?: string;
  className?: string;
  children?: ReactNode;
};

type EditDialogProps = {
  mode: "edit";
  month: string;
  currency: Currency;
  id: string;
  amount: number;
  date: string;
  notes: string | null;
  className?: string;
  children?: ReactNode;
};

export function BorrowDialog(props: CreateDialogProps | EditDialogProps) {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const creating = props.mode === "create";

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
        ".borrow-dialog input[name=amount]"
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
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }

  const triggerClassName =
    props.className ??
    (creating ? "btn primary" : "icon-button");

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        disabled={creating ? props.disabled : false}
        title={
          creating
            ? props.disabled
              ? props.disabledReason
              : m.savings.borrowTitle
            : m.savings.editBorrow
        }
        aria-label={creating ? undefined : m.savings.editBorrow}
        onClick={() => setOpen(true)}
      >
        {props.children ??
          (creating ? (
            <>
              <PlusIcon className="btn-icon" />
              {m.savings.borrowShort}
            </>
          ) : (
            <PencilIcon />
          ))}
      </button>

      {open && (
        <div
          className="expense-layer"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <section
            className="expense-dialog borrow-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <header className="expense-dialog-head">
              <div>
                <p className="eyebrow">
                  {creating
                    ? m.savings.eyebrow
                    : m.savings.borrowedTitle}
                </p>
                <h2 id={titleId}>
                  {creating
                    ? m.savings.borrowTitle
                    : m.savings.editBorrowTitle}
                </h2>
                {creating && (
                  <p className="muted small">{m.savings.borrowSubtitle}</p>
                )}
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={close}
                aria-label={m.common.close}
              >
                <CloseIcon />
              </button>
            </header>

            <div className="expense-dialog-body">
              {creating ? (
                <SavingsBorrowForm
                  month={props.month}
                  currency={props.currency}
                  max={props.max}
                  defaultDate={props.defaultDate}
                />
              ) : (
                <SavingsBorrowEditForm
                  id={props.id}
                  month={props.month}
                  currency={props.currency}
                  amount={props.amount}
                  date={props.date}
                  notes={props.notes}
                />
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

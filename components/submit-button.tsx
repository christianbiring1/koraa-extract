"use client";

import { useFormStatus } from "react-dom";
import { useI18n } from "./i18n-provider";

export function SubmitButton({
  children,
  pendingText,
  className = "btn primary",
  title,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  title?: string;
}) {
  const { pending } = useFormStatus();
  const { m } = useI18n();

  return (
    <button className={className} type="submit" disabled={pending} title={title}>
      {pending && <span className="spinner" aria-hidden="true" />}
      {pending ? (pendingText ?? m.common.saving) : children}
    </button>
  );
}

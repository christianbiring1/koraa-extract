import type { ReactNode } from "react";

export function Flash({
  children,
  tone = "success",
}: {
  children: ReactNode;
  tone?: "success" | "error";
}) {
  return (
    <div className={`flash ${tone}`} role={tone === "error" ? "alert" : "status"}>
      <span className="flash-symbol" aria-hidden="true">
        {tone === "error" ? "!" : "✓"}
      </span>
      <span>{children}</span>
    </div>
  );
}

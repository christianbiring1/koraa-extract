import Link from "next/link";
import { Logo } from "@/components/logo";

const rule = [
  { label: "Essentials", value: "51%" },
  { label: "Family & Giving", value: "16%" },
  { label: "Debt", value: "7%" },
  { label: "Wants", value: "5%" },
  { label: "Savings", value: "21%" },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="auth-shell">
      <aside className="auth-aside">
        <div className="auth-aside-inner">
          <Logo />

          <div className="auth-pitch">
            <p className="eyebrow light">Your money, on purpose</p>
            <h1>A calmer way to run your month.</h1>
            <p>
              Built on a simple rule — 51 / 16 / 7 / 5 / 21 — so every salary
              has a job before the month begins.
            </p>
          </div>

          <div className="auth-rule" aria-label="Budget split rule">
            {rule.map((item) => (
              <div className="auth-rule-row" key={item.label}>
                <span className="auth-rule-label">{item.label}</span>
                <span className="auth-rule-track">
                  <span
                    className="auth-rule-fill"
                    style={{ width: item.value }}
                  />
                </span>
                <span className="auth-rule-value">{item.value}</span>
              </div>
            ))}
          </div>

          <p className="auth-aside-foot">
            Private by design — just you and the people you invite.
          </p>
        </div>
      </aside>

      <section className="auth-main">
        <div className="auth-card">{children}</div>
        <p className="auth-foot">
          <Link href="/">Budget Tracker</Link> · Plan calmly, spend clearly.
        </p>
      </section>
    </main>
  );
}

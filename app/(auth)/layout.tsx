import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import { BUCKETS } from "@/lib/budget";
import { getI18n } from "@/lib/preferences";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { m } = await getI18n();

  return (
    <main className="auth-shell">
      <aside className="auth-aside">
        <div className="auth-aside-inner">
          <Logo />

          <div className="auth-pitch">
            <p className="eyebrow light">{m.auth.pitchEyebrow}</p>
            <h1>{m.auth.pitchTitle}</h1>
            <p>{m.auth.pitchBody}</p>
          </div>

          <div className="auth-rule" aria-label={m.utility.budgetRule}>
            {BUCKETS.map((bucket) => (
              <div className="auth-rule-row" key={bucket.key}>
                <span className="auth-rule-label">{m.buckets[bucket.key]}</span>
                <span className="auth-rule-track">
                  <span
                    className="auth-rule-fill"
                    style={{ width: `${bucket.rate}%` }}
                  />
                </span>
                <span className="auth-rule-value">{bucket.rate}%</span>
              </div>
            ))}
          </div>

          <p className="auth-aside-foot">{m.auth.privateNote}</p>
        </div>
      </aside>

      <section className="auth-main">
        <div className="auth-utility">
          <LanguageSwitcher />
        </div>
        <div className="auth-card">{children}</div>
        <p className="auth-foot">
          <Link href="/">{m.meta.title}</Link> · {m.auth.foot}
        </p>
      </section>
    </main>
  );
}

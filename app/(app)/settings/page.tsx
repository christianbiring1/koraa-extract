import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import {
  changePasswordAction,
  updateProfileAction,
} from "@/app/actions/settings";
import { Flash } from "@/components/flash";
import { PasswordField } from "@/components/password-field";
import { SubmitButton } from "@/components/submit-button";
import { SelectDropdown } from "@/components/select-dropdown";
import { requireUser } from "@/lib/auth";
import { CURRENCIES, formatJoinDate, initials } from "@/lib/format";
import { errorMessage, okMessage } from "@/lib/flash";
import { getI18n } from "@/lib/preferences";

type SettingsParams = {
  ok?: string;
  error?: string;
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<SettingsParams>;
}) {
  const [{ locale, m }, user, params] = await Promise.all([
    getI18n(),
    requireUser(),
    searchParams,
  ]);
  const ok = okMessage(params.ok, m);
  const error = errorMessage(params.error, m);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{m.settings.eyebrow}</p>
          <h1>{m.settings.title}</h1>
          <p className="page-sub">{m.settings.subtitle}</p>
        </div>
      </header>

      {ok && <Flash>{ok}</Flash>}
      {error && <Flash tone="error">{error}</Flash>}

      <div className="settings-grid">
        <section className="card">
          <div className="profile-identity">
            <span className="avatar avatar-lg">{initials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <span>
                {user.is_admin ? m.nav.administrator : m.nav.member} ·{" "}
                {formatJoinDate(user.created_at, locale)}
              </span>
            </div>
          </div>

          <form action={updateProfileAction} className="form">
            <label className="field">
              <span>{m.settings.name}</span>
              <input
                type="text"
                name="name"
                required
                minLength={2}
                maxLength={40}
                defaultValue={user.name}
              />
            </label>

            <div className="field">
              <span>{m.settings.currency}</span>
              <SelectDropdown
                name="currency"
                defaultValue={user.currency}
                ariaLabel={m.settings.currency}
                options={CURRENCIES.map((currency) => ({
                  value: currency,
                  label: currency,
                }))}
              />
            </div>

            <p className="field-hint">{m.settings.currencyHint}</p>

            <SubmitButton className="btn primary">
              {m.settings.saveProfile}
            </SubmitButton>
          </form>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>{m.settings.passwordTitle}</h2>
              <p className="muted small">{m.settings.passwordSubtitle}</p>
            </div>
          </div>

          <form action={changePasswordAction} className="form">
            <label className="field">
              <span>{m.settings.currentPassword}</span>
              <PasswordField
                name="current_password"
                autoComplete="current-password"
                placeholder={m.settings.currentPasswordPlaceholder}
              />
            </label>

            <label className="field">
              <span>{m.settings.newPassword}</span>
              <PasswordField
                name="new_password"
                autoComplete="new-password"
                placeholder={m.settings.newPasswordPlaceholder}
                minLength={8}
                showStrength
              />
            </label>

            <SubmitButton className="btn primary">
              {m.settings.updatePassword}
            </SubmitButton>
          </form>
        </section>

        <section className="card account-card">
          <div className="card-head">
            <div>
              <h2>{m.settings.accountTitle}</h2>
              <p className="muted small">{m.settings.accountSubtitle}</p>
            </div>
          </div>

          <dl className="account-list">
            <div>
              <dt>{m.settings.role}</dt>
              <dd>{user.is_admin ? m.nav.administrator : m.nav.member}</dd>
            </div>
            <div>
              <dt>{m.settings.memberSince}</dt>
              <dd>{formatJoinDate(user.created_at, locale)}</dd>
            </div>
            <div>
              <dt>{m.settings.currency}</dt>
              <dd>{user.currency}</dd>
            </div>
          </dl>

          <div className="account-actions">
            {user.is_admin && (
              <Link className="btn ghost" href="/admin">
                {m.settings.manageAccounts}
              </Link>
            )}
            <form action={logoutAction}>
              <SubmitButton className="btn ghost danger-text">
                {m.nav.signOut}
              </SubmitButton>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

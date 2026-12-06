import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import {
  changePasswordAction,
  updateProfileAction,
} from "@/app/actions/settings";
import { Flash } from "@/components/flash";
import { PasswordField } from "@/components/password-field";
import { SubmitButton } from "@/components/submit-button";
import { requireUser } from "@/lib/auth";
import { CURRENCIES, formatJoinDate, initials } from "@/lib/format";
import { errorMessage, okMessage } from "@/lib/flash";

type SettingsParams = {
  ok?: string;
  error?: string;
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<SettingsParams>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const ok = okMessage(params.ok);
  const error = errorMessage(params.error);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Settings</p>
          <h1>Your account</h1>
          <p className="page-sub">
            Personal details, currency, and password.
          </p>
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
                {user.is_admin ? "Administrator" : "Member"} · joined{" "}
                {formatJoinDate(user.created_at)}
              </span>
            </div>
          </div>

          <form action={updateProfileAction} className="form">
            <label className="field">
              <span>Name</span>
              <input
                type="text"
                name="name"
                required
                minLength={2}
                maxLength={40}
                defaultValue={user.name}
              />
            </label>

            <label className="field">
              <span>Currency</span>
              <select name="currency" defaultValue={user.currency}>
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            </label>

            <p className="field-hint">
              Currency applies to every month you track. Amounts are not
              converted.
            </p>

            <SubmitButton pendingText="Saving…" className="btn primary">
              Save profile
            </SubmitButton>
          </form>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>Change password</h2>
              <p className="muted small">At least 8 characters.</p>
            </div>
          </div>

          <form action={changePasswordAction} className="form">
            <label className="field">
              <span>Current password</span>
              <PasswordField
                name="current_password"
                autoComplete="current-password"
                placeholder="Your current password"
              />
            </label>

            <label className="field">
              <span>New password</span>
              <PasswordField
                name="new_password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength={8}
                showStrength
              />
            </label>

            <SubmitButton pendingText="Updating…" className="btn primary">
              Update password
            </SubmitButton>
          </form>
        </section>

        <section className="card account-card">
          <div className="card-head">
            <div>
              <h2>Account</h2>
              <p className="muted small">Session and role details.</p>
            </div>
          </div>

          <dl className="account-list">
            <div>
              <dt>Role</dt>
              <dd>{user.is_admin ? "Administrator" : "Member"}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{formatJoinDate(user.created_at)}</dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>{user.currency}</dd>
            </div>
          </dl>

          <div className="account-actions">
            {user.is_admin && (
              <Link className="btn ghost" href="/admin">
                Manage accounts
              </Link>
            )}
            <form action={logoutAction}>
              <SubmitButton pendingText="Signing out…" className="btn ghost danger-text">
                Sign out
              </SubmitButton>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

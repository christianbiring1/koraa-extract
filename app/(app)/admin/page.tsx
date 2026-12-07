import {
  createUserAction,
  deleteUserAction,
  resetPasswordAction,
  toggleAdminAction,
} from "@/app/actions/admin";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash } from "@/components/flash";
import { TrashIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { requireAdmin } from "@/lib/auth";
import { listUsers } from "@/lib/data";
import { errorMessage, okMessage } from "@/lib/flash";
import { formatJoinDate, initials } from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { getI18n } from "@/lib/preferences";

type AdminParams = {
  ok?: string;
  error?: string;
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<AdminParams>;
}) {
  const [{ locale, m }, admin, params] = await Promise.all([
    getI18n(),
    requireAdmin(),
    searchParams,
  ]);
  const users = await listUsers();
  const ok = okMessage(params.ok, m);
  const error = errorMessage(params.error, m);
  const adminCount = users.filter((user) => user.is_admin).length;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{m.admin.eyebrow}</p>
          <h1>{m.admin.title}</h1>
          <p className="page-sub">{m.admin.subtitle}</p>
        </div>
      </header>

      {ok && <Flash>{ok}</Flash>}
      {error && <Flash tone="error">{error}</Flash>}

      <div className="admin-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>{m.admin.createTitle}</h2>
              <p className="muted small">{m.admin.createSubtitle}</p>
            </div>
          </div>

          <form action={createUserAction} className="form">
            <div className="form-grid">
              <label className="field">
                <span>{m.admin.name}</span>
                <input
                  type="text"
                  name="name"
                  required
                  minLength={2}
                  maxLength={40}
                  placeholder={m.admin.namePlaceholder}
                />
              </label>

              <label className="field">
                <span>{m.admin.tempPassword}</span>
                <input
                  type="password"
                  name="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  placeholder={m.admin.tempPlaceholder}
                />
              </label>
            </div>

            <SubmitButton className="btn primary">
              {m.admin.createAccount}
            </SubmitButton>
          </form>
        </section>

        <section className="admin-stats">
          <div className="mini-stat">
            <span>{m.admin.accountsCount}</span>
            <strong>{users.length}</strong>
          </div>
          <div className="mini-stat">
            <span>{m.admin.adminsCount}</span>
            <strong>{adminCount}</strong>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>{m.admin.listTitle}</h2>
            <p className="muted small">{m.admin.listSubtitle}</p>
          </div>
        </div>

        <div className="user-list">
          {users.map((user, index) => {
            const isSelf = user.id === admin.id;

            return (
              <article className="user-row" key={user.id}>
                <span className={`avatar tone-${index % 4}`}>
                  {initials(user.name)}
                </span>

                <div className="user-main">
                  <div className="user-name">
                    <strong>{user.name}</strong>
                    {isSelf && <span className="tiny-badge">{m.admin.you}</span>}
                    {user.is_admin && (
                      <span className="pill admin">{m.admin.adminBadge}</span>
                    )}
                  </div>
                  <span>
                    {interpolate(m.admin.joined, {
                      date: formatJoinDate(user.created_at, locale),
                      currency: user.currency,
                    })}
                  </span>
                </div>

                <div className="user-actions">
                  <details className="inline-details">
                    <summary className="btn small ghost">
                      {m.admin.resetPassword}
                    </summary>
                    <form action={resetPasswordAction} className="inline-form">
                      <input type="hidden" name="user_id" value={user.id} />
                      <input
                        type="password"
                        name="password"
                        required
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        placeholder={m.admin.newPasswordPlaceholder}
                        aria-label={`${m.admin.newPasswordPlaceholder} — ${user.name}`}
                      />
                      <SubmitButton className="btn small primary">
                        {m.admin.save}
                      </SubmitButton>
                    </form>
                  </details>

                  {!isSelf && (
                    <form action={toggleAdminAction}>
                      <input type="hidden" name="user_id" value={user.id} />
                      <SubmitButton className="btn small ghost">
                        {user.is_admin
                          ? m.admin.removeAdmin
                          : m.admin.makeAdmin}
                      </SubmitButton>
                    </form>
                  )}

                  {!isSelf && (
                    <form action={deleteUserAction}>
                      <input type="hidden" name="user_id" value={user.id} />
                      <ConfirmSubmit
                        message={interpolate(m.admin.deleteConfirm, {
                          name: user.name,
                        })}
                        title={interpolate(m.admin.deleteTitle, {
                          name: user.name,
                        })}
                        className="icon-button danger"
                      >
                        <TrashIcon />
                      </ConfirmSubmit>
                    </form>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

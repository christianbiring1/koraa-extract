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

type AdminParams = {
  ok?: string;
  error?: string;
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<AdminParams>;
}) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const users = await listUsers();
  const ok = okMessage(params.ok);
  const error = errorMessage(params.error);
  const adminCount = users.filter((user) => user.is_admin).length;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Accounts</p>
          <h1>The people you trust</h1>
          <p className="page-sub">
            Create accounts and manage access. Everyone gets their own private
            budget — admins never see another person&apos;s numbers.
          </p>
        </div>
      </header>

      {ok && <Flash>{ok}</Flash>}
      {error && <Flash tone="error">{error}</Flash>}

      <div className="admin-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Create an account</h2>
              <p className="muted small">
                Share the temporary password privately — they can change it in
                Settings.
              </p>
            </div>
          </div>

          <form action={createUserAction} className="form">
            <div className="form-grid">
              <label className="field">
                <span>Name</span>
                <input
                  type="text"
                  name="name"
                  required
                  minLength={2}
                  maxLength={40}
                  placeholder="e.g. Aline"
                />
              </label>

              <label className="field">
                <span>Temporary password</span>
                <input
                  type="password"
                  name="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                />
              </label>
            </div>

            <SubmitButton pendingText="Creating…" className="btn primary">
              Create account
            </SubmitButton>
          </form>
        </section>

        <section className="admin-stats">
          <div className="mini-stat">
            <span>Accounts</span>
            <strong>{users.length}</strong>
          </div>
          <div className="mini-stat">
            <span>Admins</span>
            <strong>{adminCount}</strong>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>Accounts</h2>
            <p className="muted small">
              Reset a password to sign that person out everywhere.
            </p>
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
                    {isSelf && <span className="tiny-badge">You</span>}
                    {user.is_admin && <span className="pill admin">Admin</span>}
                  </div>
                  <span>
                    Joined {formatJoinDate(user.created_at)} · {user.currency}
                  </span>
                </div>

                <div className="user-actions">
                  <details className="inline-details">
                    <summary className="btn small ghost">Reset password</summary>
                    <form action={resetPasswordAction} className="inline-form">
                      <input type="hidden" name="user_id" value={user.id} />
                      <input
                        type="password"
                        name="password"
                        required
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        placeholder="New password"
                        aria-label={`New password for ${user.name}`}
                      />
                      <SubmitButton
                        pendingText="Saving…"
                        className="btn small primary"
                      >
                        Save
                      </SubmitButton>
                    </form>
                  </details>

                  {!isSelf && (
                    <form action={toggleAdminAction}>
                      <input type="hidden" name="user_id" value={user.id} />
                      <SubmitButton
                        pendingText="Saving…"
                        className="btn small ghost"
                      >
                        {user.is_admin ? "Remove admin" : "Make admin"}
                      </SubmitButton>
                    </form>
                  )}

                  {!isSelf && (
                    <form action={deleteUserAction}>
                      <input type="hidden" name="user_id" value={user.id} />
                      <ConfirmSubmit
                        message={`Delete ${user.name}'s account and all of their budget data? This cannot be undone.`}
                        title={`Delete ${user.name}`}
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

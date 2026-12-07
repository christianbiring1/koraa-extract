"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type AuthState } from "@/app/actions/auth";
import { useI18n } from "./i18n-provider";
import { PasswordField } from "./password-field";
import { SubmitButton } from "./submit-button";

export function RegisterForm() {
  const { m } = useI18n();
  const [state, action] = useActionState<AuthState, FormData>(
    registerAction,
    null
  );

  return (
    <form action={action} className="form">
      {state?.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}

      <label className="field">
        <span>{m.auth.name}</span>
        <input
          type="text"
          name="name"
          required
          autoComplete="username"
          minLength={2}
          maxLength={40}
          placeholder={m.auth.namePlaceholder}
          autoFocus
        />
      </label>

      <label className="field">
        <span>{m.auth.password}</span>
        <PasswordField
          name="password"
          autoComplete="new-password"
          minLength={8}
          placeholder={m.auth.newPasswordPlaceholder}
          showStrength
        />
      </label>

      <SubmitButton className="btn primary full">
        {m.auth.createAccount}
      </SubmitButton>

      <p className="auth-switch">
        {m.auth.haveAccount} <Link href="/login">{m.auth.signInLink}</Link>
      </p>
    </form>
  );
}

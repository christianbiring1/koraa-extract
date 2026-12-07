"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthState } from "@/app/actions/auth";
import { useI18n } from "./i18n-provider";
import { PasswordField } from "./password-field";
import { SubmitButton } from "./submit-button";

export function LoginForm() {
  const { m } = useI18n();
  const [state, action] = useActionState<AuthState, FormData>(loginAction, null);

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
          maxLength={40}
          placeholder={m.auth.namePlaceholder}
          autoFocus
        />
      </label>

      <label className="field">
        <span>{m.auth.password}</span>
        <PasswordField
          name="password"
          autoComplete="current-password"
          placeholder={m.auth.passwordPlaceholder}
        />
      </label>

      <SubmitButton className="btn primary full">{m.auth.signIn}</SubmitButton>

      <p className="auth-switch">
        {m.auth.newHere} <Link href="/register">{m.auth.createAnAccount}</Link>
      </p>
    </form>
  );
}

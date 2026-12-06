"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthState } from "@/app/actions/auth";
import { PasswordField } from "./password-field";
import { SubmitButton } from "./submit-button";

export function LoginForm() {
  const [state, action] = useActionState<AuthState, FormData>(loginAction, null);

  return (
    <form action={action} className="form">
      {state?.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}

      <label className="field">
        <span>Your name</span>
        <input
          type="text"
          name="name"
          required
          autoComplete="username"
          maxLength={40}
          placeholder="e.g. Christian"
          autoFocus
        />
      </label>

      <label className="field">
        <span>Password</span>
        <PasswordField
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
        />
      </label>

      <SubmitButton pendingText="Signing in…" className="btn primary full">
        Sign in
      </SubmitButton>

      <p className="auth-switch">
        New here? <Link href="/register">Create an account</Link>
      </p>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type AuthState } from "@/app/actions/auth";
import { PasswordField } from "./password-field";
import { SubmitButton } from "./submit-button";

export function RegisterForm() {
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
        <span>Your name</span>
        <input
          type="text"
          name="name"
          required
          autoComplete="username"
          minLength={2}
          maxLength={40}
          placeholder="e.g. Christian"
          autoFocus
        />
      </label>

      <label className="field">
        <span>Password</span>
        <PasswordField
          name="password"
          autoComplete="new-password"
          minLength={8}
          placeholder="At least 8 characters"
          showStrength
        />
      </label>

      <SubmitButton pendingText="Creating account…" className="btn primary full">
        Create account
      </SubmitButton>

      <p className="auth-switch">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}

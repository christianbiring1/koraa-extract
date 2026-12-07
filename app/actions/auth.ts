"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { cleanPassword, normalizeName } from "@/lib/validation";
import { getMessages } from "@/lib/i18n";
import { getLocale } from "@/lib/preferences";

export type AuthState = { error: string } | null;

export async function loginAction(
  _previous: AuthState,
  formData: FormData
): Promise<AuthState> {
  const messages = getMessages(await getLocale());
  const identity = normalizeName(formData.get("name"));
  const password = String(formData.get("password") ?? "");

  if (!identity || !password) {
    return { error: messages.auth.errors.enterBoth };
  }

  const { data: user, error } = await db()
    .from("users")
    .select("id, password_hash")
    .eq("name_key", identity.key)
    .maybeSingle();

  if (error) {
    return { error: messages.auth.errors.generic };
  }

  if (!user) {
    return { error: messages.auth.errors.credentials };
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return { error: messages.auth.errors.credentials };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function registerAction(
  _previous: AuthState,
  formData: FormData
): Promise<AuthState> {
  const messages = getMessages(await getLocale());
  const identity = normalizeName(formData.get("name"));
  const password = cleanPassword(formData.get("password"));

  if (!identity) {
    return { error: messages.auth.errors.nameLength };
  }

  if (!password) {
    return { error: messages.auth.errors.passwordLength };
  }

  const { count, error: countError } = await db()
    .from("users")
    .select("id", { count: "exact", head: true });

  if (countError) {
    return { error: messages.auth.errors.createFailed };
  }

  const passwordHash = await hashPassword(password);

  const { data: created, error: insertError } = await db()
    .from("users")
    .insert({
      name: identity.name,
      name_key: identity.key,
      password_hash: passwordHash,
      is_admin: (count ?? 0) === 0,
    })
    .select("id")
    .single();

  if (insertError || !created) {
    if (insertError?.code === "23505") {
      return { error: messages.auth.errors.nameTaken };
    }
    return { error: messages.auth.errors.createFailed };
  }

  await createSession(created.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

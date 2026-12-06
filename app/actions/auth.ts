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

export type AuthState = { error: string } | null;

export async function loginAction(
  _previous: AuthState,
  formData: FormData
): Promise<AuthState> {
  const identity = normalizeName(formData.get("name"));
  const password = String(formData.get("password") ?? "");

  if (!identity || !password) {
    return { error: "Enter your name and password." };
  }

  const { data: user, error } = await db()
    .from("users")
    .select("id, password_hash")
    .eq("name_key", identity.key)
    .maybeSingle();

  if (error) {
    return { error: "Could not sign in right now. Please try again." };
  }

  if (!user) {
    return { error: "Name or password is incorrect." };
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return { error: "Name or password is incorrect." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function registerAction(
  _previous: AuthState,
  formData: FormData
): Promise<AuthState> {
  const identity = normalizeName(formData.get("name"));
  const password = cleanPassword(formData.get("password"));

  if (!identity) {
    return { error: "Your name must be between 2 and 40 characters." };
  }

  if (!password) {
    return { error: "Your password must be between 8 and 72 characters." };
  }

  const { count, error: countError } = await db()
    .from("users")
    .select("id", { count: "exact", head: true });

  if (countError) {
    return { error: "Could not create your account right now." };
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
      return { error: "That name is already taken." };
    }
    return { error: "Could not create your account right now." };
  }

  await createSession(created.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

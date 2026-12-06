"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { cleanPassword, normalizeName } from "@/lib/validation";

function redirectWith(params: Record<string, string>): never {
  const search = new URLSearchParams(params);
  redirect(`/admin?${search.toString()}`);
}

export async function createUserAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const identity = normalizeName(formData.get("name"));
  const password = cleanPassword(formData.get("password"));

  if (!identity || !password) {
    redirectWith({ error: "invalid-user" });
  }

  const passwordHash = await hashPassword(password);

  const { error } = await db().from("users").insert({
    name: identity.name,
    name_key: identity.key,
    password_hash: passwordHash,
    is_admin: false,
  });

  if (error) {
    redirectWith({
      error: error.code === "23505" ? "name-taken" : "create-user",
    });
  }

  revalidatePath("/admin");
  redirectWith({ ok: "user-created" });
}

export async function resetPasswordAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");
  const password = cleanPassword(formData.get("password"));

  if (!userId || !password) {
    redirectWith({ error: "invalid-password" });
  }

  const { data: target } = await db()
    .from("users")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  if (!target) {
    redirectWith({ error: "user-missing" });
  }

  const passwordHash = await hashPassword(password);
  const { error } = await db()
    .from("users")
    .update({ password_hash: passwordHash })
    .eq("id", userId);

  if (error) {
    redirectWith({ error: "reset-password" });
  }

  if (userId !== admin.id) {
    await db().from("sessions").delete().eq("user_id", userId);
  }

  revalidatePath("/admin");
  redirectWith({
    ok: userId === admin.id ? "own-password-reset" : "password-reset",
  });
}

export async function toggleAdminAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");

  if (!userId) {
    redirectWith({ error: "user-missing" });
  }

  if (userId === admin.id) {
    redirectWith({ error: "self-admin" });
  }

  const { data: target } = await db()
    .from("users")
    .select("id, is_admin")
    .eq("id", userId)
    .maybeSingle();

  if (!target) {
    redirectWith({ error: "user-missing" });
  }

  const { error } = await db()
    .from("users")
    .update({ is_admin: !target.is_admin })
    .eq("id", userId);

  if (error) {
    redirectWith({ error: "toggle-admin" });
  }

  revalidatePath("/admin");
  redirectWith({ ok: "admin-updated" });
}

export async function deleteUserAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");

  if (!userId) {
    redirectWith({ error: "user-missing" });
  }

  if (userId === admin.id) {
    redirectWith({ error: "self-delete" });
  }

  const { error } = await db().from("users").delete().eq("id", userId);

  if (error) {
    redirectWith({ error: "delete-user" });
  }

  revalidatePath("/admin");
  redirectWith({ ok: "user-deleted" });
}

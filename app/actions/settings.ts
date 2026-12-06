"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  hashPassword,
  requireUser,
  verifyPassword,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { toCurrency } from "@/lib/format";
import { cleanPassword, normalizeName } from "@/lib/validation";

function redirectWith(params: Record<string, string>): never {
  const search = new URLSearchParams(params);
  redirect(`/settings?${search.toString()}`);
}

export async function updateProfileAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const identity = normalizeName(formData.get("name"));
  const currency = toCurrency(String(formData.get("currency") ?? ""));

  if (!identity) {
    redirectWith({ error: "invalid-profile" });
  }

  const { error } = await db()
    .from("users")
    .update({
      name: identity.name,
      name_key: identity.key,
      currency,
    })
    .eq("id", user.id);

  if (error) {
    redirectWith({
      error: error.code === "23505" ? "name-taken" : "update-profile",
    });
  }

  revalidatePath("/", "layout");
  redirectWith({ ok: "profile-saved" });
}

export async function changePasswordAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const currentPassword = String(formData.get("current_password") ?? "");
  const newPassword = cleanPassword(formData.get("new_password"));

  if (!currentPassword || !newPassword) {
    redirectWith({ error: "invalid-password" });
  }

  const { data: account, error } = await db()
    .from("users")
    .select("password_hash")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !account) {
    redirectWith({ error: "update-password" });
  }

  const valid = await verifyPassword(currentPassword, account.password_hash);
  if (!valid) {
    redirectWith({ error: "wrong-password" });
  }

  const passwordHash = await hashPassword(newPassword);
  const { error: updateError } = await db()
    .from("users")
    .update({ password_hash: passwordHash })
    .eq("id", user.id);

  if (updateError) {
    redirectWith({ error: "update-password" });
  }

  redirectWith({ ok: "password-changed" });
}

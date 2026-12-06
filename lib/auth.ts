import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { db } from "./db";
import type { Currency } from "./format";

export const SESSION_COOKIE = "budget_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  name: string;
  is_admin: boolean;
  currency: Currency;
  created_at: string;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return compare(password, passwordHash);
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  const { error } = await db().from("sessions").insert({
    token_hash: hashToken(token),
    user_id: userId,
    expires_at: expiresAt.toISOString(),
  });

  if (error) {
    throw new Error("Could not create a session. Please try again.");
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await db().from("sessions").delete().eq("token_hash", hashToken(token));
  }

  cookieStore.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const { data: session, error: sessionError } = await db()
    .from("sessions")
    .select("user_id, expires_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (sessionError) {
    throw new Error("Could not verify your session.");
  }

  if (!session) return null;

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    return null;
  }

  const { data: user, error: userError } = await db()
    .from("users")
    .select("id, name, is_admin, currency, created_at")
    .eq("id", session.user_id)
    .maybeSingle();

  if (userError) {
    throw new Error("Could not load your account.");
  }

  return (user as SessionUser | null) ?? null;
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.is_admin) redirect("/dashboard");
  return user;
}

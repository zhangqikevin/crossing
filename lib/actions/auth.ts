"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { verifyPassword, signSession } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/tenant";

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7, // 7d
};

async function setSession(uid: string, aud: "store" | "platform") {
  (await cookies()).set(SESSION_COOKIE, signSession({ uid, aud, iat: Date.now() }), COOKIE_OPTS);
}

export type LoginState = { error: string } | null;

export async function storeLogin(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) return { error: "Incorrect email or password" };
  if (user.role !== "CLERK" && user.role !== "OWNER") {
    return { error: "This account can't sign in here — check you're using the right entry point." };
  }
  await setSession(user.id, "store");
  redirect("/workbench");
}

export async function platformLogin(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) return { error: "Incorrect email or password" };
  if (user.role !== "PLATFORM_OPS") {
    return { error: "This account can't sign in here — check you're using the right entry point." };
  }
  await setSession(user.id, "platform");
  redirect("/platform");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { createSession, destroySession } from "@/lib/session";

// Compared when the username doesn't exist, so response time doesn't reveal it
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export type LoginState = { error?: string } | undefined;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password || username.length > 50 || password.length > 200) {
    return { error: "Invalid username or password" };
  }

  const r = await db.execute(
    sql`SELECT id, password_hash FROM admin_users WHERE username = ${username} AND is_active`
  );
  const admin = (r as any).rows[0] as { id: string; password_hash: string } | undefined;

  const ok = await bcrypt.compare(password, admin?.password_hash ?? DUMMY_HASH);
  if (!admin || !ok) return { error: "Invalid username or password" };

  await createSession(admin.id);
  redirect("/admin/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
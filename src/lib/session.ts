import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { isUuid } from "@/lib/queries";

const COOKIE = "olympiads_admin";
const HOURS = 8;

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return new TextEncoder().encode(s);
}

export async function createSession(adminId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${HOURS}h`)
    .sign(key());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: HOURS * 60 * 60,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export type Admin = { id: string; username: string };

// Returns the signed-in admin, or null. Re-checks the database every time,
// so a deactivated admin loses access immediately.
export async function getAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const id = payload.sub;
    if (!id || !isUuid(id)) return null;
    const r = await db.execute(
      sql`SELECT id, username FROM admin_users WHERE id = ${id} AND is_active`
    );
    return ((r as any).rows[0] as Admin) ?? null;
  } catch {
    return null;
  }
}

// Call this at the top of every admin page AND every admin server action.
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
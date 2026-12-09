import type { PoolClient } from "@neondatabase/serverless";
import { revalidatePath } from "next/cache";
import { pool } from "@/db/pool";
import { requireAdmin } from "@/lib/session";

export class UserError extends Error {}
export type ActionResult = { ok: true; message: string } | { ok: false; error: string };

export async function withTx(
  fn: (c: PoolClient, adminId: string) => Promise<string>
): Promise<ActionResult> {
  const admin = await requireAdmin(); // always first
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const message = await fn(client, admin.id);
    await client.query("COMMIT");
    revalidatePath("/", "layout");
    return { ok: true, message };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    if (e instanceof UserError) return { ok: false, error: e.message };
    if ((e as { code?: string })?.code === "23505") {
      return { ok: false, error: "That name or employee ID already exists." };
    }
    console.error(e);
    return { ok: false, error: "Something went wrong. Nothing was changed." };
  } finally {
    client.release();
  }
}

export async function audit(
  c: PoolClient, adminId: string, action: string, entityType: string,
  entityId: string, oldV: unknown, newV: unknown
) {
  await c.query(
    `INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, old_value, new_value)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
    [adminId, action, entityType, entityId,
     oldV == null ? null : JSON.stringify(oldV), JSON.stringify(newV)]
  );
}

export function cleanText(v: unknown, max: number, label: string) {
  const s = String(v ?? "").trim().replace(/\s+/g, " ");
  if (!s) throw new UserError(`${label} is required`);
  if (s.length > max) throw new UserError(`${label} must be ${max} characters or fewer`);
  return s;
}
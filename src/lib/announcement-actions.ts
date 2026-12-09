"use server";

import { isUuid } from "@/lib/queries";
import { withTx, audit, cleanText, UserError, type ActionResult } from "@/lib/tx";

const CATEGORIES = ["Notice", "Schedule", "Result", "Important"] as const;

export type AnnouncementInput = {
  title: string; body: string; category: string;
  published: boolean; publishAt: string; expiresAt: string; // "YYYY-MM-DDTHH:MM" or ""
};

function when(v: unknown, label: string): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) || isNaN(+new Date(s + ":00Z"))) {
    throw new UserError(`Enter a valid ${label}`);
  }
  return s;
}

function parse(raw: unknown) {
  const i = (raw ?? {}) as AnnouncementInput;
  const title = cleanText(i.title, 200, "Title");
  const body = String(i.body ?? "").trim();
  if (!body) throw new UserError("Message is required");
  if (body.length > 2000) throw new UserError("Message must be 2000 characters or fewer");
  if (typeof i.category !== "string" || !CATEGORIES.includes(i.category as never)) {
    throw new UserError("Invalid category");
  }
  const publishAt = when(i.publishAt, "publish time");
  const expiresAt = when(i.expiresAt, "expiry time");
  if (publishAt && expiresAt && expiresAt <= publishAt) {
    throw new UserError("The expiry must be after the publish time");
  }
  return { title, body, category: i.category, published: !!i.published, publishAt, expiresAt };
}

// Times are entered in India time, matching the rest of the site
const TS = "($1::timestamp AT TIME ZONE 'Asia/Kolkata')";

export async function createAnnouncement(input: AnnouncementInput): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const v = parse(input);
    const ch = await c.query("SELECT id FROM championships ORDER BY year DESC, created_at DESC LIMIT 1");
    if (!ch.rows.length) throw new UserError("Create a championship first");
    const r = await c.query(
      `INSERT INTO announcements
         (championship_id, title, body, category, is_published, publish_at, expires_at)
       VALUES ($1,$2,$3,$4,$5,
         CASE WHEN $6::text IS NULL THEN NULL ELSE ($6::timestamp AT TIME ZONE 'Asia/Kolkata') END,
         CASE WHEN $7::text IS NULL THEN NULL ELSE ($7::timestamp AT TIME ZONE 'Asia/Kolkata') END)
       RETURNING id`,
      [ch.rows[0].id, v.title, v.body, v.category, v.published, v.publishAt, v.expiresAt]
    );
    await audit(c, adminId, "announcement.create", "announcement", r.rows[0].id, null, v);
    return v.published ? "Announcement saved and published." : "Saved as a draft. It is not visible to the public.";
  });
}

export async function updateAnnouncement(id: string, input: AnnouncementInput): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    if (typeof id !== "string" || !isUuid(id)) throw new UserError("Invalid announcement");
    const v = parse(input);
    const o = await c.query(
      "SELECT title, body, category, is_published FROM announcements WHERE id = $1 FOR UPDATE", [id]);
    if (!o.rows.length) throw new UserError("Announcement not found");
    await c.query(
      `UPDATE announcements SET title=$2, body=$3, category=$4, is_published=$5,
         publish_at = CASE WHEN $6::text IS NULL THEN NULL ELSE ($6::timestamp AT TIME ZONE 'Asia/Kolkata') END,
         expires_at = CASE WHEN $7::text IS NULL THEN NULL ELSE ($7::timestamp AT TIME ZONE 'Asia/Kolkata') END
       WHERE id = $1`,
      [id, v.title, v.body, v.category, v.published, v.publishAt, v.expiresAt]
    );
    await audit(c, adminId, "announcement.update", "announcement", id, o.rows[0], v);
    return "Announcement saved.";
  });
}

export async function setAnnouncementPublished(id: string, published: boolean): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    if (typeof id !== "string" || !isUuid(id)) throw new UserError("Invalid announcement");
    const o = await c.query("SELECT title, is_published FROM announcements WHERE id = $1 FOR UPDATE", [id]);
    if (!o.rows.length) throw new UserError("Announcement not found");
    await c.query("UPDATE announcements SET is_published = $2 WHERE id = $1", [id, !!published]);
    await audit(c, adminId, published ? "announcement.publish" : "announcement.unpublish",
      "announcement", id, { is_published: o.rows[0].is_published }, { is_published: !!published });
    return published ? "Published." : "Unpublished. It is hidden from the public.";
  });
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    if (typeof id !== "string" || !isUuid(id)) throw new UserError("Invalid announcement");
    const o = await c.query("SELECT title, body, category, is_published FROM announcements WHERE id = $1 FOR UPDATE", [id]);
    if (!o.rows.length) throw new UserError("Announcement not found");
    await c.query("DELETE FROM announcements WHERE id = $1", [id]);
    await audit(c, adminId, "announcement.delete", "announcement", id, o.rows[0], null);
    return "Announcement deleted.";
  });
}


import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getChampionship } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const c = await getChampionship();
  const r = c
    ? ((await db.execute(sql`
        SELECT id, title, body, category,
          to_char(COALESCE(publish_at, created_at) AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS date_label
        FROM announcements
        WHERE championship_id = ${c.id} AND is_published
          AND (publish_at IS NULL OR publish_at <= now())
          AND (expires_at IS NULL OR expires_at > now())
        ORDER BY COALESCE(publish_at, created_at) DESC`)) as any).rows as
        { id: string; title: string; body: string; category: string; date_label: string }[]
    : [];

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <nav className="text-sm text-[#64748B]"><Link href="/" className="hover:underline">Home</Link> / Announcements</nav>
      <h1 className="mt-3 text-3xl font-bold">Announcements</h1>
      <div className="mt-6 space-y-4">
        {r.length ? r.map((n) => (
          <article key={n.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-xs text-[#64748B]">{n.category} · {n.date_label}</p>
            <h2 className="mt-1 text-lg font-bold">{n.title}</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-[#172033]">{n.body}</p>
          </article>
        )) : <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">No announcements.</p>}
      </div>
    </main>
  );
}
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getAuditLogs, getAuditEntities, AUDIT_PAGE } from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

function brief(v: unknown) {
  if (v == null) return "—";
  const s = JSON.stringify(v);
  return s.length > 140 ? s.slice(0, 140) + "…" : s;
}

export default async function AuditPage({
  searchParams,
}: { searchParams: Promise<{ entity?: string; page?: string }> }) {
  await requireAdmin();
  const { entity = "All", page = "1" } = await searchParams;
  const p = Math.max(1, Math.min(10000, parseInt(page, 10) || 1));

  const kinds = (await getAuditEntities()).map((k) => k.entity_type);
  const ent = entity === "All" || kinds.includes(entity) ? entity : "All";
  const { list, total } = await getAuditLogs(ent, p);
  const pages = Math.max(1, Math.ceil(total / AUDIT_PAGE));

  const href = (e: string, n = 1) => {
    const q = new URLSearchParams();
    if (e !== "All") q.set("entity", e);
    if (n > 1) q.set("page", String(n));
    const s = q.toString();
    return s ? `/admin/audit-logs?${s}` : "/admin/audit-logs";
  };

  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">Admin / Audit Logs</p>
        <h1 className="mt-1 text-2xl font-bold">Audit Logs</h1>
      </header>
      <main className="space-y-5 p-8">
        <div className="flex flex-wrap items-center gap-2">
          {["All", ...kinds].map((k) => (
            <Link key={k} href={href(k)}
              className={`rounded-full border px-3 py-1 text-sm font-medium capitalize ${
                ent === k ? "border-[#0B1530] bg-[#0B1530] text-white"
                : "border-gray-200 bg-white text-[#64748B] hover:text-[#0B1530]"}`}>{k}</Link>
          ))}
          <span className="ml-auto text-sm tabular-nums text-[#64748B]">{total} entries</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-[#0B1530] text-left text-xs uppercase text-white">
              <tr>
                <th className="px-4 py-3">When</th><th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th><th className="px-4 py-3">Before</th>
                <th className="px-4 py-3">After</th><th className="px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id} className="border-t border-gray-100 align-top">
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#64748B]">{a.when_label}</td>
                  <td className="px-4 py-3">{a.admin}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{a.action}</p>
                    <p className="text-xs text-[#64748B]">{a.entity_type}{a.entity_id ? ` · ${a.entity_id.slice(0, 8)}` : ""}</p>
                  </td>
                  <td className="max-w-[16rem] break-words px-4 py-3 font-mono text-xs text-[#64748B]">{brief(a.old_value)}</td>
                  <td className="max-w-[16rem] break-words px-4 py-3 font-mono text-xs">{brief(a.new_value)}</td>
                  <td className="px-4 py-3 text-[#64748B]">{a.reason ?? "—"}</td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={6} className="p-8 text-center text-[#64748B]">No entries.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-[#64748B]">Page {p} of {pages}</span>
          <div className="flex gap-2">
            {p > 1 && <Link href={href(ent, p - 1)} className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-medium">← Newer</Link>}
            {p < pages && <Link href={href(ent, p + 1)} className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-medium">Older →</Link>}
          </div>
        </div>
      </main>
    </div>
  );
}
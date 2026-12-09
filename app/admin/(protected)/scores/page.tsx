import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { requireAdmin } from "@/lib/session";
import { getAdminChampionship, getScoringList } from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

export default async function ScoresIndex() {
  await requireAdmin();
  const c = await getAdminChampionship();
  const list = c ? await getScoringList(c.id) : [];

  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold">Live Scoring</h1>
      <p className="mt-1 text-[#64748B]">Choose a fixture to enter or correct scores.</p>
      <div className="mt-6 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
        {list.length ? list.map((f) => (
          <Link key={f.id} href={`/admin/scores/${f.id}`} className="flex items-center justify-between p-4 hover:bg-[#F5F7FB]">
            <div>
              <p className="font-semibold">{f.a} vs {f.b}</p>
              <p className="text-xs text-[#64748B]">{f.game} · {f.when_label}</p>
            </div>
            <div className="flex items-center gap-4">
              {f.status !== "Scheduled" && <span className="font-bold tabular-nums">{f.score_a} : {f.score_b}</span>}
              {["Live", "Scheduled", "Completed"].includes(f.status)
                ? <StatusBadge status={f.status as "Live" | "Scheduled" | "Completed"} />
                : <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">{f.status}</span>}
            </div>
          </Link>
        )) : <p className="p-6 text-sm text-[#64748B]">No fixtures yet.</p>}
      </div>
    </main>
  );
}
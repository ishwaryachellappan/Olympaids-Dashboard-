import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import AutoRefresh from "@/components/AutoRefresh";
import { requireAdmin } from "@/lib/session";
import { timeAgo } from "@/lib/time";
import {
  getAdminChampionship, getSummary, getAwaiting,
  getRecentMatches, getActivity, getNotices,
} from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function Dashboard() {
  const admin = await requireAdmin();
  const c = await getAdminChampionship();

  if (!c) {
    return (
      <main className="p-8">
<div className="flex items-center gap-4">
  <img src="/fioneer-logo.png" alt="SAP Fioneer" className="hidden h-8 w-auto sm:block" />
  <h1 className="border-gray-200 text-2xl font-bold sm:border-l sm:pl-4">Dashboard</h1>
</div>
  <p className="mt-2 text-[#64748B]">No championship exists yet. Create one to get started.</p>
      </main>
    );
  }

  const [s, awaiting, recent, activity, notices] = await Promise.all([
    getSummary(c.id), getAwaiting(c.id), getRecentMatches(c.id), getActivity(), getNotices(c.id),
  ]);

  const stats = [
    ["Total Games", s.games], ["Live Matches", s.live], ["Upcoming Fixtures", s.upcoming],
    ["Completed Matches", s.completed], ["Teams", s.teams], ["Players", s.players],
  ] as const;

  const actions = [
    ["Create Game", "/admin/games"], ["Register Player", "/admin/players"],
    ["Schedule Fixture", "/admin/fixtures"], ["Enter Score", "/admin/scores"],
  ];

  return (
    <div>
      <AutoRefresh seconds={30} />

      <header className="flex items-center justify-between border-b border-gray-200 bg-white px-8 py-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-1.5 font-medium">{c.name}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            c.status === "Published" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
            {c.status}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1530] font-bold text-white">
            {admin.username[0].toUpperCase()}
          </span>
        </div>
      </header>

      <main className="space-y-6 p-8">
        <div className="flex flex-wrap gap-3">
          {actions.map(([label, href]) => (
            <Link key={label} href={href}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold shadow-sm hover:border-[#0B1530]">
              {label}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <p className="flex items-center gap-2 text-xs text-[#64748B]">
                {label}
                {label === "Live Matches" && value > 0 && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
                )}
              </p>
              <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <Card title="Awaiting scores">
              {awaiting.length ? (
                <table className="w-full text-sm">
                  <thead className="bg-[#0B1530] text-left text-xs uppercase text-white">
                    <tr>
                      <th className="px-3 py-2">Fixture</th><th className="px-3 py-2">Game</th>
                      <th className="px-3 py-2">Scheduled</th><th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {awaiting.map((f) => (
                      <tr key={f.id} className="border-t border-gray-100">
                        <td className="px-3 py-3 font-semibold">{f.a} vs {f.b}</td>
                        <td className="px-3 py-3 text-[#64748B]">{f.game}</td>
                        <td className="px-3 py-3 tabular-nums text-[#64748B]">{f.when_label}</td>
                        <td className="px-3 py-3">
                          {f.status === "Live"
                            ? <StatusBadge status="Live" />
                            : <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">Score needed</span>}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Link href={`/admin/scores/${f.id}`}
                            className="rounded-lg bg-[#0B1530] px-3 py-1.5 text-xs font-semibold text-white">
                            Enter Score
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-[#64748B]">Nothing is waiting for a score.</p>
              )}
            </Card>

            <Card title="Recently updated matches">
              {recent.length ? (
                <ul className="divide-y divide-gray-100">
                  {recent.map((m) => (
                    <li key={m.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-semibold">{m.a} vs {m.b}{m.event ? ` · ${m.event}` : ""}</p>
                        <p className="text-xs text-[#64748B]">updated {timeAgo(m.age_s)}</p>
                      </div>
                      <StatusBadge status={(["Live", "Completed"].includes(m.status) ? m.status : "Scheduled") as "Live" | "Completed" | "Scheduled"} />
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-[#64748B]">No matches yet.</p>}
            </Card>
          </div>

          <div className="space-y-6">
            <Card title="Recent admin activity">
              {activity.length ? (
                <ul className="space-y-3 text-sm">
                  {activity.map((a) => (
                    <li key={a.id} className="border-l-2 border-[#0B1530] pl-3">
                      <p className="font-medium">{a.action} · {a.entity_type}</p>
                      {a.reason && <p className="text-xs text-[#64748B]">{a.reason}</p>}
                      <p className="text-xs text-[#64748B]">{a.admin} · {timeAgo(a.age_s)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#64748B]">No changes recorded yet. Score edits will appear here.</p>
              )}
            </Card>

            <Card title="Announcements">
              {notices.length ? (
                <ul className="space-y-3 text-sm">
                  {notices.map((n) => (
                    <li key={n.id}>
                      <span className={`mr-2 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        n.is_published ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                        {n.is_published ? "Published" : "Draft"}
                      </span>
                      <span className="text-xs text-[#64748B]">{n.date_label}</span>
                      <p className="font-medium">{n.title}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-[#64748B]">No announcements.</p>}
              <Link href="/admin/announcements" className="mt-3 inline-block text-sm font-medium text-blue-600">Manage →</Link>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
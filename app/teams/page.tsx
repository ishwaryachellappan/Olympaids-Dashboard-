import Link from "next/link";
import { getChampionship, getTeams } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function TeamsPage({
  searchParams,
}: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const { q = "", sort = "points" } = await searchParams;
  const c = await getChampionship();
  if (!c) return <main className="mx-auto max-w-7xl p-10">No published championship yet.</main>;

  const all = await getTeams(c.id);
  const leaderId = [...all].sort((a, b) => b.points - a.points || b.wins - a.wins)[0];
  const showLeader = leaderId && leaderId.played > 0;

  const list = all
    .filter((t) => !q || t.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name)
      : sort === "wins" ? b.wins - a.wins || a.name.localeCompare(b.name)
      : b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <nav className="text-sm text-[#64748B]">
        <Link href="/" className="hover:underline">Home</Link> / Teams
      </nav>
      <h1 className="mt-3 text-3xl font-bold">Teams</h1>
      <p className="mt-1 text-[#64748B]">
        Meet the {all.length} {all.length === 1 ? "team" : "teams"} competing in {c.name}
      </p>

      <form method="GET" className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <input name="q" defaultValue={q} placeholder="Search teams"
          className="min-w-[220px] flex-1 rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm" />
        <select name="sort" defaultValue={sort}
          className="rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm">
          <option value="points">Sort: Points</option>
          <option value="wins">Sort: Wins</option>
          <option value="name">Sort: Name</option>
        </select>
        <button className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white">Apply</button>
        <span className="ml-auto text-sm tabular-nums text-[#64748B]">
          {list.length} {list.length === 1 ? "team" : "teams"}
        </span>
      </form>

      {list.length ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((t) => (
            <div key={t.id} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <span className="flex h-14 w-14 items-center justify-center rounded-xl text-2xl font-bold text-white"
                  style={{ background: t.color }}>
                  {t.name[0]}
                </span>
                {showLeader && t.id === leaderId.id && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">Leader</span>
                )}
              </div>
              <h3 className="mt-3 text-lg font-bold">{t.name}</h3>
              <p className="text-sm text-[#64748B]">
                {t.players} {t.players === 1 ? "player" : "players"} · {t.games} {t.games === 1 ? "game" : "games"}
              </p>
              <div className="mt-4 grid grid-cols-3 rounded-lg bg-[#F5F7FB] py-2 text-center text-sm tabular-nums">
                <div><p className="text-xs text-[#64748B]">P</p><p className="font-semibold">{t.played}</p></div>
                <div><p className="text-xs text-[#64748B]">W</p><p className="font-semibold">{t.wins}</p></div>
                <div><p className="text-xs text-[#64748B]">PTS</p><p className="font-semibold">{t.points}</p></div>
              </div>
              <Link href={`/teams/${t.id}`}
                className="mt-4 rounded-lg bg-[#0B1530] px-4 py-2 text-center text-sm font-semibold text-white">
                View Team
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-[#64748B]">
          No teams match your search.
        </div>
      )}
    </main>
  );
}
import PlayersManager from "@/components/PlayersManager";
import { requireAdmin } from "@/lib/session";
import { getAdminChampionship, getAdminPlayers, getAdminTeams } from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

export default async function PlayersAdmin({
  searchParams,
}: { searchParams: Promise<{ q?: string; team?: string }> }) {
  await requireAdmin();
  const { q = "", team = "All" } = await searchParams;
  const c = await getAdminChampionship();
  if (!c) return <main className="p-8 text-[#64748B]">Create a championship first.</main>;

  const [all, teams] = await Promise.all([getAdminPlayers(c.id), getAdminTeams(c.id)]);
  const list = all.filter(
    (p) =>
      (team === "All" || (team === "none" ? !p.team_id : p.team_id === team)) &&
      (!q || p.name.toLowerCase().includes(q.toLowerCase()) || p.employee_id.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">Admin / Players</p>
        <h1 className="mt-1 text-2xl font-bold">Players</h1>
      </header>
      <main className="space-y-6 p-8">
        <form method="GET" className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <input name="q" defaultValue={q} placeholder="Search name or employee ID"
            className="min-w-[220px] flex-1 rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm" />
          <select name="team" defaultValue={team} className="rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm">
            <option value="All">All teams</option>
            <option value="none">Unassigned</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white">Apply</button>
          <span className="ml-auto text-sm tabular-nums text-[#64748B]">{list.length} players</span>
        </form>
        <PlayersManager players={list} teams={teams} />
      </main>
    </div>
  );
}
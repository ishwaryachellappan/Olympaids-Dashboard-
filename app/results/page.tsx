import Link from "next/link";
import FixtureRowItem from "@/components/FixtureRowItem";
import { getChampionship, getAllFixtures, getSports } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ResultsPage({
  searchParams,
}: { searchParams: Promise<{ sport?: string; team?: string }> }) {
  const { sport = "All", team = "All" } = await searchParams;
  const c = await getChampionship();
  if (!c) return <main className="mx-auto max-w-7xl p-10">No published championship yet.</main>;

  const [all, sports] = await Promise.all([getAllFixtures(c.id), getSports(c.id)]);
  const done = all.filter((f) => f.status === "Completed").reverse();
  const teams = [...new Set(done.flatMap((f) => [f.a, f.b]))].sort();
  const list = done.filter(
    (f) => (sport === "All" || f.sport === sport) && (team === "All" || f.a === team || f.b === team)
  );

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <nav className="text-sm text-[#64748B]">
        <Link href="/" className="hover:underline">Home</Link> / Results
      </nav>
      <h1 className="mt-3 text-3xl font-bold">Results</h1>
      <p className="mt-1 text-[#64748B]">Completed fixtures and final scores</p>

      <form method="GET" className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <select name="sport" defaultValue={sport} className="rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm">
          <option value="All">All Sports</option>
          {sports.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
        </select>
        <select name="team" defaultValue={team} className="rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm">
          <option value="All">All Teams</option>
          {teams.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <button className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white">Apply</button>
        <span className="ml-auto text-sm tabular-nums text-[#64748B]">
          {list.length} {list.length === 1 ? "result" : "results"}
        </span>
      </form>

      {list.length ? (
        <div className="mt-6 space-y-3">{list.map((f) => <FixtureRowItem key={f.id} f={f} />)}</div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-[#64748B]">
          No completed fixtures match your filters.
        </div>
      )}
    </main>
  );
}
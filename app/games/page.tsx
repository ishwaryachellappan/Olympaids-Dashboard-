import Link from "next/link";
import GameCard from "@/components/GameCard";
import { getChampionship, getGames, getSports } from "@/lib/queries";

export const dynamic = "force-dynamic";

type Params = { q?: string; sport?: string; status?: string };

const statuses = ["All", "Live", "Upcoming", "Completed"];

export default async function GamesPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { q = "", sport = "All", status = "All" } = await searchParams;

  const c = await getChampionship();
  if (!c) {
    return <main className="mx-auto max-w-7xl p-10">No published championship yet.</main>;
  }

  const [games, sports] = await Promise.all([getGames(c.id), getSports(c.id)]);

  const filtered = games.filter(
    (g) =>
      (sport === "All" || g.sport === sport) &&
      (status === "All" || g.status === status) &&
      (!q || g.name.toLowerCase().includes(q.toLowerCase()))
  );

  const href = (s: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (sport !== "All") p.set("sport", sport);
    if (s !== "All") p.set("status", s);
    const qs = p.toString();
    return qs ? `/games?${qs}` : "/games";
  };

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <nav className="text-sm text-[#64748B]">
        <Link href="/" className="hover:underline">Home</Link> / Games
      </nav>
      <h1 className="mt-3 text-3xl font-bold">Games</h1>
      <p className="mt-1 text-[#64748B]">Browse all sports and games in {c.name}</p>

      {/* Filter bar */}
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <form className="flex flex-wrap items-center gap-3" method="GET">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search games"
            className="min-w-[220px] flex-1 rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm"
          />
          <select
            name="sport"
            defaultValue={sport}
            className="rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm"
          >
            <option value="All">All Sports</option>
            {sports.map((s) => (
              <option key={s.name} value={s.name}>{s.name}</option>
            ))}
          </select>
          {status !== "All" && <input type="hidden" name="status" value={status} />}
          <button className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white">
            Apply
          </button>
          <span className="ml-auto text-sm tabular-nums text-[#64748B]">
            {filtered.length} {filtered.length === 1 ? "game" : "games"}
          </span>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {statuses.map((s) => (
            <Link
              key={s}
              href={href(s)}
              className={`rounded-full border px-3 py-1 text-sm font-medium ${
                status === s
                  ? "border-[#0B1530] bg-[#0B1530] text-white"
                  : "border-gray-200 bg-white text-[#64748B] hover:text-[#0B1530]"
              }`}
            >
              {s === "Live" && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-red-600" />}
              {s}
            </Link>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((g) => (
            <GameCard key={g.id} g={g} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-[#64748B]">
          No games match your filters.
        </div>
      )}
    </main>
  );
}
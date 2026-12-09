import Link from "next/link";
import PointsForm from "@/components/PointsForm";
import StandingsTable from "@/components/StandingsTable";
import { requireAdmin } from "@/lib/session";
import { isUuid, getOverallStandings, getGameStandings } from "@/lib/queries";
import { getAdminChampionship, getGamePoints } from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

export default async function LeaderboardsAdmin({
  searchParams,
}: { searchParams: Promise<{ game?: string }> }) {
  await requireAdmin();
  const { game } = await searchParams;
  const c = await getAdminChampionship();
  if (!c) return <main className="p-8 text-[#64748B]">Create a championship first.</main>;

  const [overall, games] = await Promise.all([getOverallStandings(c.id), getGamePoints(c.id)]);
  const teamGames = games.filter((g) => g.mode === "Team");
  const selected = (game && isUuid(game) && games.find((g) => g.id === game)) || teamGames[0] || games[0];
  const rows = selected ? await getGameStandings(selected.id) : [];

  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">Admin / Leaderboards</p>
        <h1 className="mt-1 text-2xl font-bold">Leaderboards</h1>
      </header>

      <main className="grid gap-8 p-8 xl:grid-cols-3">
        <div className="space-y-8 xl:col-span-2">
          <section>
            <h2 className="mb-3 text-xl font-semibold">Overall team standings</h2>
            <StandingsTable rows={overall} full />
            <p className="mt-2 text-xs text-[#64748B]">
              Calculated live from completed fixtures in published team games. Ties are ordered by wins, then name.
            </p>
          </section>

          {selected && (
            <section>
              <h2 className="mb-3 text-xl font-semibold">Game standings</h2>
              <div className="mb-3 flex flex-wrap gap-2">
                {games.map((g) => (
                  <Link key={g.id} href={`/admin/leaderboards?game=${g.id}`}
                    className={`rounded-full border px-3 py-1 text-sm font-medium ${
                      g.id === selected.id ? "border-[#0B1530] bg-[#0B1530] text-white"
                      : "border-gray-200 bg-white text-[#64748B] hover:text-[#0B1530]"}`}>
                    {g.name}
                  </Link>
                ))}
              </div>
              {rows.length ? <StandingsTable rows={rows} full /> : (
                <p className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-[#64748B]">
                  No entries registered for this game yet.
                </p>
              )}
            </section>
          )}
        </div>

        <section>
          <h2 className="mb-1 text-xl font-semibold">Points rules</h2>
          <p className="mb-3 text-sm text-[#64748B]">
            Changing points recalculates every standings table straight away. Past results are not touched.
          </p>
          <PointsForm games={games} />
        </section>
      </main>
    </div>
  );
}
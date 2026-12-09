import Link from "next/link";
import FixtureGenerator from "@/components/FixtureGenerator";
import FixtureAdminRow from "@/components/FixtureAdminRow";
import { requireAdmin } from "@/lib/session";
import { isUuid } from "@/lib/queries";
import {
  getAdminChampionship, getAdminGames, getAdminTeams, getAdminFixtures,
} from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

const statuses = ["All", "Scheduled", "Live", "Completed", "Postponed", "Cancelled"];

export default async function FixturesAdmin({
  searchParams,
}: { searchParams: Promise<{ game?: string; status?: string }> }) {
  await requireAdmin();
  const { game, status = "All" } = await searchParams;

  const c = await getAdminChampionship();
  const games = c ? await getAdminGames(c.id) : [];
  const current = (game && isUuid(game) && games.find((g) => g.id === game)) || games[0];

  if (!c || !current) {
    return (
      <main className="p-8">
        <h1 className="text-3xl font-bold">Fixture Management</h1>
        <p className="mt-2 text-[#64748B]">Create a game first.</p>
      </main>
    );
  }

  const [teams, fixtures] = await Promise.all([getAdminTeams(c.id), getAdminFixtures(current.id)]);
  const list = fixtures.filter((f) => status === "All" || f.status === status);
  const rounds = [...new Set(list.map((f) => f.round_number))];
  const canGenerate = current.mode === "Team" && current.fixtures === 0;
  const today = new Date().toISOString().slice(0, 10);

  const href = (s: string) =>
    `/admin/fixtures?game=${current.id}${s !== "All" ? `&status=${s}` : ""}`;

  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">Admin / Fixtures</p>
        <h1 className="mt-1 text-2xl font-bold">Fixture Management</h1>
      </header>

      <main className="space-y-6 p-8">
        <div className="flex flex-wrap gap-2">
          {games.map((g) => (
            <Link key={g.id} href={`/admin/fixtures?game=${g.id}`}
              className={`rounded-full border px-3 py-1 text-sm font-medium ${
                g.id === current.id ? "border-[#0B1530] bg-[#0B1530] text-white"
                : "border-gray-200 bg-white text-[#64748B] hover:text-[#0B1530]"}`}>
              {g.name} <span className="tabular-nums opacity-70">({g.fixtures})</span>
            </Link>
          ))}
        </div>

        {canGenerate && <FixtureGenerator gameId={current.id} teams={teams} defaultDate={today} />}

        {!canGenerate && current.fixtures > 0 && (
          <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-[#64748B] shadow-sm">
            {current.name} already has {current.fixtures} fixtures. Generating again is blocked so scheduled and completed fixtures are never duplicated or overwritten.
          </p>
        )}
        {!canGenerate && current.fixtures === 0 && (
          <p className="rounded-xl border border-dashed border-gray-300 bg-white p-4 text-sm text-[#64748B]">
            Automatic generation is available for team games. {current.name} is an {current.mode.toLowerCase()} game, which comes later.
          </p>
        )}

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Existing fixtures</h2>
            <div className="flex flex-wrap gap-2">
              {statuses.map((s) => (
                <Link key={s} href={href(s)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    status === s ? "border-[#0B1530] bg-[#0B1530] text-white"
                    : "border-gray-200 bg-white text-[#64748B] hover:text-[#0B1530]"}`}>
                  {s}
                </Link>
              ))}
            </div>
          </div>

          {list.length ? (
            <div className="space-y-6">
              {rounds.map((r) => (
                <div key={r}>
                  <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#64748B]">Round {r}</h3>
                  <div className="space-y-3">
                    {list.filter((f) => f.round_number === r).map((f) => (
                      <FixtureAdminRow
                        key={`${f.id}-${f.status}-${f.date_iso}-${f.time_iso}-${f.venue}`}
                        id={f.id} a={f.a} b={f.b} status={f.status}
                        scoreA={f.score_a} scoreB={f.score_b} venue={f.venue}
                        whenLabel={f.when_label} date={f.date_iso ?? ""} time={f.time_iso ?? ""}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">
              No fixtures match this filter.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
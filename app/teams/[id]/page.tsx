import Link from "next/link";
import { notFound } from "next/navigation";
import FixtureRowItem from "@/components/FixtureRowItem";
import {
  isUuid, getTeam, getTeamPlayers, getTeamFixtures, getTeamGames, getOverallStandings,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

const tabs = [["overview", "Overview"], ["players", "Players"], ["fixtures", "Fixtures"], ["results", "Results"]] as const;

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">
      {text}
    </div>
  );
}
function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-xl font-semibold">{children}</h2>;
}

export default async function TeamPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab = "overview" } = await searchParams;
  if (!isUuid(id)) notFound();

  const team = await getTeam(id);
  if (!team) notFound();

  const [players, fixtures, games, standings] = await Promise.all([
    getTeamPlayers(id), getTeamFixtures(id), getTeamGames(id), getOverallStandings(team.championship_id),
  ]);

  const idx = standings.findIndex((s) => s.id === id);
  const me = standings[idx];
  const rank = idx + 1;
  const first = standings[0];
  const gap = me && first ? first.points - me.points : 0;

  const upcoming = fixtures.filter((f) => f.status === "Scheduled" || f.status === "Live");
  const done = fixtures.filter((f) => f.status === "Completed").reverse();
  const next = upcoming[0];

  const result = (f: (typeof fixtures)[number]) => {
    const mine = f.a === team.name ? f.a_won : f.b_won;
    const theirs = f.a === team.name ? f.b_won : f.a_won;
    return mine ? "Win" : theirs ? "Loss" : "Draw";
  };
  const badge = (r: string) =>
    r === "Win" ? "bg-green-100 text-green-700" : r === "Loss" ? "bg-red-100 text-red-600" : "bg-gray-100 text-gray-600";

  const list = (items: typeof fixtures, empty: string) =>
    items.length ? (
      <div className="space-y-3">{items.map((f) => <FixtureRowItem key={f.id} f={f} />)}</div>
    ) : <Empty text={empty} />;

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <nav className="text-sm text-[#64748B]">
        <Link href="/" className="hover:underline">Home</Link> /{" "}
        <Link href="/teams" className="hover:underline">Teams</Link> / {team.name}
      </nav>

      <section className="mt-4 rounded-xl bg-[#0B1530] p-8 text-white">
        <div className="flex flex-wrap items-center gap-6">
          <span className="flex h-20 w-20 items-center justify-center rounded-xl text-4xl font-bold text-white"
            style={{ background: team.color, outline: "2px solid rgba(255,255,255,0.4)" }}>
            {team.name[0]}
          </span>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-bold">{team.name}</h1>
              <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">Rank {rank}</span>
            </div>
            <p className="mt-1 text-slate-300">
              {players.length} {players.length === 1 ? "player" : "players"}
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 text-sm tabular-nums">
          {[["Played", me?.played ?? 0], ["Wins", me?.wins ?? 0], ["Losses", me?.losses ?? 0], ["Points", me?.points ?? 0]].map(([k, v]) => (
            <span key={k as string} className="rounded-lg bg-white/10 px-3 py-1.5">{k} {v}</span>
          ))}
        </div>
      </section>

      <div className="mt-6 flex gap-6 overflow-x-auto border-b border-gray-200">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`/teams/${id}?tab=${k}`}
            className={`whitespace-nowrap border-b-2 pb-3 text-sm font-medium ${
              tab === k ? "border-[#0B1530] text-[#0B1530]" : "border-transparent text-[#64748B] hover:text-[#0B1530]"}`}>
            {label}
          </Link>
        ))}
      </div>

      <div className="mt-8">
        {tab === "overview" && (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-2">
              <section><H>Next fixture</H>{next ? <FixtureRowItem f={next} /> : <Empty text="No upcoming fixtures." />}</section>
              <section><H>Upcoming fixtures</H>{list(upcoming.slice(1, 4), "No further fixtures scheduled.")}</section>
              <section>
                <H>Recent results</H>
                {done.length ? (
                  <div className="space-y-3">
                    {done.slice(0, 4).map((f) => (
                      <div key={f.id} className="flex items-center gap-3">
                        <span className={`w-14 rounded-full px-2.5 py-0.5 text-center text-xs font-semibold ${badge(result(f))}`}>
                          {result(f)}
                        </span>
                        <div className="flex-1"><FixtureRowItem f={f} /></div>
                      </div>
                    ))}
                  </div>
                ) : <Empty text="No results yet." />}
              </section>
              <section>
                <H>Games entered</H>
                {games.length ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {games.map((g) => (
                      <Link key={g.id} href={`/games/${g.id}`}
                        className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-[#0B1530]">
                        <p className="font-semibold">{g.name}</p>
                        <p className="text-sm tabular-nums text-[#64748B]">{g.played} played · {g.wins} wins · {g.points} pts</p>
                      </Link>
                    ))}
                  </div>
                ) : <Empty text="Not entered in any game yet." />}
              </section>
            </div>

            <div className="space-y-6">
              <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold">Overall standing</h3>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                  Rank {rank} <span className="text-base font-normal text-[#64748B]">of {standings.length}</span>
                </p>
                <p className="mt-1 text-sm tabular-nums text-[#64748B]">
                  {me?.points ?? 0} points{rank > 1 ? ` · ${gap} behind first place` : " · leading"}
                </p>
              </section>
              <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Squad</h3>
                  <Link href={`/teams/${id}?tab=players`} className="text-sm font-medium text-blue-600">View all →</Link>
                </div>
                {players.length ? (
                  <ul className="mt-3 divide-y divide-gray-100 text-sm">
                    {players.slice(0, 8).map((p) => <li key={p.id} className="py-2">{p.name}</li>)}
                  </ul>
                ) : <p className="mt-3 text-sm text-[#64748B]">No players registered.</p>}
              </section>
            </div>
          </div>
        )}

        {tab === "players" && (
          players.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {players.map((p) => (
                <div key={p.id} className="rounded-xl border border-gray-200 bg-white p-5 text-center shadow-sm">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white"
                    style={{ background: team.color }}>
                    {p.name[0]}
                  </span>
                  <p className="mt-3 font-semibold">{p.name}</p>
                </div>
              ))}
            </div>
          ) : <Empty text="No players registered yet." />
        )}

        {tab === "fixtures" && list(upcoming, "No upcoming fixtures.")}
        {tab === "results" && list(done, "No results yet.")}
      </div>
    </main>
  );
}
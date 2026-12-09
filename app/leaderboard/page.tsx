import Link from "next/link";
import StandingsTable from "@/components/StandingsTable";
import {
  isUuid, getChampionship, getGames, getOverallStandings, getGameStandings,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

const tabs = [["overall", "Overall Teams"], ["game", "By Game"], ["individual", "Individual"]] as const;

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">
      {text}
    </div>
  );
}

export default async function LeaderboardPage({
  searchParams,
}: { searchParams: Promise<{ tab?: string; game?: string }> }) {
  const { tab = "overall", game } = await searchParams;
  const c = await getChampionship();
  if (!c) return <main className="mx-auto max-w-7xl p-10">No published championship yet.</main>;

  const [overall, games] = await Promise.all([getOverallStandings(c.id), getGames(c.id)]);

  const selected = (game && isUuid(game) && games.find((g) => g.id === game)) || games[0];
  const gameRows = tab === "game" && selected ? await getGameStandings(selected.id) : [];
  const indivGames = games.filter((g) => g.mode !== "Team");
  const indivRows = tab === "individual"
    ? await Promise.all(indivGames.map(async (g) => ({ g, rows: await getGameStandings(g.id) })))
    : [];

  const [first, second, third] = overall;
  const podium = [second, first, third].filter(Boolean);
  const started = overall.some((t) => t.played > 0);

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <nav className="text-sm text-[#64748B]">
        <Link href="/" className="hover:underline">Home</Link> / Leaderboard
      </nav>
      <h1 className="mt-3 text-3xl font-bold">Leaderboard</h1>
      <p className="mt-1 text-[#64748B]">Overall team standings and game-wise rankings for {c.name}</p>

      <div className="mt-6 flex gap-6 border-b border-gray-200">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`/leaderboard?tab=${k}`}
            className={`border-b-2 pb-3 text-sm font-medium ${
              tab === k ? "border-[#0B1530] text-[#0B1530]" : "border-transparent text-[#64748B] hover:text-[#0B1530]"}`}>
            {label}
          </Link>
        ))}
      </div>

      <div className="mt-8">
        {tab === "overall" && (
          <>
            {started && podium.length >= 3 && (
              <div className="mb-10 grid grid-cols-3 items-end gap-4">
                {podium.map((t) => {
                  const rank = overall.indexOf(t) + 1;
                  const lead = rank === 1;
                  return (
                    <div key={t.id}
                      className={`rounded-xl p-6 text-center shadow-sm ${
                        lead ? "bg-[#0B1530] pb-10 pt-10 text-white" : "border border-gray-200 bg-white"}`}>
                      <p className={`text-xs font-semibold uppercase ${lead ? "text-amber-300" : "text-[#64748B]"}`}>
                        Rank {rank}{lead ? " · Leader" : ""}
                      </p>
                      <span className="mx-auto mt-3 flex h-14 w-14 items-center justify-center rounded-xl text-xl font-bold text-white"
                        style={{ background: t.color ?? "#0B1530", outline: lead ? "2px solid white" : "none" }}>
                        {t.name[0]}
                      </span>
                      <p className="mt-3 text-lg font-bold">{t.name}</p>
                      <p className={`text-sm tabular-nums ${lead ? "text-slate-300" : "text-[#64748B]"}`}>{t.wins} wins</p>
                      <p className="mt-2 text-3xl font-bold tabular-nums">{t.points} pts</p>
                    </div>
                  );
                })}
              </div>
            )}
            <h2 className="mb-3 text-xl font-semibold">Full standings</h2>
            {overall.length ? <StandingsTable rows={overall} full /> : <Empty text="No teams yet." />}
            <p className="mt-3 text-xs text-[#64748B]">
              Individual rankings are shown separately and do not count towards the overall team ranking.
            </p>
          </>
        )}

        {tab === "game" && (
          games.length ? (
            <>
              <div className="mb-4 flex flex-wrap gap-2">
                {games.map((g) => (
                  <Link key={g.id} href={`/leaderboard?tab=game&game=${g.id}`}
                    className={`rounded-full border px-3 py-1 text-sm font-medium ${
                      selected?.id === g.id ? "border-[#0B1530] bg-[#0B1530] text-white"
                      : "border-gray-200 bg-white text-[#64748B] hover:text-[#0B1530]"}`}>
                    {g.name}
                  </Link>
                ))}
              </div>
              {gameRows.length ? <StandingsTable rows={gameRows} full /> : <Empty text="No entries registered for this game yet." />}
            </>
          ) : <Empty text="No games yet." />
        )}

        {tab === "individual" && (
          indivRows.length ? (
            <div className="space-y-8">
              {indivRows.map(({ g, rows }) => (
                <section key={g.id}>
                  <h2 className="mb-3 text-xl font-semibold">{g.name}</h2>
                  {rows.length ? <StandingsTable rows={rows} full /> : <Empty text="No players registered yet." />}
                </section>
              ))}
            </div>
          ) : <Empty text="No individual games yet." />
        )}
      </div>
    </main>
  );
}
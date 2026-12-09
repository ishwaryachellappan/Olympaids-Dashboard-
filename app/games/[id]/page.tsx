import Link from "next/link";
import { notFound } from "next/navigation";
import AutoRefresh from "@/components/AutoRefresh";
import StatusBadge from "@/components/StatusBadge";
import FixtureRowItem from "@/components/FixtureRowItem";
import StandingsTable from "@/components/StandingsTable";
import { sportIcons } from "@/lib/icons";
import {
  isUuid, getGame, getGameFixtures, getGameStandings, getGameEvents,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

const tabs = [
  ["overview", "Overview"], ["fixtures", "Fixtures"], ["live", "Live Scores"],
  ["results", "Results"], ["standings", "Standings"], ["participants", "Participants"],
] as const;

const formatLabel: Record<string, string> = {
  RoundRobin: "Round Robin", Knockout: "Knockout",
  GroupStage: "Group Stage", Manual: "Manual",
};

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

export default async function GameDetails({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab = "overview" } = await searchParams;
  if (!isUuid(id)) notFound();

  const game = await getGame(id);
  if (!game) notFound();

  const [fixtures, standings, events] = await Promise.all([
    getGameFixtures(id), getGameStandings(id), getGameEvents(id),
  ]);

  const live = fixtures.filter((f) => f.status === "Live");
  const upcoming = fixtures.filter((f) => f.status === "Scheduled");
  const done = fixtures.filter((f) => f.status === "Completed");
  const pct = game.total_fixtures ? Math.round((game.done_fixtures / game.total_fixtures) * 100) : 0;
  const badge = game.status === "Live" ? "Live" : game.status === "Completed" ? "Completed" : "Scheduled";
  const unit = game.mode === "Team" ? "Teams" : game.mode === "Pairs" ? "Pairs" : "Players";

  const list = (items: typeof fixtures, empty: string) =>
    items.length ? (
      <div className="space-y-3">{items.map((f) => <FixtureRowItem key={f.id} f={f} />)}</div>
    ) : <Empty text={empty} />;

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      {game.status === "Live" && <AutoRefresh seconds={15} />}

      <nav className="text-sm text-[#64748B]">
        <Link href="/" className="hover:underline">Home</Link> /{" "}
        <Link href="/games" className="hover:underline">Games</Link> / {game.name}
      </nav>

      {/* Banner */}
      <section className="mt-4 flex flex-col gap-6 rounded-xl bg-[#0B1530] p-8 text-white md:flex-row md:items-center">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-white/10 text-5xl">
          {sportIcons[game.sport] ?? "🏅"}
        </div>
        <div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-300">{game.sport}</span>
            <StatusBadge status={badge} label={game.status === "Upcoming" ? "Upcoming" : undefined} />
          </div>
          <h1 className="mt-2 text-4xl font-bold">{game.name}</h1>
          {game.description && <p className="mt-2 text-slate-300">{game.description}</p>}
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            {[`${game.entries} ${unit}`, formatLabel[game.format] ?? game.format, `${game.total_fixtures} fixtures`].map((c) => (
              <span key={c} className="rounded-lg bg-white/10 px-3 py-1.5">{c}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-6 flex gap-6 overflow-x-auto border-b border-gray-200">
        {tabs.map(([key, label]) => (
          <Link
            key={key}
            href={`/games/${id}?tab=${key}`}
            className={`whitespace-nowrap border-b-2 pb-3 text-sm font-medium ${
              tab === key ? "border-[#0B1530] text-[#0B1530]" : "border-transparent text-[#64748B] hover:text-[#0B1530]"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="mt-8">
        {tab === "overview" && (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-2">
              <section>
                <H>Events in this game</H>
                {events.length ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {events.map((e) => (
                      <div key={e.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <p className="font-semibold">{e.name}</p>
                        <p className="text-sm text-[#64748B]">
                          {e.entry_type}{e.best_of ? ` · Best of ${e.best_of}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : <Empty text="No events configured." />}
              </section>
              <section><H>Live now</H>{list(live, "No matches are live right now.")}</section>
              <section><H>Upcoming fixtures</H>{list(upcoming.slice(0, 3), "No upcoming fixtures.")}</section>
              <section><H>Recent results</H>{list(done.slice(-3).reverse(), "No completed fixtures yet.")}</section>
            </div>

            <div className="space-y-6">
              <section>
                <H>Current standings</H>
                {standings.length ? <StandingsTable rows={standings} limit={5} /> : <Empty text="No entries yet." />}
                <Link href={`/games/${id}?tab=standings`} className="mt-2 inline-block text-sm font-medium text-blue-600">
                  View full standings →
                </Link>
              </section>
              <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Tournament progress</h3>
                  <span className="text-sm tabular-nums text-[#64748B]">{pct}%</span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-gray-100">
                  <div className="h-2 rounded-full bg-[#0B1530]" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-sm text-[#64748B]">
                  {game.done_fixtures} of {game.total_fixtures} fixtures completed
                </p>
              </section>
            </div>
          </div>
        )}

        {tab === "fixtures" && (
          fixtures.length ? (
            <div className="space-y-8">
              {[...new Set(fixtures.map((f) => f.round_number))].map((r) => (
                <section key={r}>
                  <H>Round {r}</H>
                  {list(fixtures.filter((f) => f.round_number === r), "")}
                </section>
              ))}
            </div>
          ) : <Empty text="No fixtures scheduled yet." />
        )}

        {tab === "live" && list(live, "No matches are live right now.")}
        {tab === "results" && list([...done].reverse(), "No completed fixtures yet.")}

        {tab === "standings" && (
          standings.length ? <StandingsTable rows={standings} full /> : <Empty text="No entries yet." />
        )}

        {tab === "participants" && (
          standings.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {standings.map((t) => (
                <div key={t.id} className="rounded-xl border border-gray-200 bg-white p-5 text-center shadow-sm">
                  <span
                    className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl text-xl font-bold text-white"
                    style={{ background: t.color ?? "#0B1530" }}
                  >
                    {t.name[0]}
                  </span>
                  <p className="mt-3 font-semibold">{t.name}</p>
                </div>
              ))}
            </div>
          ) : <Empty text="No participants registered yet." />
        )}
      </div>
    </main>
  );
}
import Link from "next/link";
import { notFound } from "next/navigation";
import AutoRefresh from "@/components/AutoRefresh";
import StatusBadge from "@/components/StatusBadge";
import CopyLink from "@/components/CopyLink";
import MatchCard from "@/components/MatchCard";
import FixtureRowItem from "@/components/FixtureRowItem";
import { isUuid, getFixture, getFixtureMatches, getRoundFixtures } from "@/lib/queries";

export const dynamic = "force-dynamic";

function Logo({ name, color }: { name: string; color: string | null }) {
  return (
    <span
      className="flex h-14 w-14 items-center justify-center rounded-xl text-2xl font-bold text-white"
      style={{ background: color ?? "#0B1530" }}
    >
      {name[0]}
    </span>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-gray-100 py-2 text-sm last:border-0">
      <span className="text-[#64748B]">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}

export default async function FixturePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const f = await getFixture(id);
  if (!f) notFound();

  const [matches, more] = await Promise.all([
    getFixtureMatches(id),
    getRoundFixtures(f.game_id, f.round_number, id),
  ]);

  const status = (["Live", "Completed"].includes(f.status) ? f.status : "Scheduled") as
    "Live" | "Scheduled" | "Completed";
  const showScore = f.status === "Live" || f.status === "Completed";
  const liveMatch = matches.find((m) => m.status === "Live");

  let summary = "This fixture has not started yet.";
  if (f.status === "Live") {
    summary =
      f.score_a === f.score_b
        ? `Tied ${f.score_a} to ${f.score_b} so far.`
        : `${f.score_a > f.score_b ? f.a : f.b} lead ${Math.max(f.score_a, f.score_b)} to ${Math.min(f.score_a, f.score_b)}.`;
  } else if (f.status === "Completed") {
    summary = f.a_won
      ? `${f.a} won ${f.score_a} to ${f.score_b}.`
      : f.b_won
      ? `${f.b} won ${f.score_b} to ${f.score_a}.`
      : `The fixture ended in a draw, ${f.score_a} to ${f.score_b}.`;
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      {f.status === "Live" && <AutoRefresh seconds={15} />}

      <nav className="text-sm text-[#64748B]">
        <Link href="/" className="hover:underline">Home</Link> /{" "}
        <Link href="/fixtures" className="hover:underline">Fixtures</Link> /{" "}
        <Link href={`/games/${f.game_id}`} className="hover:underline">{f.game}</Link> / {f.a} vs {f.b}
      </nav>

      {/* Scoreboard */}
      <section className="mt-4 rounded-xl bg-[#0B1530] p-8 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <StatusBadge status={status} />
            <span>Round {f.round_number} · {f.game}</span>
          </div>
          <CopyLink />
        </div>

        <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="flex items-center gap-4">
            <Logo name={f.a} color={f.a_color} />
            <span className="text-2xl font-bold">{f.a}</span>
          </div>
          <div className="text-center">
            {showScore ? (
              <p className="text-6xl font-bold tabular-nums">{f.score_a} : {f.score_b}</p>
            ) : (
              <p className="text-2xl font-semibold text-slate-300">vs</p>
            )}
            {liveMatch && <p className="mt-1 text-sm text-slate-300">{liveMatch.event} underway</p>}
          </div>
          <div className="flex items-center justify-end gap-4">
            <span className="text-2xl font-bold">{f.b}</span>
            <Logo name={f.b} color={f.b_color} />
          </div>
        </div>

        <p className="mt-8 text-sm text-slate-300">
          {f.date_label} · {f.time_label}{f.venue ? ` · ${f.venue}` : ""}
        </p>
      </section>

      {/* Matches */}
      <h2 className="mb-3 mt-10 text-xl font-semibold">Matches in this fixture</h2>
      {matches.length ? (
        <div className="space-y-4">
          {matches.map((m) => <MatchCard key={m.id} m={m} aTeam={f.a} bTeam={f.b} />)}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">
          Match line-ups have not been published yet.
        </div>
      )}

      {/* Summary + details */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold">Result summary</h3>
            <p className="mt-2 text-sm text-[#64748B]">{summary}</p>
          </section>
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold">Points awarded</h3>
            <p className="mt-2 text-sm text-[#64748B]">
              Points are awarded when both matches are completed. A fixture win earns {f.win_points} points.
            </p>
          </section>
        </div>
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-2 font-semibold">Fixture details</h3>
          <Row k="Game" v={f.game} />
          <Row k="Round" v={f.round_number} />
          <Row k="Date" v={<span className="tabular-nums">{f.date_label}</span>} />
          <Row k="Time" v={<span className="tabular-nums">{f.time_label}</span>} />
          <Row k="Venue" v={f.venue ?? "To be announced"} />
          <Row k="Status" v={<StatusBadge status={status} />} />
        </section>
      </div>

      {/* More */}
      {more.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-semibold">More fixtures in Round {f.round_number}</h2>
          <div className="space-y-3">
            {more.map((x) => <FixtureRowItem key={x.id} f={x} />)}
          </div>
        </section>
      )}
    </main>
  );
}
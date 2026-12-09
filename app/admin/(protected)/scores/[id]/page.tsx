import Link from "next/link";
import { notFound } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import ScoreEntry from "@/components/ScoreEntry";
import { requireAdmin } from "@/lib/session";
import { isUuid } from "@/lib/queries";
import { getScoringFixture, getScoringMatches, getScoreHistory } from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

const fmt = (v: { games?: { a: number; b: number }[] } | null) =>
  v?.games?.length ? v.games.map((g) => `${g.a}–${g.b}`).join(", ") : "no score";

export default async function ScorePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const f = await getScoringFixture(id);
  if (!f) notFound();
  const [matches, history] = await Promise.all([getScoringMatches(id), getScoreHistory(id)]);

  const status = (["Live", "Completed"].includes(f.status) ? f.status : "Scheduled") as
    "Live" | "Completed" | "Scheduled";
  const blocked = ["Cancelled", "Postponed"].includes(f.status);

  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">
          <Link href="/admin/dashboard" className="hover:underline">Admin</Link> /{" "}
          <Link href="/admin/scores" className="hover:underline">Live Scoring</Link> / {f.a} vs {f.b}
        </p>
        <h1 className="mt-1 text-2xl font-bold">Live Scoring</h1>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 p-8">
        <section className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs text-[#64748B]">Round {f.round_number} · {f.game} · {f.venue ?? "Venue TBA"}</p>
            <p className="mt-1 text-xl font-bold">
              {f.a} vs {f.b}
              <span className="ml-3 rounded-lg bg-[#F5F7FB] px-3 py-1 tabular-nums">{f.score_a} : {f.score_b}</span>
            </p>
            <p className="mt-1 text-xs text-[#64748B]">{f.when_label}</p>
          </div>
          {blocked
            ? <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">{f.status}</span>
            : <StatusBadge status={status} />}
        </section>

        {blocked && (
          <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
            This fixture is {f.status.toLowerCase()}, so scores cannot be entered. Reschedule it first.
          </p>
        )}

        {matches.map((m) => (
          <ScoreEntry
            key={m.id + m.status + JSON.stringify(m.score_data)}
            matchId={m.id} number={m.match_number} event={m.event}
            aTeam={f.a} bTeam={f.b}
            aNames={[m.a1, m.a2].filter(Boolean) as string[]}
            bNames={[m.b1, m.b2].filter(Boolean) as string[]}
            games={m.score_data?.games ?? []} status={m.status} winnerSide={m.winner_side}
          />
        ))}
        {!matches.length && (
          <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">
            No matches have been set up for this fixture yet.
          </p>
        )}

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">Score history</h2>
          {history.length ? (
            <ul className="space-y-3 text-sm">
              {history.map((h) => (
                <li key={h.id} className="border-l-2 border-[#0B1530] pl-3">
                  <p className="font-medium">
                    Match {h.match_number} · {h.action === "score.correct" ? "Correction" : "Update"}:{" "}
                    <span className="tabular-nums text-[#64748B]">{fmt(h.old_value)}</span> →{" "}
                    <span className="tabular-nums">{fmt(h.new_value)}</span>
                  </p>
                  {h.reason && <p className="text-xs text-[#64748B]">Reason: {h.reason}</p>}
                  <p className="text-xs text-[#64748B]">{h.when_label} · by {h.admin}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-[#64748B]">No changes recorded yet.</p>}
        </section>
      </main>
    </div>
  );
}
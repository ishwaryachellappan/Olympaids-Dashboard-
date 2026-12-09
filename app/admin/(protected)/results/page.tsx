import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import {
  getAdminChampionship, getResultFixtures, getResultMatches, getRecentCorrections,
} from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

export default async function ResultsAdmin() {
  await requireAdmin();
  const c = await getAdminChampionship();
  if (!c) return <main className="p-8 text-[#64748B]">Create a championship first.</main>;

  const [fixtures, matches, corrections] = await Promise.all([
    getResultFixtures(c.id), getResultMatches(c.id), getRecentCorrections(c.id),
  ]);

  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">Admin / Results</p>
        <h1 className="mt-1 text-2xl font-bold">Results</h1>
      </header>

      <main className="grid gap-6 p-8 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <p className="text-sm text-[#64748B]">
            {fixtures.length} completed fixtures. Standings update automatically from these results.
          </p>
          {fixtures.length ? fixtures.map((f) => (
            <section key={f.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-bold">
                    <span className={f.a_won ? "text-green-700" : ""}>{f.a}</span>{" "}
                    <span className="tabular-nums">{f.score_a} : {f.score_b}</span>{" "}
                    <span className={f.b_won ? "text-green-700" : ""}>{f.b}</span>
                    {!f.a_won && !f.b_won && <span className="ml-2 text-sm font-normal text-[#64748B]">Draw</span>}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {f.game} · {f.when_label}
                    {f.corrections > 0 && ` · ${f.corrections} correction${f.corrections > 1 ? "s" : ""}`}
                  </p>
                </div>
                <Link href={`/admin/scores/${f.id}`}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:border-[#0B1530]">
                  Review / Correct
                </Link>
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {matches.filter((m) => m.fixture_id === f.id).map((m) => (
                  <li key={m.match_number} className="flex justify-between rounded-lg bg-[#F5F7FB] px-3 py-2">
                    <span className="font-medium">{m.event ?? `Match ${m.match_number}`}</span>
                    <span className="tabular-nums text-[#64748B]">
                      {(m.score_data?.games ?? []).map((g) => `${g.a}–${g.b}`).join(", ")}
                      {m.winner_side && (
                        <b className="ml-3 text-[#172033]">Winner: {m.winner_side === "A" ? f.a : f.b}</b>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )) : (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">
              No completed fixtures yet.
            </p>
          )}
        </div>

        <section className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">Recent corrections</h2>
          {corrections.length ? (
            <ul className="space-y-3 text-sm">
              {corrections.map((x) => (
                <li key={x.id} className="border-l-2 border-[#0B1530] pl-3">
                  <Link href={`/admin/scores/${x.fixture_id}`} className="font-medium hover:underline">
                    {x.fixture} · Match {x.match_number}
                  </Link>
                  {x.reason && <p className="text-xs text-[#64748B]">Reason: {x.reason}</p>}
                  <p className="text-xs text-[#64748B]">{x.when_label} · by {x.admin}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-[#64748B]">No corrections have been made.</p>}
        </section>
      </main>
    </div>
  );
}
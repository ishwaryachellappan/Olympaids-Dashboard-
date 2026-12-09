import Link from "next/link";
import FixtureRowItem from "@/components/FixtureRowItem";
import { getChampionship, getAllFixtures, getSports } from "@/lib/queries";

export const dynamic = "force-dynamic";

const statuses = ["All", "Live", "Scheduled", "Completed", "Postponed", "Cancelled"];

export default async function FixturesPage({
  searchParams,
}: { searchParams: Promise<{ status?: string; sport?: string }> }) {
  const { status = "All", sport = "All" } = await searchParams;
  const c = await getChampionship();
  if (!c) return <main className="mx-auto max-w-7xl p-10">No published championship yet.</main>;

  const [all, sports] = await Promise.all([getAllFixtures(c.id), getSports(c.id)]);
  const list = all.filter(
    (f) => (status === "All" || f.status === status) && (sport === "All" || f.sport === sport)
  );

  const href = (s: string) => {
    const p = new URLSearchParams();
    if (sport !== "All") p.set("sport", sport);
    if (s !== "All") p.set("status", s);
    const qs = p.toString();
    return qs ? `/fixtures?${qs}` : "/fixtures";
  };

  const days = [...new Set(list.map((f) => f.date_label ?? "Date to be announced"))];

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <nav className="text-sm text-[#64748B]">
        <Link href="/" className="hover:underline">Home</Link> / Fixtures
      </nav>
      <h1 className="mt-3 text-3xl font-bold">Fixtures</h1>
      <p className="mt-1 text-[#64748B]">The full schedule for {c.name}</p>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <form method="GET" className="flex flex-wrap items-center gap-3">
          <select name="sport" defaultValue={sport}
            className="rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm">
            <option value="All">All Sports</option>
            {sports.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
          </select>
          {status !== "All" && <input type="hidden" name="status" value={status} />}
          <button className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white">Apply</button>
          <span className="ml-auto text-sm tabular-nums text-[#64748B]">
            {list.length} {list.length === 1 ? "fixture" : "fixtures"}
          </span>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {statuses.map((s) => (
            <Link key={s} href={href(s)}
              className={`rounded-full border px-3 py-1 text-sm font-medium ${
                status === s ? "border-[#0B1530] bg-[#0B1530] text-white"
                : "border-gray-200 bg-white text-[#64748B] hover:text-[#0B1530]"}`}>
              {s}
            </Link>
          ))}
        </div>
      </div>

      {list.length ? (
        <div className="mt-6 space-y-8">
          {days.map((d) => (
            <section key={d}>
              <h2 className="mb-3 text-lg font-semibold">{d}</h2>
              <div className="space-y-3">
                {list.filter((f) => (f.date_label ?? "Date to be announced") === d)
                  .map((f) => <FixtureRowItem key={f.id} f={f} />)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-[#64748B]">
          No fixtures match your filters.
        </div>
      )}
    </main>
  );
}
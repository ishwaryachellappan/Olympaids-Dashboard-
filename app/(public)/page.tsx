import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import FixtureCard from "@/components/FixtureCard";
import { sportIcons } from "@/lib/icons";
import {
  getChampionship, getStats, getFixtures, getLeaderboard,
  getSports, getAnnouncements,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

function Section({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-semibold">{title}</h2>
        {href && <Link href={href} className="text-sm font-medium text-blue-600">View all →</Link>}
      </div>
      {children}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">
      {text}
    </div>
  );
}

export default async function Home() {
  const c = await getChampionship();
  if (!c) {
    return <main className="mx-auto max-w-7xl p-10"><Empty text="No published championship yet." /></main>;
  }

  const [stats, live, upcoming, completed, board, sports, notices] = await Promise.all([
    getStats(c.id),
    getFixtures(c.id, "Live", "ASC", 3),
    getFixtures(c.id, "Scheduled", "ASC", 4),
    getFixtures(c.id, "Completed", "DESC", 4),
    getLeaderboard(c.id, 5),
    getSports(c.id),
    getAnnouncements(c.id),
  ]);

  return (
    <main>
      <AutoRefresh seconds={15} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0B1530] text-white">
        <img
          src="/hero.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[#0B1530]/75" />
        <div className="relative mx-auto max-w-7xl px-6 py-28">
          
          <h1 className="text-5xl font-bold tracking-tight">{c.name}</h1>
          <p className="mt-3 text-lg text-slate-300">Compete. Celebrate. Win.</p>
          <Link
            href="/games"
            className="mt-8 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-[#0B1530] hover:scale-105 hover:bg-slate-100"
          >
            Explore Games
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6">
        {/* Stats */}
        <div className="relative z-10 -mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ["Sports", stats.sports], ["Games", stats.games],
            ["Teams", stats.teams], ["Participants", stats.participants],
          ].map(([label, value]) => (
            <div key={label as string} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-3xl font-bold tabular-nums">{value}</p>
              <p className="text-sm text-[#64748B]">{label}</p>
            </div>
          ))}
        </div>

        {/* Live */}
        <Section title="Live Now">
          {live.length ? (
            <div className="grid gap-4 md:grid-cols-3">
              {live.map((f) => <FixtureCard key={f.id} f={f} status="Live" />)}
            </div>
          ) : <Empty text="No matches are live right now." />}
        </Section>

        {/* Upcoming */}
        <Section title="Upcoming Fixtures" href="/fixtures">
          {upcoming.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {upcoming.map((f) => <FixtureCard key={f.id} f={f} status="Scheduled" />)}
            </div>
          ) : <Empty text="No upcoming fixtures." />}
        </Section>

        {/* Completed */}
        <Section title="Recently Completed" href="/results">
          {completed.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {completed.map((f) => <FixtureCard key={f.id} f={f} status="Completed" />)}
            </div>
          ) : <Empty text="No completed fixtures yet." />}
        </Section>

        {/* Leaderboard */}
        <Section title="Overall Leaderboard" href="/leaderboard">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-sm tabular-nums">
              <thead className="bg-[#0B1530] text-left text-white">
                <tr>
                  <th className="px-4 py-3">Rank</th><th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Played</th><th className="px-4 py-3">Wins</th>
                  <th className="px-4 py-3">Points</th>
                </tr>
              </thead>
              <tbody>
                {board.map((t, i) => (
                  <tr key={t.id} className={`border-t border-gray-100 ${i === 0 && t.played > 0 ? "bg-amber-50 font-semibold" : ""}`}>
                    <td className="px-4 py-3">{i + 1}</td>
                    <td className="px-4 py-3">
                      <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle" style={{ background: t.color }} />
                      {t.name}
                    </td>
                    <td className="px-4 py-3">{t.played}</td>
                    <td className="px-4 py-3">{t.wins}</td>
                    <td className="px-4 py-3">{t.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* Sports */}
        <Section title="Explore Sports" href="/games">
          {sports.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {sports.map((s) => (
                <Link key={s.name} href="/games" className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                  <div className="flex h-28 items-center justify-center bg-[#0B1530] text-5xl">
                    {sportIcons[s.name] ?? "🏅"}
                  </div>
                  <div className="p-4">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-sm text-[#64748B]">{s.games} {s.games === 1 ? "game" : "games"}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : <Empty text="No sports published yet." />}
        </Section>

        {/* Featured teams */}
        <Section title="Featured Teams" href="/teams">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {board.slice(0, 4).map((t) => (
              <div key={t.id} className="rounded-xl border border-gray-200 bg-white p-5 text-center shadow-sm">
                <span
                  className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl text-xl font-bold text-white"
                  style={{ background: t.color }}
                >
                  {t.name[0]}
                </span>
                <p className="mt-3 font-semibold">{t.name}</p>
                <p className="text-sm tabular-nums text-[#64748B]">{t.wins} wins · {t.points} pts</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Announcements */}
        <Section title="Announcements" href="/announcements">
          {notices.length ? (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
              {notices.map((n) => (
                <div key={n.id} className="p-4">
                  <p className="text-xs text-[#64748B]">{n.date_label}</p>
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-sm text-[#64748B]">{n.body}</p>
                </div>
              ))}
            </div>
          ) : <Empty text="No announcements." />}
        </Section>
      </div>
    </main>
  );
}
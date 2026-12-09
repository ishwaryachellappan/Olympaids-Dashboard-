import type { StandingRow } from "@/lib/queries";

export default function StandingsTable({
  rows, limit, full,
}: { rows: StandingRow[]; limit?: number; full?: boolean }) {
  const list = limit ? rows.slice(0, limit) : rows;
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <table className="w-full text-sm tabular-nums">
        <thead className="bg-[#0B1530] text-left text-white">
          <tr>
            <th className="px-4 py-3">Rank</th>
            <th className="px-4 py-3">Team</th>
            <th className="px-4 py-3">P</th>
            <th className="px-4 py-3">W</th>
            {full && <th className="px-4 py-3">D</th>}
            {full && <th className="px-4 py-3">L</th>}
            <th className="px-4 py-3">Pts</th>
          </tr>
        </thead>
        <tbody>
          {list.map((t, i) => (
            <tr key={t.id} className={`border-t border-gray-100 ${i === 0 && t.played > 0 ? "bg-amber-50 font-semibold" : ""}`}>
              <td className="px-4 py-3">{i + 1}</td>
              <td className="px-4 py-3">
                <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle" style={{ background: t.color ?? "#0B1530" }} />
                {t.name}
              </td>
              <td className="px-4 py-3">{t.played}</td>
              <td className="px-4 py-3">{t.wins}</td>
              {full && <td className="px-4 py-3">{t.draws}</td>}
              {full && <td className="px-4 py-3">{t.losses}</td>}
              <td className="px-4 py-3">{t.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
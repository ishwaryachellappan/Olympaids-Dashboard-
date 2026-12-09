import StatusBadge from "./StatusBadge";
import type { MatchRow } from "@/lib/queries";

const SLOTS = 3;

function Side({ names, align }: { names: (string | null)[]; align: "left" | "right" }) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      {names.filter(Boolean).map((n) => (
        <p key={n} className="font-semibold">{n}</p>
      ))}
    </div>
  );
}

export default function MatchCard({
  m, aTeam, bTeam,
}: { m: MatchRow; aTeam: string; bTeam: string }) {
  const games = m.score_data?.games ?? [];
  const played = games.filter((g) => !g.live);
  const wonA = played.filter((g) => g.a > g.b).length;
  const wonB = played.filter((g) => g.b > g.a).length;
  const status = (m.status === "Live" || m.status === "Completed" ? m.status : "Scheduled") as
    "Live" | "Scheduled" | "Completed";
  const winnerName = m.winner_side === "A" ? aTeam : m.winner_side === "B" ? bTeam : null;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">Match {m.match_number} · {m.event ?? "Match"}</h3>
        <StatusBadge status={status} />
      </div>

      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div>
          <p className="text-xs font-semibold uppercase text-[#64748B]">{aTeam}</p>
          <Side names={[m.a1, m.a2]} align="left" />
        </div>
        <span className="text-sm text-[#64748B]">vs</span>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase text-[#64748B]">{bTeam}</p>
          <Side names={[m.b1, m.b2]} align="right" />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {Array.from({ length: SLOTS }).map((_, i) => {
          const g = games[i];
          if (!g) {
            return (
              <div key={i} className="rounded-lg border border-dashed border-gray-200 bg-[#F5F7FB] p-3 text-center">
                <p className="text-xs font-semibold text-[#64748B]">GAME {i + 1}</p>
                <p className="mt-2 text-sm text-[#64748B]">Not started</p>
              </div>
            );
          }
          return (
            <div
              key={i}
              className={`rounded-lg border p-3 text-center ${
                g.live ? "border-[#0B1530] bg-white" : "border-gray-200 bg-[#F5F7FB]"
              }`}
            >
              <p className="text-xs font-semibold text-[#64748B]">
                GAME {i + 1}{g.live ? " · CURRENT" : ""}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                <span className={!g.live && g.a > g.b ? "text-green-700" : ""}>{g.a}</span>
                <span className="mx-1 text-[#64748B]">–</span>
                <span className={!g.live && g.b > g.a ? "text-green-700" : ""}>{g.b}</span>
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-[#64748B]">
        <span>
          Games won: {aTeam} <b className="tabular-nums text-[#172033]">{wonA}</b>, {bTeam}{" "}
          <b className="tabular-nums text-[#172033]">{wonB}</b>
        </span>
        {winnerName && <span className="font-semibold text-green-700">Winner: {winnerName}</span>}
      </div>
      <p className="mt-1 text-xs text-[#64748B]">Best of 3 games to 21 points</p>
    </div>
  );
}
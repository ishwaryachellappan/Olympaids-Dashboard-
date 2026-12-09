import Link from "next/link";
import StatusBadge from "./StatusBadge";
import { sportIcons } from "@/lib/icons";
import type { GameRow } from "@/lib/queries";

export default function GameCard({ g }: { g: GameRow }) {
  const badge =
    g.status === "Live" ? "Live" : g.status === "Completed" ? "Completed" : "Scheduled";
  const unit =
    g.mode === "Team" ? "Teams" : g.mode === "Pairs" ? "Pairs" : "Players";

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex h-28 items-center justify-center bg-[#0B1530] text-5xl">
        {sportIcons[g.sport] ?? "🏅"}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
            {g.sport}
          </span>
          <StatusBadge status={badge} label={g.status === "Upcoming" ? "Upcoming" : undefined} />
        </div>

        <h3 className="mt-2 text-lg font-bold text-[#172033]">{g.name}</h3>

        <div className="mt-3 min-h-[44px] text-sm text-[#64748B]">
          {g.fx_a && g.fx_b ? (
            <>
              <p className="font-medium text-[#172033]">
                {g.fx_a}{" "}
                {g.fx_status !== "Scheduled" ? (
                  <span className="tabular-nums">
                    {g.score_a} : {g.score_b}
                  </span>
                ) : (
                  "vs"
                )}{" "}
                {g.fx_b}
              </p>
              <p className="text-xs">
                {g.status === "Completed" ? "Final result · " : ""}
                {g.date_label} · {g.time_label}
                {g.venue ? ` · ${g.venue}` : ""}
              </p>
            </>
          ) : (
            <p>No fixtures scheduled yet</p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
          <span className="text-sm tabular-nums text-[#64748B]">
            {g.entries} {unit}
          </span>
          <Link
            href={`/games/${g.id}`}
            className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
import Link from "next/link";
import StatusBadge from "./StatusBadge";
import type { GameFixture } from "@/lib/queries";
export default function FixtureRowItem({ f }: { f: GameFixture & { game?: string } }) {
  const known = ["Live", "Scheduled", "Completed"].includes(f.status);
  const showScore = f.status === "Live" || f.status === "Completed";
  return (
    <Link
      href={`/fixtures/${f.id}`}
      className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-[#0B1530]"
    >
      <div>
        <div className="flex items-center gap-2">
          <span className={f.a_won ? "font-bold" : "font-medium"}>{f.a}</span>
          {showScore ? (
            <span className="font-bold tabular-nums">{f.score_a} : {f.score_b}</span>
          ) : (
            <span className="text-sm text-[#64748B]">vs</span>
          )}
          <span className={f.b_won ? "font-bold" : "font-medium"}>{f.b}</span>
        </div>
       <p className="mt-1 text-xs text-[#64748B]">
  {f.game ? `${f.game} · ` : ""}Round {f.round_number} · {f.date_label} · {f.time_label}
  {f.venue ? ` · ${f.venue}` : ""}
</p>
      </div>
      {known ? (
        <StatusBadge status={f.status as "Live" | "Scheduled" | "Completed"} />
      ) : (
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
          {f.status}
        </span>
      )}
    </Link>
  );
}
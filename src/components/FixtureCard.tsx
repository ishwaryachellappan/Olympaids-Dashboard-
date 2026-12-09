import Link from "next/link";
import StatusBadge from "./StatusBadge";
import type { FixtureRow } from "@/lib/queries";

function Team({ name, color, bold }: { name: string; color: string | null; bold?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
        style={{ background: color ?? "#0B1530" }}
      >
        {name[0]}
      </span>
      <span className={bold ? "font-bold" : "font-medium"}>{name}</span>
    </div>
  );
}

export default function FixtureCard({
  f, status,
}: { f: FixtureRow; status: "Live" | "Scheduled" | "Completed" }) {
  const showScore = status !== "Scheduled";
  return (
    <Link
      href={`/fixtures/${f.id}`}
      className="block rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-[#0B1530]"
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">{f.sport}</span>
        <StatusBadge status={status} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <Team name={f.a} color={f.a_color} bold={!!f.a_won} />
        {showScore ? (
          <span className="text-2xl font-bold tabular-nums">{f.score_a} : {f.score_b}</span>
        ) : (
          <span className="text-sm text-[#64748B]">vs</span>
        )}
        <Team name={f.b} color={f.b_color} bold={!!f.b_won} />
      </div>
      <p className="mt-4 text-xs text-[#64748B]">
        {f.date_label} · {f.time_label} · {f.venue}
      </p>
    </Link>
  );
}
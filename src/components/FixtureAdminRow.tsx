"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { rescheduleFixture, changeFixtureStatus } from "@/lib/fixture-actions";

type Props = {
  id: string; a: string; b: string; status: string;
  scoreA: number; scoreB: number; venue: string | null;
  whenLabel: string | null; date: string; time: string;
};

const badge: Record<string, string> = {
  Scheduled: "bg-blue-100 text-blue-600",
  Live: "bg-red-100 text-red-600",
  Completed: "bg-green-100 text-green-700",
  Postponed: "bg-amber-100 text-amber-700",
  Cancelled: "bg-gray-100 text-gray-600",
};

const input = "mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm";

export default function FixtureAdminRow(p: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<null | "reschedule" | "postpone" | "cancel">(null);
  const [d, setD] = useState(p.date);
  const [t, setT] = useState(p.time);
  const [v, setV] = useState(p.venue ?? "");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const protectedRow = p.status === "Live" || p.status === "Completed";
  const final = p.status === "Cancelled";
  const showScore = p.status === "Live" || p.status === "Completed";

  const run = () =>
    start(async () => {
      setErr(null);
      const r =
        mode === "reschedule"
          ? await rescheduleFixture(p.id, d, t, v, reason)
          : await changeFixtureStatus(p.id, mode === "postpone" ? "Postponed" : "Cancelled", reason);
      if (r.ok) { setMode(null); setReason(""); router.refresh(); }
      else setErr(r.error);
    });

  const btn = "rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:border-[#0B1530]";

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">
            {p.a} {showScore ? <span className="tabular-nums">{p.scoreA} : {p.scoreB}</span> : "vs"} {p.b}
          </p>
          <p className="text-xs text-[#64748B]">{p.whenLabel ?? "Date to be announced"}{p.venue ? ` · ${p.venue}` : ""}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge[p.status] ?? badge.Cancelled}`}>
            {p.status === "Live" ? "LIVE" : p.status}
          </span>
          {protectedRow && (
            <>
              <Link href={`/admin/scores/${p.id}`} className={btn}>Scores</Link>
              <span title="Result is protected" className="text-xs text-[#64748B]">🔒 Protected</span>
            </>
          )}
          {!protectedRow && !final && (
            <>
              <button className={btn} onClick={() => setMode(mode === "reschedule" ? null : "reschedule")}>Reschedule</button>
              {p.status === "Scheduled" && (
                <button className={btn} onClick={() => setMode(mode === "postpone" ? null : "postpone")}>Postpone</button>
              )}
              <button className={`${btn} text-red-600`} onClick={() => setMode(mode === "cancel" ? null : "cancel")}>Cancel</button>
            </>
          )}
        </div>
      </div>

      {mode && (
        <div className="mt-4 rounded-lg border border-[#0B1530] p-4">
          <p className="mb-3 font-semibold">
            {mode === "reschedule" ? `Reschedule: ${p.a} vs ${p.b}` : mode === "postpone" ? "Postpone this fixture" : "Cancel this fixture"}
          </p>
          {mode === "reschedule" && (
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-sm">New date<input type="date" value={d} onChange={(e) => setD(e.target.value)} className={input} /></label>
              <label className="text-sm">New time<input type="time" value={t} onChange={(e) => setT(e.target.value)} className={input} /></label>
              <label className="text-sm">Venue<input value={v} maxLength={100} onChange={(e) => setV(e.target.value)} className={input} /></label>
            </div>
          )}
          <label className="mt-3 block text-sm">Reason (required)
            <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={input} />
          </label>
          {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-[#64748B]">This change is recorded in the audit log</span>
            <div className="flex gap-2">
              <button className={btn} onClick={() => setMode(null)}>Close</button>
              <button disabled={pending || reason.trim().length < 5} onClick={run}
                className="rounded-lg bg-[#0B1530] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
                {pending ? "Saving…" : mode === "reschedule" ? "Save Changes" : mode === "postpone" ? "Postpone" : "Cancel Fixture"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
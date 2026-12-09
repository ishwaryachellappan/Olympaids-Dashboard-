"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import StatusBadge from "./StatusBadge";
import { saveGameScore, correctGameScore } from "@/lib/score-actions";
import { isGameComplete, validateGame, CAP, type Game } from "@/lib/badminton";

type Props = {
  matchId: string; number: number; event: string | null;
  aTeam: string; bTeam: string; aNames: string[]; bNames: string[];
  games: Game[]; status: string; winnerSide: string | null;
};

function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="text-center">
      <p className="mb-2 text-xs font-semibold uppercase text-[#64748B]">{label}</p>
      <div className="flex items-center justify-center gap-3">
        <button type="button" aria-label={`Subtract a point from ${label}`}
          onClick={() => onChange(Math.max(0, value - 1))}
          className="h-12 w-12 rounded-lg border border-gray-300 text-2xl font-bold hover:bg-gray-50">−</button>
        <span className="w-16 text-5xl font-bold tabular-nums">{value}</span>
        <button type="button" aria-label={`Add a point to ${label}`}
          onClick={() => onChange(Math.min(CAP, value + 1))}
          className="h-12 w-12 rounded-lg bg-[#0B1530] text-2xl font-bold text-white">+</button>
      </div>
    </div>
  );
}

export default function ScoreEntry(p: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const finished = p.status === "Completed";
  const completeCount = p.games.filter((g) => isGameComplete(g.a, g.b)).length;
  const currentIdx = finished ? -1 : completeCount;
  const wonA = p.games.filter((g) => isGameComplete(g.a, g.b) && g.a > g.b).length;
  const wonB = p.games.filter((g) => isGameComplete(g.a, g.b) && g.b > g.a).length;

  const [cur, setCur] = useState({ a: p.games[currentIdx]?.a ?? 0, b: p.games[currentIdx]?.b ?? 0 });
  const err = currentIdx >= 0 ? validateGame(cur.a, cur.b) : null;

  const [corr, setCorr] = useState({
    idx: 0, a: p.games[0]?.a ?? 0, b: p.games[0]?.b ?? 0, reason: "",
  });
  const corrErr = validateGame(corr.a, corr.b);

  const status = (["Live", "Completed"].includes(p.status) ? p.status : "Scheduled") as
    "Live" | "Completed" | "Scheduled";
  const winnerName = p.winnerSide === "A" ? p.aTeam : p.winnerSide === "B" ? p.bTeam : null;

  const submit = (fn: () => ReturnType<typeof saveGameScore>) =>
    start(async () => {
      setMsg(null);
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
      if (r.ok) router.refresh();
    });

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Match {p.number} · {p.event ?? "Match"}</h2>
        <StatusBadge status={status} />
      </div>
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-sm">
        <div><p className="text-xs font-semibold uppercase text-[#64748B]">{p.aTeam}</p>
          {p.aNames.map((n) => <p key={n} className="font-semibold">{n}</p>)}</div>
        <span className="text-[#64748B]">vs</span>
        <div className="text-right"><p className="text-xs font-semibold uppercase text-[#64748B]">{p.bTeam}</p>
          {p.bNames.map((n) => <p key={n} className="font-semibold">{n}</p>)}</div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => {
          const g = p.games[i];
          const done = i < completeCount;
          return (
            <div key={i} className={`rounded-lg border p-3 text-center ${
              i === currentIdx ? "border-[#0B1530]" : "border-gray-200 bg-[#F5F7FB]"}`}>
              <p className="text-xs font-semibold text-[#64748B]">
                GAME {i + 1}{i === currentIdx ? " · CURRENT" : ""}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {done && g ? `${g.a} – ${g.b}` : i === currentIdx ? `${cur.a} – ${cur.b}` : <span className="text-sm font-normal text-[#64748B]">Not started</span>}
              </p>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-sm text-[#64748B]">
        Games won: {p.aTeam} <b className="tabular-nums text-[#172033]">{wonA}</b>, {p.bTeam}{" "}
        <b className="tabular-nums text-[#172033]">{wonB}</b>
        {winnerName && <span className="ml-3 font-semibold text-green-700">Winner: {winnerName}</span>}
      </p>

      {currentIdx >= 0 && (
        <div className="mt-6 rounded-xl border-2 border-[#0B1530] p-5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <Stepper label={p.aTeam} value={cur.a} onChange={(n) => setCur({ ...cur, a: n })} />
            <span className="text-3xl font-bold text-[#64748B]">:</span>
            <Stepper label={p.bTeam} value={cur.b} onChange={(n) => setCur({ ...cur, b: n })} />
          </div>
          <p className="mt-4 text-center text-xs text-[#64748B]">
            Best of 3 games to 21 points. Win by 2, maximum 30.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
              err ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
              {err ?? (isGameComplete(cur.a, cur.b) ? "Valid. Saving completes this game" : "Score is valid")}
            </span>
            <button disabled={pending || !!err}
              onClick={() => submit(() => saveGameScore(p.matchId, currentIdx, cur.a, cur.b))}
              className="rounded-lg bg-[#0B1530] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {pending ? "Saving…" : "Save Score"}
            </button>
          </div>
        </div>
      )}

      {msg && (
        <p className={`mt-4 rounded-lg px-3 py-2 text-sm font-medium ${
          msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</p>
      )}

      {p.games.length > 0 && (
        <details className="mt-5 rounded-lg border border-gray-200 p-4">
          <summary className="cursor-pointer text-sm font-semibold">Correct a recorded score</summary>
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <label className="text-sm">Game
              <select value={corr.idx}
                onChange={(e) => { const i = Number(e.target.value);
                  setCorr({ ...corr, idx: i, a: p.games[i].a, b: p.games[i].b }); }}
                className="mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2">
                {p.games.map((g, i) => <option key={i} value={i}>Game {i + 1} ({g.a}–{g.b})</option>)}
              </select>
            </label>
            <label className="text-sm">{p.aTeam}
              <input type="number" min={0} max={CAP} value={corr.a}
                onChange={(e) => setCorr({ ...corr, a: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2" />
            </label>
            <label className="text-sm">{p.bTeam}
              <input type="number" min={0} max={CAP} value={corr.b}
                onChange={(e) => setCorr({ ...corr, b: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2" />
            </label>
          </div>
          <label className="mt-3 block text-sm">Reason (required)
            <textarea value={corr.reason} rows={2}
              onChange={(e) => setCorr({ ...corr, reason: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2" />
          </label>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-[#64748B]">{corrErr ?? "This change is recorded in the audit log"}</span>
            <button disabled={pending || !!corrErr || corr.reason.trim().length < 5}
              onClick={() => submit(() => correctGameScore(p.matchId, corr.idx, corr.a, corr.b, corr.reason))}
              className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Save Correction
            </button>
          </div>
        </details>
      )}
    </section>
  );
}
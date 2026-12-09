"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateGamePoints } from "@/lib/leaderboard-actions";
import type { GamePoints } from "@/lib/admin-queries";

const input = "mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm tabular-nums";

function Row({ g }: { g: GamePoints }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [f, setF] = useState({ w: g.win_points, d: g.draw_points, l: g.loss_points });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = f.w !== g.win_points || f.d !== g.draw_points || f.l !== g.loss_points;

  const save = () => start(async () => {
    const r = await updateGamePoints(g.id, f.w, f.d, f.l);
    setMsg({ ok: r.ok, text: r.ok ? r.message : r.error });
    if (r.ok) router.refresh();
  });

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="font-semibold">{g.name}</p>
      <div className="mt-2 grid grid-cols-3 gap-3">
        <label className="text-xs">Win<input type="number" min={0} max={10} value={f.w} onChange={(e) => setF({ ...f, w: Number(e.target.value) })} className={input} /></label>
        <label className="text-xs">Draw<input type="number" min={0} max={10} value={f.d} onChange={(e) => setF({ ...f, d: Number(e.target.value) })} className={input} /></label>
        <label className="text-xs">Loss<input type="number" min={0} max={10} value={f.l} onChange={(e) => setF({ ...f, l: Number(e.target.value) })} className={input} /></label>
      </div>
      {msg && <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-[#64748B]">Recorded in the audit log</span>
        <button disabled={pending || !changed} onClick={save}
          className="rounded-lg bg-[#0B1530] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
          {pending ? "Saving…" : "Save Points"}
        </button>
      </div>
    </div>
  );
}

export default function PointsForm({ games }: { games: GamePoints[] }) {
  return (
    <div className="space-y-3">
      {games.map((g) => <Row key={`${g.id}-${g.win_points}-${g.draw_points}-${g.loss_points}`} g={g} />)}
    </div>
  );
}
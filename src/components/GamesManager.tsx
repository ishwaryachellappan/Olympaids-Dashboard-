"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createGame, updateGame, createSport } from "@/lib/game-actions";
import type { GameAdminRow } from "@/lib/admin-queries";
import DeleteButton from "./DeleteButton";
import { deleteGame } from "@/lib/delete-actions";

const input = "mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm";
const FORMAT_LABEL: Record<string, string> = { RoundRobin: "Round Robin", Knockout: "Knockout", GroupStage: "Group Stage", Manual: "Manual" };
const STATUS_STYLE: Record<string, string> = {
  Published: "bg-green-100 text-green-700", Draft: "bg-gray-100 text-gray-600", Archived: "bg-amber-100 text-amber-700",
};

function Row({ g }: { g: GameAdminRow }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({
    name: g.name, desc: g.description ?? "", status: g.status,
    w: g.win_points, d: g.draw_points, l: g.loss_points,
  });
  const [err, setErr] = useState<string | null>(null);

  const save = () => start(async () => {
    setErr(null);
    const r = await updateGame(g.id, f.name, f.desc, f.status, f.w, f.d, f.l);
    if (r.ok) { setEdit(false); router.refresh(); } else setErr(r.error);
  });

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">{g.name}</p>
          <p className="text-xs text-[#64748B]">
            {g.sport} · {g.mode} · {FORMAT_LABEL[g.format] ?? g.format} · {g.events.join(", ") || "no events"} · {g.fixtures} fixtures
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[g.status]}`}>{g.status}</span>
          <button onClick={() => setEdit(!edit)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:border-[#0B1530]">
            {edit ? "Close" : "Edit"}
          </button>
        </div>
      </div>

      {edit && (
        <div className="mt-4 rounded-lg border border-[#0B1530] p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Game name<input value={f.name} maxLength={100} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} /></label>
            <label className="text-sm">Status
              <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={input}>
                <option>Draft</option><option>Published</option><option>Archived</option>
              </select>
            </label>
          </div>
          <label className="mt-3 block text-sm">Description<textarea rows={2} maxLength={500} value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} className={input} /></label>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {([["Win", "w"], ["Draw", "d"], ["Loss", "l"]] as const).map(([label, k]) => (
              <label key={k} className="text-sm">{label} points
                <input type="number" min={0} max={10} value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} className={`${input} tabular-nums`} />
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#64748B]">
            {g.fixtures > 0 ? "Mode and format are locked because fixtures exist." : "Mode and format can still be set by recreating the game while it has no fixtures."}
            {f.status !== "Published" && " Draft and archived games are hidden from the public site."}
          </p>
          <DeleteButton
  label="Delete game"
  warning={`Delete ${g.name} permanently${g.fixtures ? ` together with its ${g.fixtures} scheduled fixtures` : ""}? Games with live or completed fixtures cannot be deleted. Archive them instead.`}
  action={() => deleteGame(g.id)}
/>
          {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-[#64748B]">This change is recorded in the audit log</span>
            <button disabled={pending || !f.name.trim()} onClick={save}
              className="rounded-lg bg-[#0B1530] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
              {pending ? "Saving…" : "Save Game"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GamesManager({ games, sports }: { games: GameAdminRow[]; sports: { id: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [f, setF] = useState({
    sportId: sports[0]?.id ?? "", name: "", description: "", mode: "Team", format: "RoundRobin",
    events: ["Singles", "Doubles"], win: 2, draw: 1, loss: 0, status: "Draft",
  });
  const [newSport, setNewSport] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const setEvent = (i: number, v: string) => setF({ ...f, events: f.events.map((e, k) => (k === i ? v : e)) });

  const add = () => start(async () => {
    const r = await createGame(f);
    setMsg({ ok: r.ok, text: r.ok ? r.message : r.error });
    if (r.ok) { setF({ ...f, name: "", description: "", events: ["Singles", "Doubles"] }); router.refresh(); }
  });
  const addSport = () => start(async () => {
    const r = await createSport(newSport);
    setMsg({ ok: r.ok, text: r.ok ? r.message : r.error });
    if (r.ok) { setNewSport(""); router.refresh(); }
  });

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-3 xl:col-span-2">
        {games.length ? games.map((g) => (
          <Row key={`${g.id}-${g.name}-${g.status}-${g.win_points}-${g.draw_points}-${g.loss_points}-${g.description}`} g={g} />
        )) : <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">No games yet.</p>}
      </div>

      <div className="space-y-6">
        <section className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Create game</h2>
          <label className="mt-3 block text-sm">Sport
            <select value={f.sportId}
  onChange={(e) => {
    const s = sports.find((x) => x.id === e.target.value);
    setF({ ...f, sportId: e.target.value, events: s?.name === "Other" ? ["Match"] : f.events });
  }}
  className={input}>
  {sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
</select>
          </label>
          <label className="mt-3 block text-sm">Game name<input value={f.name} maxLength={100} placeholder="e.g. Badminton Mixed Doubles" onChange={(e) => setF({ ...f, name: e.target.value })} className={input} /></label>
          <label className="mt-3 block text-sm">Description<textarea rows={2} maxLength={500} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={input} /></label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-sm">Participation
              <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })} className={input}>
                <option>Team</option><option>Individual</option><option>Pairs</option>
              </select>
            </label>
            <label className="text-sm">Format
              <select value={f.format} onChange={(e) => setF({ ...f, format: e.target.value })} className={input}>
                {Object.entries(FORMAT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>

          <p className="mt-4 text-sm font-medium">Events</p>
          {f.events.map((e, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <input value={e} maxLength={100} onChange={(ev) => setEvent(i, ev.target.value)} className="w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm" />
              <button type="button" aria-label="Remove event" onClick={() => setF({ ...f, events: f.events.filter((_, k) => k !== i) })}
                className="rounded-lg border border-gray-200 px-3 text-sm">✕</button>
            </div>
          ))}
          {f.events.length < 10 && (
            <button type="button" onClick={() => setF({ ...f, events: [...f.events, ""] })} className="mt-2 text-sm font-medium text-blue-600">+ Add event</button>
          )}

          <div className="mt-4 grid grid-cols-3 gap-3">
            {([["Win", "win"], ["Draw", "draw"], ["Loss", "loss"]] as const).map(([label, k]) => (
              <label key={k} className="text-sm">{label}
                <input type="number" min={0} max={10} value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} className={`${input} tabular-nums`} />
              </label>
            ))}
          </div>
          <label className="mt-3 block text-sm">Status
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={input}>
              <option>Draft</option><option>Published</option>
            </select>
          </label>
          <p className="mt-1 text-xs text-[#64748B]">Draft games are not visible on the public website.</p>

          {msg && <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
          <button disabled={pending || !f.name.trim() || !f.sportId} onClick={add}
            className="mt-4 w-full rounded-lg bg-[#0B1530] py-2 text-sm font-semibold text-white disabled:opacity-50">
            {pending ? "Saving…" : "Save Game"}
          </button>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Add new sport</h2>
          <input value={newSport} maxLength={50} placeholder="e.g. Volleyball" onChange={(e) => setNewSport(e.target.value)} className={input} />
          <button disabled={pending || !newSport.trim()} onClick={addSport}
            className="mt-3 w-full rounded-lg border border-[#0B1530] py-2 text-sm font-semibold disabled:opacity-50">Add Sport</button>
        </section>
      </div>
    </div>
  );
}
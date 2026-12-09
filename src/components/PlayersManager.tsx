"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPlayer, updatePlayer } from "@/lib/people-actions";
import type { AdminPlayerRow } from "@/lib/admin-queries";
import DeleteButton from "./DeleteButton";
import { deletePlayer } from "@/lib/delete-actions";

type Team = { id: string; name: string };
const input = "mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm";

function Row({ p, teams }: { p: AdminPlayerRow; teams: Team[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: p.name, active: p.is_active, team: p.team_id ?? "" });
  const [err, setErr] = useState<string | null>(null);

  const save = () => start(async () => {
    setErr(null);
    const r = await updatePlayer(p.id, f.name, f.active, f.team && f.team !== p.team_id ? f.team : null);
    if (r.ok) { setEdit(false); router.refresh(); } else setErr(r.error);
  });

  return (
    <>
      <tr className="border-t border-gray-100">
        <td className="px-4 py-3 font-medium">{p.name}</td>
        <td className="px-4 py-3 tabular-nums text-[#64748B]">{p.employee_id}</td>
        <td className="px-4 py-3">{p.team ?? <span className="text-[#64748B]">Unassigned</span>}</td>
        <td className="px-4 py-3">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
            {p.is_active ? "Active" : "Inactive"}
          </span>
        </td>
        <td className="px-4 py-3 text-right">
          <button onClick={() => setEdit(!edit)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:border-[#0B1530]">
            {edit ? "Close" : "Edit"}
          </button>
        </td>
      </tr>
      {edit && (
        <tr className="bg-[#F5F7FB]">
          <td colSpan={5} className="px-4 py-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-sm">Name<input value={f.name} maxLength={100} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} /></label>
              <label className="text-sm">Team
                <select value={f.team} onChange={(e) => setF({ ...f, team: e.target.value })} className={input}>
                  {!p.team_id && <option value="">Unassigned</option>}
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Active</label>
            </div>
            {p.matches > 0 && <p className="mt-2 text-xs text-[#64748B]">In {p.matches} matches, so the team is locked.</p>}
            {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-[#64748B]">This change is recorded in the audit log</span>
              <button disabled={pending || !f.name.trim()} onClick={save}
                className="rounded-lg bg-[#0B1530] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
                {pending ? "Saving…" : "Save Player"}
              </button>
            </div>
             <DeleteButton
              label="Delete player"
              warning={`Delete ${p.name} permanently? Players who are in matches cannot be deleted. Deactivate them instead.`}
              action={() => deletePlayer(p.id)}
            />
          </td>
        </tr>
      )}
    </>
  );
}

export default function PlayersManager({ players, teams }: { players: AdminPlayerRow[]; teams: Team[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [f, setF] = useState({ name: "", emp: "", team: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const add = () => start(async () => {
    const r = await createPlayer(f.name, f.emp, f.team || null);
    setMsg({ ok: r.ok, text: r.ok ? r.message : r.error });
    if (r.ok) { setF({ name: "", emp: "", team: f.team }); router.refresh(); }
  });

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm lg:col-span-2">
        <table className="w-full text-sm">
          <thead className="bg-[#0B1530] text-left text-xs uppercase text-white">
            <tr><th className="px-4 py-3">Player</th><th className="px-4 py-3">Employee ID</th><th className="px-4 py-3">Team</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody>
            {players.map((p) => <Row key={`${p.id}-${p.name}-${p.team_id}-${p.is_active}`} p={p} teams={teams} />)}
            {!players.length && <tr><td colSpan={5} className="p-8 text-center text-[#64748B]">No players match.</td></tr>}
          </tbody>
        </table>
      </div>

      <section className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Register player</h2>
        <label className="mt-3 block text-sm">Player name<input value={f.name} maxLength={100} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} /></label>
        <label className="mt-3 block text-sm">Employee ID<input value={f.emp} maxLength={30} placeholder="e.g. FA003" onChange={(e) => setF({ ...f, emp: e.target.value })} className={input} /></label>
        <label className="mt-3 block text-sm">Team
          <select value={f.team} onChange={(e) => setF({ ...f, team: e.target.value })} className={input}>
            <option value="">Assign later</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        {msg && <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        <button disabled={pending || !f.name.trim() || !f.emp.trim()} onClick={add}
          className="mt-4 w-full rounded-lg bg-[#0B1530] py-2 text-sm font-semibold text-white disabled:opacity-50">
          {pending ? "Saving…" : "Save Player"}
        </button>
      </section>
    </div>
  );
}
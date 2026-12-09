"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createTeam, updateTeam } from "@/lib/people-actions";
import type { AdminTeamRow } from "@/lib/admin-queries";
import DeleteButton from "./DeleteButton";
import { deleteTeam } from "@/lib/delete-actions";

const input = "mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm";

function Row({ t }: { t: AdminTeamRow }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: t.name, color: t.color, active: t.is_active });
  const [err, setErr] = useState<string | null>(null);

  const save = () => start(async () => {
    setErr(null);
    const r = await updateTeam(t.id, f.name, f.color, f.active);
    if (r.ok) { setEdit(false); router.refresh(); } else setErr(r.error);
  });

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg font-bold text-white" style={{ background: t.color }}>
            {t.name[0]}
          </span>
          <div>
            <p className="font-semibold">{t.name}</p>
            <p className="text-xs text-[#64748B]">{t.players} players · {t.games} games</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
            {t.is_active ? "Active" : "Inactive"}
          </span>
          <button onClick={() => setEdit(!edit)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:border-[#0B1530]">
            {edit ? "Close" : "Edit"}
          </button>
        </div>
      </div>
      {edit && (
        <div className="mt-4 rounded-lg border border-[#0B1530] p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm">Name<input value={f.name} maxLength={50} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} /></label>
            <label className="text-sm">Colour<input type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} className={`${input} h-10 p-1`} /></label>
            <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Active</label>
          </div>
          <DeleteButton
  label="Delete team"
  warning={`Delete ${t.name} permanently? Teams with fixtures, players or game registrations cannot be deleted. Deactivate them instead.`}
  action={() => deleteTeam(t.id)}
/>
          {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-[#64748B]">This change is recorded in the audit log</span>
            <button disabled={pending || !f.name.trim()} onClick={save}
              className="rounded-lg bg-[#0B1530] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
              {pending ? "Saving…" : "Save Team"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TeamsManager({ teams }: { teams: AdminTeamRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [f, setF] = useState({ name: "", color: "#2563EB" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const add = () => start(async () => {
    const r = await createTeam(f.name, f.color);
    setMsg({ ok: r.ok, text: r.ok ? r.message : r.error });
    if (r.ok) { setF({ name: "", color: "#2563EB" }); router.refresh(); }
  });

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        {teams.length
          ? teams.map((t) => <Row key={`${t.id}-${t.name}-${t.color}-${t.is_active}`} t={t} />)
          : <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">No teams yet.</p>}
      </div>
      <section className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Add team</h2>
        <label className="mt-3 block text-sm">Team name
          <input value={f.name} maxLength={50} placeholder="e.g. Phoenix" onChange={(e) => setF({ ...f, name: e.target.value })} className={input} />
        </label>
        <label className="mt-3 block text-sm">Team colour
          <input type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} className={`${input} h-10 p-1`} />
        </label>
        {msg && <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        <button disabled={pending || !f.name.trim()} onClick={add}
          className="mt-4 w-full rounded-lg bg-[#0B1530] py-2 text-sm font-semibold text-white disabled:opacity-50">
          {pending ? "Saving…" : "Save Team"}
        </button>
      </section>
    </div>
  );
}
"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  previewFixtures, generateFixtures, type GenInput, type PreviewResult,
} from "@/lib/fixture-actions";

type Props = { gameId: string; teams: { id: string; name: string }[]; defaultDate: string };

const input = "mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm";

export default function FixtureGenerator({ gameId, teams, defaultDate }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<string[]>(teams.map((t) => t.id));
  const [f, setF] = useState({
    startDate: defaultDate, startTime: "10:00", minutes: 60, gap: 15, courts: 2, venue: "Indoor Arena",
  });
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [all, setAll] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const touch = () => { setPreview(null); setMsg(null); };
  const body = (): GenInput => ({ gameId, teamIds: selected, ...f });

  const toggle = (id: string) => {
    touch();
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };
  const set = (k: keyof typeof f, v: string | number) => { touch(); setF({ ...f, [k]: v }); };

  const doPreview = () => start(async () => {
    setMsg(null);
    setPreview(await previewFixtures(body()));
  });
  const doGenerate = () => start(async () => {
    const r = await generateFixtures(body());
    if (r.ok) { setPreview(null); router.refresh(); }
    else setMsg({ ok: false, text: r.error });
  });

  const rounds = preview?.ok ? [...new Set(preview.items.map((i) => i.round))] : [];
  const shown = all ? rounds : rounds.slice(0, 2);

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold">Fixture generator</h2>
      <p className="text-sm text-[#64748B]">Round robin: every team plays every other team once. Each fixture gets one match per event of the game.</p>

      <h3 className="mt-5 text-sm font-semibold">Settings</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <label className="text-sm">Start date<input type="date" value={f.startDate} onChange={(e) => set("startDate", e.target.value)} className={input} /></label>
        <label className="text-sm">Daily start<input type="time" value={f.startTime} onChange={(e) => set("startTime", e.target.value)} className={input} /></label>
        <label className="text-sm">Minutes per fixture<input type="number" min={10} max={240} value={f.minutes} onChange={(e) => set("minutes", Number(e.target.value))} className={input} /></label>
        <label className="text-sm">Rest gap (min)<input type="number" min={0} max={120} value={f.gap} onChange={(e) => set("gap", Number(e.target.value))} className={input} /></label>
        <label className="text-sm">Courts<input type="number" min={1} max={10} value={f.courts} onChange={(e) => set("courts", Number(e.target.value))} className={input} /></label>
        <label className="text-sm">Venue<input value={f.venue} maxLength={100} onChange={(e) => set("venue", e.target.value)} className={input} /></label>
      </div>

      <h3 className="mt-5 text-sm font-semibold">Teams ({selected.length} selected)</h3>
      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {teams.map((t) => (
          <label key={t.id} className="flex items-center gap-2 rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm">
            <input type="checkbox" checked={selected.includes(t.id)} onChange={() => toggle(t.id)} />
            {t.name}
          </label>
        ))}
      </div>

      <div className="mt-5 flex gap-2">
        <button disabled={pending || selected.length < 2} onClick={doPreview}
          className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {pending && !preview ? "Working…" : "Preview Fixtures"}
        </button>
      </div>

      {msg && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{msg.text}</p>}
      {preview && !preview.ok && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{preview.error}</p>}

      {preview?.ok && (
        <div className="mt-6 rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold">Preview: {preview.items.length} fixtures across {preview.rounds} rounds</h3>
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Existing fixtures are never changed. Generating is blocked if this game already has fixtures.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((r) => (
              <div key={r} className="rounded-lg bg-[#F5F7FB] p-3">
                <p className="mb-2 text-sm font-semibold">Round {r}</p>
                <ul className="space-y-2 text-sm">
                  {preview.items.filter((i) => i.round === r).map((i, k) => (
                    <li key={k} className="rounded-lg bg-white p-2">
                      <p className="font-medium">{i.a} vs {i.b}</p>
                      <p className="text-xs tabular-nums text-[#64748B]">{i.date} · {i.time} · {i.venue}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {rounds.length > 2 && (
            <button onClick={() => setAll(!all)} className="mt-3 text-sm font-medium text-blue-600">
              {all ? "Show fewer rounds" : `Show all ${rounds.length} rounds`}
            </button>
          )}
          <div className="mt-5 flex gap-2">
            <button disabled={pending} onClick={doGenerate}
              className="rounded-lg bg-[#0B1530] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {pending ? "Creating…" : "Confirm and Create Schedule"}
            </button>
            <button onClick={() => setPreview(null)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
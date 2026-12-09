"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createAnnouncement, updateAnnouncement, setAnnouncementPublished, deleteAnnouncement,
  type AnnouncementInput,
} from "@/lib/announcement-actions";
import type { AdminNotice } from "@/lib/admin-queries";

const input = "mt-1 w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2 text-sm";
const CATS = ["Notice", "Schedule", "Result", "Important"];
const STATE: Record<string, string> = {
  Live: "bg-green-100 text-green-700", Scheduled: "bg-blue-100 text-blue-600",
  Draft: "bg-gray-100 text-gray-600", Expired: "bg-amber-100 text-amber-700",
};
const empty: AnnouncementInput = { title: "", body: "", category: "Notice", published: false, publishAt: "", expiresAt: "" };

function Form({
  value, onChange, onSubmit, pending, label, err,
}: {
  value: AnnouncementInput; onChange: (v: AnnouncementInput) => void;
  onSubmit: () => void; pending: boolean; label: string; err: string | null;
}) {
  return (
    <div>
      <label className="block text-sm">Title<input value={value.title} maxLength={200} onChange={(e) => onChange({ ...value, title: e.target.value })} className={input} /></label>
      <label className="mt-3 block text-sm">Message<textarea rows={4} maxLength={2000} value={value.body} onChange={(e) => onChange({ ...value, body: e.target.value })} className={input} /></label>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Category
          <select value={value.category} onChange={(e) => onChange({ ...value, category: e.target.value })} className={input}>
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-sm">Show from (optional)<input type="datetime-local" value={value.publishAt} onChange={(e) => onChange({ ...value, publishAt: e.target.value })} className={input} /></label>
        <label className="text-sm">Hide after (optional)<input type="datetime-local" value={value.expiresAt} onChange={(e) => onChange({ ...value, expiresAt: e.target.value })} className={input} /></label>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={value.published} onChange={(e) => onChange({ ...value, published: e.target.checked })} />
        Published (unticked saves a draft that the public cannot see)
      </label>
      {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-[#64748B]">This change is recorded in the audit log</span>
        <button disabled={pending || !value.title.trim() || !value.body.trim()} onClick={onSubmit}
          className="rounded-lg bg-[#0B1530] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
          {pending ? "Saving…" : label}
        </button>
      </div>
    </div>
  );
}

function Row({ n }: { n: AdminNotice }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState<AnnouncementInput>({
    title: n.title, body: n.body, category: n.category, published: n.is_published,
    publishAt: n.publish_at ?? "", expiresAt: n.expires_at ?? "",
  });

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setErr(null);
      const r = await fn();
      if (r.ok) { after?.(); router.refresh(); } else setErr(r.error ?? "Failed");
    });

  const btn = "rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:border-[#0B1530]";

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATE[n.state]}`}>{n.state}</span>
            <span className="text-xs text-[#64748B]">{n.category} · {n.created_label}</span>
          </div>
          <p className="mt-1 font-semibold">{n.title}</p>
          <p className="mt-1 line-clamp-2 text-sm text-[#64748B]">{n.body}</p>
          {(n.publish_at || n.expires_at) && (
            <p className="mt-1 text-xs tabular-nums text-[#64748B]">
              {n.publish_at && `From ${n.publish_at.replace("T", " ")}`}{n.publish_at && n.expires_at && " · "}
              {n.expires_at && `Until ${n.expires_at.replace("T", " ")}`}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button>
          <button className={btn} disabled={pending}
            onClick={() => run(() => setAnnouncementPublished(n.id, !n.is_published))}>
            {n.is_published ? "Unpublish" : "Publish"}
          </button>
          <button className={`${btn} text-red-600`} onClick={() => setConfirm(!confirm)}>Delete</button>
        </div>
      </div>

      {confirm && (
        <div className="mt-3 flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-sm">
          <span className="text-red-700">Delete this announcement permanently? Unpublish keeps it.</span>
          <button disabled={pending} onClick={() => run(() => deleteAnnouncement(n.id))}
            className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white">Yes, delete</button>
        </div>
      )}
      {err && !edit && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}

      {edit && (
        <div className="mt-4 rounded-lg border border-[#0B1530] p-4">
          <Form value={f} onChange={setF} pending={pending} label="Save Announcement" err={err}
            onSubmit={() => run(() => updateAnnouncement(n.id, f), () => setEdit(false))} />
        </div>
      )}
    </div>
  );
}

export default function AnnouncementsManager({ notices }: { notices: AdminNotice[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [f, setF] = useState<AnnouncementInput>(empty);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const add = () => start(async () => {
    const r = await createAnnouncement(f);
    setMsg({ ok: r.ok, text: r.ok ? r.message : r.error });
    if (r.ok) { setF(empty); router.refresh(); }
  });

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-3 xl:col-span-2">
        {notices.length
          ? notices.map((n) => <Row key={`${n.id}-${n.title}-${n.is_published}-${n.publish_at}-${n.expires_at}-${n.body}`} n={n} />)
          : <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-[#64748B]">No announcements yet.</p>}
      </div>
      <section className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-semibold">New announcement</h2>
        <Form value={f} onChange={(v) => { setF(v); setMsg(null); }} pending={pending} label="Save Announcement" err={null} onSubmit={add} />
        {msg && <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
      </section>
    </div>
  );
}
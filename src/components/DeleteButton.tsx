"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/tx";

export default function DeleteButton({
  label, warning, action,
}: { label: string; warning: string; action: () => Promise<ActionResult> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const go = () => start(async () => {
    setErr(null);
    const r = await action();
    if (r.ok) router.refresh(); else setErr(r.error);
  });

  return (
    <div className="mt-3">
      {!open ? (
        <button onClick={() => setOpen(true)}
          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">
          {label}
        </button>
      ) : (
        <div className="rounded-lg bg-red-50 p-3 text-sm">
          <p className="text-red-700">{warning}</p>
          {err && <p className="mt-2 font-medium text-red-700">{err}</p>}
          <div className="mt-2 flex gap-2">
            <button disabled={pending} onClick={go}
              className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">
              {pending ? "Deleting…" : "Yes, delete permanently"}
            </button>
            <button onClick={() => { setOpen(false); setErr(null); }}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-semibold">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
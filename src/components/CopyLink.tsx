"use client";
import { useState } from "react";

export default function CopyLink() {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(window.location.href);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      }}
      className="rounded-lg border border-white/30 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/10"
    >
      {done ? "Copied ✓" : "Copy link"}
    </button>
  );
}
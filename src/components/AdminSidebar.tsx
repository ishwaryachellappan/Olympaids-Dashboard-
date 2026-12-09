"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/lib/auth-actions";

const groups = [
  ["Overview", [["Dashboard", "/admin/dashboard"]]],
  ["Competition", [["Championships", "/admin/championships"], ["Games", "/admin/games"], ["Teams", "/admin/teams"], ["Players", "/admin/players"]]],
  ["Matches", [["Fixtures", "/admin/fixtures"], ["Live Scoring", "/admin/scores"], ["Results", "/admin/results"], ["Leaderboards", "/admin/leaderboards"]]],
  ["Content", [["Announcements", "/admin/announcements"]]],
  ["System", [["Audit Logs", "/admin/audit-logs"]]],
] as const;

export default function AdminSidebar({ username }: { username: string }) {
  const path = usePathname();
  return (
    <aside className="flex w-60 shrink-0 flex-col bg-[#0B1530] text-white">
      <div className="flex items-center gap-2 p-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#0B1530]">★</span>
        <div>
          <p className="font-bold leading-none">OLYMPIADS</p>
          <p className="text-xs text-slate-400">Admin</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.map(([title, items]) => (
          <div key={title} className="mt-4">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</p>
            {items.map(([label, href]) => (
              <Link key={href} href={href}
                className={`mt-1 block rounded-lg px-3 py-2 text-sm font-medium ${
                  path.startsWith(href) ? "bg-white text-[#0B1530]" : "text-slate-300 hover:bg-white/10"}`}>
                {label}
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4 text-sm">
        <p className="font-semibold">{username}</p>
        <p className="text-xs text-slate-400">Administrator</p>
        <Link href="/" className="mt-3 block text-slate-300 hover:text-white">View public site</Link>
        <form action={logout}>
          <button className="mt-2 w-full rounded-lg border border-white/20 py-1.5 text-slate-200 hover:bg-white/10">
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
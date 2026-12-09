"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { label: "Home", href: "/" },
  { label: "Games", href: "/games" },
  { label: "Teams", href: "/teams" },
  { label: "Fixtures", href: "/fixtures" },
  { label: "Results", href: "/results" },
  { label: "Leaderboard", href: "/leaderboard" },
];

export default function Header({ championship }: { championship: string }) {
  const path = usePathname();
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1530] text-white">★</span>
          <span className="text-lg font-bold tracking-tight text-[#0B1530]">OLYMPIADS</span>
        </Link>
        <span className="rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-1.5 text-sm font-medium">
          {championship} ▾
        </span>
        <nav className="ml-auto flex items-center gap-1">
          {nav.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  active ? "bg-[#0B1530] text-white" : "text-[#64748B] hover:text-[#0B1530]"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
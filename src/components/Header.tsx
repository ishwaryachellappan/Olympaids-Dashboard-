"use client";
import { useEffect, useState } from "react";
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
  const [open, setOpen] = useState(false);

  // Close the menu after navigating
  useEffect(() => setOpen(false), [path]);

  // Close with the Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <img src="/fioneer-logo.png" alt="SAP Fioneer" className="h-7 w-auto sm:h-8" />
          <span className="border-l border-gray-300 pl-3 text-base font-bold tracking-tight text-[#0B1530] sm:text-lg">
            OLYMPIADS
          </span>
        </Link>

        {/* Championship name (tablet and up) */}
        <span className="ml-2 hidden whitespace-nowrap rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-1.5 text-sm font-medium lg:inline-block">
          {championship}
        </span>

        {/* Desktop nav */}
        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Main">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${
                isActive(n.href) ? "bg-[#0B1530] text-white" : "text-[#64748B] hover:text-[#0B1530]"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        {/* Hamburger (phone) */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 md:hidden"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B1530" strokeWidth="2" strokeLinecap="round">
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Phone menu */}
      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="border-t border-gray-100 bg-white md:hidden">
          <div className="mx-auto max-w-7xl px-4 py-3">
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {championship}
            </p>
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(n.href) ? "page" : undefined}
                className={`block rounded-lg px-3 py-3 text-base font-medium ${
                  isActive(n.href) ? "bg-[#0B1530] text-white" : "text-[#172033] hover:bg-[#F5F7FB]"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
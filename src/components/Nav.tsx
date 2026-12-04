"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const links = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/search", label: "Search", icon: "🔍" },
  { href: "/my-list", label: "My List", icon: "❤️" },
  { href: "/admin", label: "Add", icon: "➕" },
];

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");

  if (pathname?.startsWith("/watch")) return null; // immersive player

  function onSearch(e: FormEvent) {
    e.preventDefault();
    router.push(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search");
  }

  return (
    <>
      {/* top bar */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-sm font-black text-white">
              ▶
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              Drama<span className="text-accent">Wave</span>
            </span>
          </Link>

          <form onSubmit={onSearch} className="ml-auto hidden flex-1 max-w-xs sm:block">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search dramas…"
              className="w-full rounded-full border border-white/10 bg-panel px-4 py-1.5 text-sm outline-none placeholder:text-white/35 focus:border-accent/60"
            />
          </form>

          <nav className="ml-auto hidden items-center gap-1 sm:ml-0 md:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  pathname === l.href
                    ? "bg-white/10 text-white"
                    : "text-white/60 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="grid grid-cols-4">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                pathname === l.href ? "text-accent" : "text-white/55"
              }`}
            >
              <span className="text-base leading-none">{l.icon}</span>
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/ui/ThemeToggle";

const links = [
  { label: "Pricing", href: "/pricing" },
  { label: "Facilities", href: "/facilities" },
  { label: "About", href: "/about" },
  { label: "Membership", href: "/membership" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:h-[72px] lg:px-8">
        <Link href="/" className="text-xl font-bold tracking-tight">
          Career<span className="text-orange-500"> Cabin</span>
        </Link>

        <div className="hidden items-center gap-7 text-[13px] text-[#94a3a1] lg:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="transition hover:text-white">
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle compact />
          <Link href="/login" className="px-3 py-2 text-sm text-[#94a3a1] hover:text-white">
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-black hover:bg-orange-400"
          >
            Start studying
          </Link>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 text-lg lg:hidden"
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--background)] px-6 py-6 lg:hidden">
          <div className="flex flex-col gap-6">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="text-sm text-gray-300 hover:text-orange-400"
              >
                {link.label}
              </a>
            ))}
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-12 items-center justify-center rounded-full bg-orange-500 px-5 py-3 text-center text-sm font-semibold text-black"
            >
              Member Login ↗
            </Link>
            <ThemeToggle />
          </div>
        </div>
      )}
    </header>
  );
}

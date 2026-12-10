"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "firebase/auth";

import RequireAuth from "@/components/auth/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase";
import ThemeToggle from "@/components/ui/ThemeToggle";

const navigation = [
  { label: "Overview", href: "/student/dashboard", icon: "01" },
  { label: "My Bookings", href: "/student/bookings", icon: "02" },
  { label: "Study Planner", href: "/student/planner", icon: "03" },
  { label: "Focus Timer", href: "/student/timer", icon: "04" },
  { label: "My Courses", href: "/student/courses", icon: "05" },
  { label: "Mock Tests", href: "/student/tests", icon: "06" },
  { label: "Analytics", href: "/student/analytics", icon: "07" },
  { label: "My Profile", href: "/student/profile", icon: "08" },
];

function StudentShellContent({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSignOutError, setMobileSignOutError] = useState("");

  async function handleMobileSignOut() {
    setMobileSignOutError("");
    try {
      await signOut(auth);
      setMenuOpen(false);
    } catch (error) {
      console.error("Could not sign out:", error);
      setMobileSignOutError("Could not sign out. Please try again.");
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="flex min-h-screen">

        <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] p-6 lg:flex lg:flex-col">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            Career<span className="text-orange-500">Cabin.</span>
          </Link>

          <p className="mb-4 mt-12 text-[10px] font-semibold uppercase tracking-[0.25em] text-gray-500">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                    active
                      ? "bg-orange-500 font-semibold text-black"
                      : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-orange-500/20 bg-orange-500/5 p-5">
            <p className="text-sm font-semibold">Stay Consistent.</p>
            <p className="mt-2 text-xs leading-6 text-gray-400">
              Every focused hour takes you closer to your goals.
            </p>
            <Link
              href="/student/planner"
              className="mt-4 block text-xs font-semibold text-orange-400"
            >
              View Study Plan →
            </Link>
          </div>

          <Link href="/" className="mt-6 text-xs text-gray-500 hover:text-white">
            ← Back to website
          </Link>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#090b0a]/90 px-5 py-4 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-gray-500">Member Workspace</p>
              <h1 className="mt-1 text-lg font-semibold">{title}</h1>
              {subtitle && (
                <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <ThemeToggle compact />
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 text-sm lg:hidden"
                aria-label="Toggle navigation"
                aria-expanded={menuOpen}
              >
                ☰
              </button>

              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium">
                  {user?.displayName || "Member"}
                </p>
                <button
                  onClick={() => signOut(auth)}
                  className="text-xs text-orange-400 hover:text-orange-300"
                >
                  Sign out
                </button>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500/15 font-semibold text-orange-400">
                {(user?.displayName || user?.email || "S")
                  .charAt(0)
                  .toUpperCase()}
              </div>
            </div>
          </header>

          {menuOpen && (
            <nav className="border-b border-[var(--border)] bg-[var(--surface)] p-4 lg:hidden">
              <div className="grid grid-cols-2 gap-2">
                {navigation.map((item) => {
                  const active = pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`rounded-lg px-3 py-3 text-sm transition ${
                        active
                          ? "bg-orange-500 font-semibold text-black"
                          : "text-gray-300 hover:bg-white/5"
                      }`}
                    >
                      {item.icon} &nbsp; {item.label}
                    </Link>
                  );
                })}
              </div>
              {mobileSignOutError && (
                <p role="alert" className="mt-3 text-sm text-red-400">
                  {mobileSignOutError}
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleMobileSignOut()}
                className="mt-3 min-h-11 w-full rounded-lg border border-red-500/30 px-4 py-3 text-left text-sm font-medium text-red-400 hover:bg-red-500/10"
              >
                Sign out
              </button>
            </nav>
          )}

          <div className="mx-auto w-full max-w-7xl p-5 sm:p-8">
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function StudentShell(props: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <StudentShellContent {...props} />
    </RequireAuth>
  );
}

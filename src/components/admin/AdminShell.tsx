"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import RequireAuth from "@/components/auth/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/ui/ThemeToggle";

const navigation = [
  { label: "Overview", href: "/admin/dashboard", section: "Workspace" },
  { label: "Students", href: "/admin/students", section: "Operations" },
  { label: "Bookings", href: "/admin/bookings", section: "Operations" },
  { label: "Payments", href: "/admin/payments", section: "Operations" },
  { label: "Seats", href: "/admin/seats", section: "Operations" },
  { label: "Media", href: "/admin/media", section: "Operations" },
  { label: "Memberships", href: "/admin/memberships", section: "Operations" },
  { label: "Courses", href: "/admin/courses", section: "Learning" },
  { label: "Mock tests", href: "/admin/tests", section: "Learning" },
  { label: "Announcements", href: "/admin/announcements", section: "Learning" },
  { label: "Analytics", href: "/admin/analytics", section: "Workspace" },
  { label: "Audit log", href: "/admin/audit", section: "Workspace" },
  { label: "Settings", href: "/admin/settings", section: "Workspace" },
];

type AccessState =
  | { status: "loading" }
  | { status: "denied" }
  | { status: "error"; message: string }
  | { status: "allowed"; role: string };

function ShellContent({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user, loading } = useAuth();
  const [access, setAccess] = useState<AccessState>({ status: "loading" });
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    let active = true;
    async function verifyAdmin() {
      if (loading) return;
      if (!user) {
        if (active) setAccess({ status: "denied" });
        return;
      }

      setAccess({ status: "loading" });
      try {
        const result = await user.getIdTokenResult(true);
        const role =
          typeof result.claims.role === "string"
            ? result.claims.role
            : result.claims.superAdmin === true
              ? "super_admin"
              : "admin";
        const authorized =
          result.claims.admin === true ||
          result.claims.superAdmin === true ||
          role === "admin" ||
          role === "super_admin";
        if (active) {
          setAccess(
            authorized
              ? { status: "allowed", role: role.replace("_", " ") }
              : { status: "denied" }
          );
        }
      } catch (error) {
        console.error("Could not verify admin claims:", error);
        if (active) {
          setAccess({
            status: "error",
            message: "We could not verify your admin access. Refresh and try again.",
          });
        }
      }
    }
    verifyAdmin();
    return () => { active = false; };
  }, [loading, user]);

  async function handleSignOut() {
    setSignOutError("");
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Could not sign out:", error);
      setSignOutError("Could not sign out. Please try again.");
    }
  }

  if (access.status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)] text-[var(--foreground)]">
        <p className="text-sm text-[var(--muted)]">Verifying administrator access...</p>
      </div>
    );
  }
  if (access.status !== "allowed") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-5 text-center text-[var(--foreground)]">
        <div className="max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8">
          <p className="text-lg font-semibold">
            {access.status === "error" ? "Access check failed" : "Administrator access required"}
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {access.status === "error"
              ? access.message
              : "This account does not have an administrator custom claim."}
          </p>
          <Link
            href="/student/dashboard"
            className="mt-6 inline-flex rounded-lg border border-[var(--border)] px-5 py-3 text-sm hover:bg-[var(--surface-secondary)]"
          >
            Open student workspace
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] p-5 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Career<span className="text-[var(--accent)]"> Cabin</span>
          </Link>
          <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
            <p className="truncate text-sm font-medium">{user?.displayName || user?.email || "Administrator"}</p>
            <p className="mt-1 text-xs capitalize text-[var(--muted)]">{access.role}</p>
          </div>
          <nav aria-label="Admin navigation" className="mt-7 flex-1 space-y-6 overflow-y-auto">
            {["Workspace", "Operations", "Learning"].map((section) => (
              <div key={section}>
                <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                  {section}
                </p>
                <div className="mt-2 space-y-1">
                  {navigation.filter((item) => item.section === section).map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`block rounded-lg px-3 py-2.5 text-sm transition ${
                          active
                            ? "bg-[var(--accent)] font-semibold text-white"
                            : "text-[var(--muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--foreground)]"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
          <div className="mt-5 flex items-center gap-2 border-t border-[var(--border)] pt-4">
            <ThemeToggle compact />
            <button
              onClick={handleSignOut}
              className="flex-1 rounded-lg border border-[var(--border)] px-3 py-2.5 text-left text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              Sign out
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex min-h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-xl sm:px-8">
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--muted)]">Admin console / {title}</p>
              <h1 className="mt-0.5 truncate text-base font-semibold">{title}</h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle compact />
              <button
                onClick={() => setOpen((value) => !value)}
                className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm lg:hidden"
                aria-label="Toggle admin navigation"
                aria-expanded={open}
              >
                {open ? "Close" : "Menu"}
              </button>
            </div>
          </header>
          {signOutError && (
            <p role="alert" className="border-b border-red-500/30 bg-red-500/10 px-5 py-3 text-sm text-red-600">
              {signOutError}
            </p>
          )}
          {open && (
            <div className="border-b border-[var(--border)] bg-[var(--surface)] p-4 lg:hidden">
              <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{user?.displayName || user?.email || "Administrator"}</p>
                  <p className="mt-1 text-xs capitalize text-[var(--muted)]">{access.role}</p>
                </div>
                <button
                  onClick={handleSignOut}
                  className="shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                >
                  Sign out
                </button>
              </div>
              <nav aria-label="Mobile admin navigation" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {navigation.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className={`rounded-lg px-3 py-3 text-sm ${
                      pathname === item.href
                        ? "bg-[var(--accent)] font-semibold text-white"
                        : "border border-[var(--border)] text-[var(--muted)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          )}
          <div className="mx-auto max-w-7xl p-5 sm:p-8">
            {subtitle && <p className="mb-6 text-sm text-[var(--muted)]">{subtitle}</p>}
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function AdminShell(props: { title: string; subtitle?: string; children: React.ReactNode }) {
  return <RequireAuth><ShellContent {...props} /></RequireAuth>;
}

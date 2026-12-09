"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import RequireAuth from "@/components/auth/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/ui/ThemeToggle";

const navigation = [
  { label: "Overview", href: "/admin/dashboard" },
  { label: "Students", href: "/admin/students" },
  { label: "Bookings", href: "/admin/bookings" },
  { label: "Payments", href: "/admin/payments" },
  { label: "Seats", href: "/admin/seats" },
  { label: "Settings", href: "/admin/settings" },
];

function ShellContent({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    async function verifyAdmin() {
      if (!user) {
        if (active) setAuthorized(false);
        return;
      }
      try {
        const result = await user.getIdTokenResult();
        if (active) setAuthorized(result.claims.admin === true);
      } catch {
        if (active) setAuthorized(false);
      }
    }
    verifyAdmin();
    return () => { active = false; };
  }, [user]);

  if (authorized === null) {
    return <div className="flex min-h-screen items-center justify-center bg-[#090b0a] text-white"><p className="text-sm text-[#94a3a1]">Verifying administrator access...</p></div>;
  }
  if (!authorized) {
    return <main className="flex min-h-screen items-center justify-center bg-[#090b0a] px-5 text-center text-white"><div><p className="text-lg font-semibold">Administrator access required</p><p className="mt-2 text-sm text-[#94a3a1]">This account does not have the admin custom claim.</p><Link href="/student/dashboard" className="mt-6 inline-block rounded-lg border border-white/10 px-5 py-3 text-sm">Open student workspace</Link></div></main>;
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="flex min-h-screen">
        <aside className="hidden w-60 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] p-5 lg:flex lg:flex-col">
          <Link href="/" className="text-lg font-bold">Career<span className="text-orange-500"> Cabin</span></Link>
          <p className="mt-10 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#64716c]">Administration</p>
          <nav className="mt-3 space-y-1">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className={`block rounded-lg px-3 py-2.5 text-sm ${pathname === item.href ? "bg-orange-500 text-black" : "text-[#94a3a1] hover:bg-white/[0.04] hover:text-white"}`}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex items-center gap-2">
            <ThemeToggle compact />
            <button onClick={() => signOut(auth)} className="flex-1 rounded-lg border border-[var(--border)] px-3 py-2.5 text-left text-sm text-[var(--muted)] hover:text-[var(--foreground)]">Sign out</button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/[0.07] bg-[#090b0a]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-[11px] text-[#64716c]">Admin console</p>
              <h1 className="mt-0.5 text-base font-semibold">{title}</h1>
            </div>
            <div className="flex items-center gap-2 lg:hidden">
              <ThemeToggle compact />
              <button onClick={() => setOpen((value) => !value)} className="rounded-lg border border-white/10 px-3 py-2 text-sm" aria-label="Toggle admin navigation">
                {open ? "Close" : "Menu"}
              </button>
            </div>
          </header>
          {open && (
            <nav className="grid grid-cols-2 gap-2 border-b border-white/[0.07] p-4 lg:hidden">
              {navigation.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`rounded-lg px-3 py-3 text-sm ${pathname === item.href ? "bg-orange-500 text-black" : "border border-white/10 text-[#94a3a1]"}`}>{item.label}</Link>
              ))}
            </nav>
          )}
          <div className="mx-auto max-w-7xl p-5 sm:p-8">
            {subtitle && <p className="mb-6 text-sm text-[#94a3a1]">{subtitle}</p>}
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

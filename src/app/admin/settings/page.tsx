"use client";

import AdminShell from "@/components/admin/AdminShell";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";

export default function Page() {
  const { user } = useAuth();

  return (
    <AdminShell title="Settings" subtitle="Appearance and secure account configuration.">
      <div className="grid max-w-4xl gap-5">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <h2 className="font-semibold">Appearance</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Theme preference is saved locally and applied across the application.
          </p>
          <div className="mt-5">
            <ThemeToggle />
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <h2 className="font-semibold">Administrator account</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[var(--muted)]">Signed-in account</dt>
              <dd className="mt-1 break-all font-medium">{user?.email || "Email not available"}</dd>
            </div>
            <div>
              <dt className="text-[var(--muted)]">Firebase UID</dt>
              <dd className="mt-1 break-all font-mono text-xs">{user?.uid || "Not available"}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-6 text-[var(--muted)]">
            Admin privileges come from Firebase custom claims. This page cannot grant or edit roles; use the trusted Admin SDK setup described in README.
          </p>
        </section>

        <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 sm:p-6">
          <h2 className="font-semibold">Business configuration</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Opening hours, membership pricing, payment instructions, and notification settings are not stored in a secured settings collection yet. No sample values are presented as live business information.
          </p>
        </section>
      </div>
    </AdminShell>
  );
}

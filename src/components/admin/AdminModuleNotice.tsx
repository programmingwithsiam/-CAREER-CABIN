import AdminShell from "@/components/admin/AdminShell";

export default function AdminModuleNotice({
  title,
  subtitle,
  source,
}: {
  title: string;
  subtitle: string;
  source: string;
}) {
  return (
    <AdminShell title={title} subtitle={subtitle}>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
          Backend setup required
        </p>
        <h2 className="mt-3 text-xl font-semibold">{title} is not configured yet</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          No data model for {source} or trusted management endpoints exist in this
          project yet. This page intentionally shows no fabricated records or
          non-functional controls. Configure the schema, Firestore/Storage
          access, and audited server operations before managing live data here.
        </p>
      </section>
    </AdminShell>
  );
}

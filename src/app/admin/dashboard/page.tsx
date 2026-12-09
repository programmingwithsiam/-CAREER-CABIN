import AdminShell from "@/components/admin/AdminShell";

export default function Page() {
  return (
    <AdminShell title="Overview" subtitle="Operational summary and platform activity.">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Students", "—"],
          ["Bookings", "—"],
          ["Payments", "—"],
          ["Available seats", "—"],
        ].map(([label, value]) => (
          <article key={label} className="rounded-xl border border-white/[0.08] bg-[#111513] p-5">
            <p className="text-xs text-[#94a3a1]">{label}</p>
            <p className="mt-4 text-3xl font-semibold">{value}</p>
            <p className="mt-2 text-[11px] text-[#64716c]">Backend data required</p>
          </article>
        ))}
      </section>
      <section className="mt-5 rounded-xl border border-white/[0.08] bg-[#111513] p-6">
        <h2 className="font-semibold">Recent activity</h2>
        <p className="mt-2 text-sm text-[#64716c]">No activity feed is currently configured.</p>
      </section>
    </AdminShell>
  );
}

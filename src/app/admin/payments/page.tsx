import AdminShell from "@/components/admin/AdminShell";
export default function Page() {
  return <AdminShell title="Payments" subtitle="Review submitted payments and verification status."><section className="rounded-xl border border-white/[0.08] bg-[#111513] p-5"><div className="overflow-hidden rounded-lg border border-white/[0.08]"><div className="grid grid-cols-4 gap-3 border-b border-white/[0.08] px-4 py-3 text-xs text-[#64716c]"><span>Student</span><span>Plan</span><span>Status</span><span>Action</span></div><div className="py-12 text-center text-sm text-[#64716c]">No payment source configured.</div></div></section></AdminShell>;
}

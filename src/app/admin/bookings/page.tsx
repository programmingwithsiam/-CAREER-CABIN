import AdminShell from "@/components/admin/AdminShell";
export default function Page() {
  return <AdminShell title="Bookings" subtitle="Review and update study-space requests."><section className="rounded-xl border border-white/[0.08] bg-[#111513] p-5"><div className="flex flex-col gap-3 sm:flex-row"><input aria-label="Search bookings" placeholder="Search bookings..." className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#090b0a] px-4 py-3 text-sm" /><button className="rounded-lg border border-white/10 px-4 py-3 text-sm">All statuses</button></div><div className="mt-5 rounded-lg border border-dashed border-white/10 py-12 text-center text-sm text-[#64716c]">Approval actions require server-side authorization and booking records.</div></section></AdminShell>;
}

import AdminShell from "@/components/admin/AdminShell";
export default function Page() {
  return <AdminShell title="Students" subtitle="Student records and account status."><section className="rounded-xl border border-white/[0.08] bg-[#111513] p-5"><input aria-label="Search students" placeholder="Search students..." className="w-full rounded-lg border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500" /><div className="mt-5 rounded-lg border border-dashed border-white/10 py-12 text-center text-sm text-[#64716c]">Student directory requires trusted Firestore/admin data access.</div></section></AdminShell>;
}

import AdminShell from "@/components/admin/AdminShell";
import ThemeToggle from "@/components/ui/ThemeToggle";
export default function Page() {
  return <AdminShell title="Settings" subtitle="Platform and business configuration."><section className="grid max-w-3xl gap-5"><article className="rounded-xl border border-white/[0.08] bg-[#111513] p-5"><h2 className="font-semibold">Business information</h2><p className="mt-2 text-sm text-[#64716c]">Add operational data through a verified backend configuration.</p></article><article className="rounded-xl border border-white/[0.08] bg-[#111513] p-5"><h2 className="font-semibold">Appearance</h2><div className="mt-4"><ThemeToggle /></div></article><article className="rounded-xl border border-white/[0.08] bg-[#111513] p-5"><h2 className="font-semibold">Authorization</h2><p className="mt-2 text-sm text-[#64716c]">Privileged actions must use Firebase Custom Claims and server-side verification.</p></article></section></AdminShell>;
}

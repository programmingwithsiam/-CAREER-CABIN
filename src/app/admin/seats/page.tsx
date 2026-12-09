import AdminShell from "@/components/admin/AdminShell";
export default function Page() {
  return <AdminShell title="Seats" subtitle="Seat inventory and availability."><section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{Array.from({ length: 10 }, (_, index) => <article key={index} className="rounded-xl border border-white/[0.08] bg-[#111513] p-4"><p className="text-xs text-[#64716c]">Seat {String(index + 1).padStart(2, "0")}</p><p className="mt-4 text-sm">Availability unknown</p></article>)}</section></AdminShell>;
}

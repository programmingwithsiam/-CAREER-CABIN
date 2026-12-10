import Link from "next/link"; import type { Metadata } from "next"; import Navbar from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "Pricing | Career Cabin, Jatrabari, Dhaka",
  description:
    "Monthly membership at Career Cabin in Jatrabari, Dhaka costs Tk 1,200, with access from 8:00 AM to 11:00 PM.",
};

export default function Page(){return <main className="min-h-screen bg-[#090b0a] text-white"><Navbar/><section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">Pricing</p><h1 className="mt-5 text-4xl font-semibold sm:text-6xl">Monthly membership</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-[#94a3a1]">For exam preparation, job preparation, learning, focused work, or reading. Access hours are 8:00 AM–11:00 PM.</p><article className="mt-12 max-w-xl rounded-xl border border-orange-500/40 bg-orange-500/[0.06] p-6"><h2 className="font-semibold">Monthly fee</h2><p className="mt-4 text-2xl font-semibold text-orange-400">Tk 1,200 / month</p><p className="mt-3 text-sm leading-6 text-[#94a3a1]">Access from 8:00 AM to 11:00 PM.</p><Link href="/contact" className="mt-7 inline-block rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-black">Ask about membership</Link></article></section></main>}

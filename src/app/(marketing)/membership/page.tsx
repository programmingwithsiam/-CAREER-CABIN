import Link from "next/link"; import type { Metadata } from "next"; import Navbar from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "Membership | Career Cabin, Jatrabari, Dhaka",
  description:
    "Find a membership routine for exam preparation, job preparation, learning, work, or reading at Career Cabin in Jatrabari, Dhaka.",
};

export default function Page(){return <main className="min-h-screen bg-[#090b0a] text-white"><Navbar/><section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">Membership</p><h1 className="mt-5 text-4xl font-semibold sm:text-6xl">A study routine that fits you.</h1><div className="mt-12 grid gap-4 md:grid-cols-3">{["Daily access","Weekly access","Monthly access"].map((title,i)=><article key={title} className="rounded-xl border border-white/[0.08] bg-[#111513] p-6"><p className="text-xs text-[#64716c]">0{i+1}</p><h2 className="mt-8 font-semibold">{title}</h2><p className="mt-3 text-sm text-[#94a3a1]">{i===0?"For occasional or first-time study sessions.":i===1?"For a consistent seven-day routine.":"For an ongoing routine of exam preparation, job preparation, learning, focused work, or reading."}</p></article>)}</div><Link href="/contact" className="mt-8 inline-block rounded-lg bg-orange-500 px-6 py-3 text-sm font-semibold text-black">Ask about membership</Link></section></main>}

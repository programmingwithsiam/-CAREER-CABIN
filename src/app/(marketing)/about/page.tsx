import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "About Career Cabin | Jatrabari, Dhaka",
  description:
    "Learn about Career Cabin, a welcoming place to study, work, read, and learn in Jatrabari, Dhaka.",
};

export default function Page() { return <main className="min-h-screen bg-[#090b0a] text-white"><Navbar /><section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">About Career Cabin</p><h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">A calm place for everyone with something to read, learn, or do.</h1><div className="mt-12 grid gap-10 border-t border-white/[0.08] pt-10 md:grid-cols-2"><p className="text-lg leading-8 text-[#94a3a1]">Career Cabin combines physical study-space access with a practical digital workspace for planning, focus, practice and progress.</p><p className="text-sm leading-7 text-[#94a3a1]">Whether you are preparing for an exam, building a skill, looking for work, doing focused work, or reading for pleasure, Career Cabin offers a quieter place to make time for what matters. Make time for a goal, a good book, or focused work.</p></div></section></main>; }

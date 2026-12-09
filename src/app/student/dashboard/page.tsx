"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import StudentShell from "@/components/student/StudentShell";

const stats = [
  { label: "Tasks this week", value: "—", note: "Loaded from planner" },
  { label: "Focus sessions", value: "—", note: "Loaded from timer" },
  { label: "Study hours", value: "—", note: "No data recorded" },
  { label: "Test score", value: "—", note: "No results yet" },
];

const week = [
  { day: "Mon", value: 42 },
  { day: "Tue", value: 58 },
  { day: "Wed", value: 35 },
  { day: "Thu", value: 72 },
  { day: "Fri", value: 48 },
  { day: "Sat", value: 82 },
  { day: "Sun", value: 28 },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.displayName?.split(" ")[0] || "Student";

  return (
    <StudentShell title="Overview" subtitle="A clear view of your study day.">
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-orange-500/20 bg-[#171a16] p-6 sm:p-8">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-orange-500/[0.07] blur-3xl" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-orange-400">Student workspace</p>
          <h1 className="mt-4 text-2xl font-semibold sm:text-3xl">Welcome back, {firstName}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#94a3a1]">
            Choose one meaningful task, protect a focus block, and keep the streak moving.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/student/planner" className="rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-black hover:bg-orange-400">
              Open planner
            </Link>
            <Link href="/student/timer" className="rounded-lg border border-white/10 px-5 py-3 text-sm hover:bg-white/5">
              Start focus
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map((stat) => (
            <article key={stat.label} className="rounded-xl border border-white/[0.08] bg-[#111513] p-4 sm:p-5">
              <p className="text-xs text-[#94a3a1]">{stat.label}</p>
              <p className="mt-4 text-2xl font-semibold">{stat.value}</p>
              <p className="mt-2 text-[11px] text-[#64716c]">{stat.note}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
          <article className="rounded-xl border border-white/[0.08] bg-[#111513] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Weekly activity</h2>
                <p className="mt-1 text-xs text-[#64716c]">Illustrative layout — add real session data to populate</p>
              </div>
              <span className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-[#94a3a1]">This week</span>
            </div>
            <div className="mt-8 flex h-48 items-end justify-between gap-2">
              {week.map((item) => (
                <div key={item.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <div className="flex h-36 w-full items-end rounded-sm bg-white/[0.025]">
                    <div className="w-full rounded-sm bg-orange-500/70" style={{ height: `${item.value}%` }} />
                  </div>
                  <span className="text-[10px] text-[#64716c]">{item.day}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-xl border border-white/[0.08] bg-[#111513] p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-400">Today</p>
            <h2 className="mt-4 text-lg font-semibold">Next focus block</h2>
            <p className="mt-2 text-sm leading-6 text-[#94a3a1]">Add a task in the planner, then start a 25-minute focus session.</p>
            <Link href="/student/planner" className="mt-7 flex items-center justify-between rounded-lg border border-white/10 p-4 hover:border-orange-500/40">
              <span className="text-sm">Plan today&apos;s work</span>
              <span className="text-orange-400">→</span>
            </Link>
          </article>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          {[
            { title: "Study planner", text: "Tasks and deadlines", href: "/student/planner" },
            { title: "Mock tests", text: "Practice and saved results", href: "/student/tests" },
            { title: "Study bookings", text: "Seat requests and status", href: "/student/bookings" },
            { title: "Account profile", text: "Personal and account settings", href: "/student/profile" },
          ].map((card) => (
            <Link key={card.title} href={card.href} className="group rounded-xl border border-white/[0.08] bg-[#111513] p-5 hover:border-orange-500/30">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">{card.title}</h2>
                  <p className="mt-2 text-xs text-[#64716c]">{card.text}</p>
                </div>
                <span className="text-[#64716c] transition group-hover:translate-x-1 group-hover:text-orange-400">→</span>
              </div>
            </Link>
          ))}
        </section>
      </div>
    </StudentShell>
  );
}

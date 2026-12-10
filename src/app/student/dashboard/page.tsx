"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import StudentShell from "@/components/student/StudentShell";
import PurposePicker from "@/components/onboarding/PurposePicker";
import {
  ensureUserProfile,
  getUserPurposes,
  saveUserPurposes,
  type MemberPurpose,
} from "@/lib/user-profile";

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

function getOptionalCardPriority(
  card: "tests" | "courses",
  purposes: MemberPurpose[]
): "primary" | "secondary" | "hidden" {
  if (
    card === "tests" &&
    (purposes.includes("academic") || purposes.includes("job-prep"))
  ) {
    return "primary";
  }
  if (card === "courses" && purposes.includes("skill-learning")) {
    return "primary";
  }

  const readingOrWorkOnly =
    purposes.length > 0 &&
    purposes.every((purpose) => purpose === "reading" || purpose === "own-work");
  return readingOrWorkOnly ? "hidden" : "secondary";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.displayName?.split(" ")[0] || "Member";
  const [purposes, setPurposes] = useState<MemberPurpose[]>([]);
  const [selectedPurposes, setSelectedPurposes] = useState<MemberPurpose[]>([]);
  const [purposePromptOpen, setPurposePromptOpen] = useState(false);
  const [purposeLoading, setPurposeLoading] = useState(true);
  const [purposeSaving, setPurposeSaving] = useState(false);
  const [purposeError, setPurposeError] = useState("");
  const [purposeRetry, setPurposeRetry] = useState(0);

  useEffect(() => {
    if (!user) return;
    const currentUser = user;
    let active = true;

    async function loadPurposes() {
      setPurposeLoading(true);
      setPurposeError("");
      try {
        await ensureUserProfile(currentUser);
        const savedPurposes = await getUserPurposes(currentUser);
        if (!active) return;
        const currentPurposes = savedPurposes ?? [];
        setPurposes(currentPurposes);
        setSelectedPurposes(currentPurposes);
        setPurposePromptOpen(savedPurposes === null);
      } catch (error) {
        console.error("Could not load member purposes:", error);
        if (active) {
          setPurposeError("Could not load your preferences. Please retry.");
        }
      } finally {
        if (active) setPurposeLoading(false);
      }
    }

    void loadPurposes();
    return () => {
      active = false;
    };
  }, [purposeRetry, user]);

  async function savePurposeSelection(nextPurposes: readonly MemberPurpose[]) {
    if (!user) return;
    const currentUser = user;

    setPurposeSaving(true);
    setPurposeError("");
    try {
      await ensureUserProfile(currentUser);
      await saveUserPurposes(currentUser, nextPurposes);
      setPurposes([...nextPurposes]);
      setPurposePromptOpen(false);
    } catch (error) {
      console.error("Could not save member purposes:", error);
      setPurposeError("Could not save your choices. Please try again.");
    } finally {
      setPurposeSaving(false);
    }
  }

  const testsPriority = getOptionalCardPriority("tests", purposes);
  const coursesPriority = getOptionalCardPriority("courses", purposes);

  return (
    <StudentShell title="Overview" subtitle="A clear view of your study day.">
      <div className="space-y-6">
        {purposeError && !purposePromptOpen && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            <p>{purposeError}</p>
            <button
              type="button"
              onClick={() => setPurposeRetry((attempt) => attempt + 1)}
              className="min-h-11 rounded-lg border border-red-500/30 px-4 py-2"
            >
              Retry / আবার চেষ্টা
            </button>
          </div>
        )}
        <section className="relative overflow-hidden rounded-2xl border border-orange-500/20 bg-[#171a16] p-6 sm:p-8">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-orange-500/[0.07] blur-3xl" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-orange-400">Member workspace</p>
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
            { title: "Study planner", text: "Tasks and deadlines", href: "/student/planner", priority: "primary" as const },
            { title: "Mock tests", text: "Practice and saved results", href: "/student/tests", priority: testsPriority },
            { title: "My Courses", text: "Course progress and learning", href: "/student/courses", priority: coursesPriority },
            { title: "Study bookings", text: "Seat requests and status", href: "/student/bookings", priority: "primary" as const },
            { title: "Account profile", text: "Personal and account settings", href: "/student/profile", priority: "primary" as const },
          ].filter((card) => card.priority !== "hidden").map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className={`group rounded-xl border bg-[#111513] p-5 transition hover:border-orange-500/30 ${
                card.priority === "secondary"
                  ? "border-white/[0.08] opacity-80"
                  : "border-orange-500/20"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{card.title}</h2>
                  <p className="mt-2 text-xs text-[#64716c]">{card.text}</p>
                  {card.priority === "secondary" && (
                    <span className="mt-3 inline-block text-[10px] text-[#94a3a1]">
                      Optional / ঐচ্ছিক
                    </span>
                  )}
                </div>
                <span className="text-[#64716c] transition group-hover:translate-x-1 group-hover:text-orange-400">→</span>
              </div>
            </Link>
          ))}
        </section>
      </div>
      {purposePromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="purpose-onboarding-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl sm:p-7"
          >
            <p id="purpose-onboarding-title" className="mb-5 text-sm text-[var(--muted)]">
              A quick question / ছোট্ট একটি প্রশ্ন
            </p>
            <PurposePicker
              selected={selectedPurposes}
              onChange={setSelectedPurposes}
              disabled={purposeSaving || purposeLoading}
            />
            {purposeError && (
              <p role="alert" className="mt-4 text-sm text-red-400">
                {purposeError}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={purposeSaving}
                onClick={() => void savePurposeSelection([])}
                className="min-h-12 rounded-xl border border-[var(--border)] px-5 py-3 text-sm disabled:opacity-50"
              >
                Skip for now / এখন বাদ দাও
              </button>
              <button
                type="button"
                disabled={purposeSaving || selectedPurposes.length === 0}
                onClick={() => void savePurposeSelection(selectedPurposes)}
                className="min-h-12 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-black disabled:opacity-50"
              >
                {purposeSaving ? "Saving... / সংরক্ষণ হচ্ছে..." : "Continue / এগিয়ে যাও"}
              </button>
            </div>
          </section>
        </div>
      )}
    </StudentShell>
  );
}

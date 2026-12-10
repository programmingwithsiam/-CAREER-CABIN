"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Timestamp,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import StudentShell from "@/components/student/StudentShell";
import PurposePicker from "@/components/onboarding/PurposePicker";
import BilingualText from "@/components/ui/BilingualText";
import { db } from "@/lib/firebase";
import {
  ensureUserProfile,
  getUserPurposes,
  saveUserPurposes,
  type MemberPurpose,
} from "@/lib/user-profile";

type DashboardSession = {
  id: string;
  durationMinutes: number;
  createdAt: Date;
};

function getWeekStart(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

const dayLabels = [
  { bn: "সোম", en: "Mon" },
  { bn: "মঙ্গল", en: "Tue" },
  { bn: "বুধ", en: "Wed" },
  { bn: "বৃহ", en: "Thu" },
  { bn: "শুক্র", en: "Fri" },
  { bn: "শনি", en: "Sat" },
  { bn: "রবি", en: "Sun" },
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
  const [sessions, setSessions] = useState<DashboardSession[]>([]);
  const [taskCount, setTaskCount] = useState<number | null>(null);
  const [latestTestScore, setLatestTestScore] = useState<{ score: number; total: number } | null>(null);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState("");
  const [activityRetry, setActivityRetry] = useState(0);
  const [chartWeekStart, setChartWeekStart] = useState<Date | null>(null);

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

  useEffect(() => {
    if (!user) return;
    let active = true;
    const currentWeekStart = getWeekStart(new Date());
    const weekStart = Timestamp.fromDate(currentWeekStart);
    const sessionsQuery = query(
      collection(db, "users", user.uid, "studySessions"),
      where("createdAt", ">=", weekStart),
      orderBy("createdAt", "asc")
    );
    const tasksQuery = query(
      collection(db, "users", user.uid, "tasks"),
      where("createdAt", ">=", weekStart)
    );
    const testsQuery = query(
      collection(db, "users", user.uid, "testResults"),
      orderBy("createdAt", "desc"),
      limit(1)
    );

    async function loadDashboardData() {
      setActivityLoading(true);
      setActivityError("");
      const results = await Promise.allSettled([
        getDocs(sessionsQuery),
        getDocs(tasksQuery),
        getDocs(testsQuery),
      ]);
      if (!active) return;
      setChartWeekStart(currentWeekStart);

      const [sessionResult, taskResult, testResult] = results;
      if (sessionResult.status === "fulfilled") {
        setSessions(
          sessionResult.value.docs.flatMap((entry) => {
            const data = entry.data();
            if (!(data.createdAt instanceof Timestamp)) return [];
            const durationMinutes = Number(data.durationMinutes);
            if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return [];
            return [{
              id: entry.id,
              durationMinutes,
              createdAt: data.createdAt.toDate(),
            }];
          })
        );
      } else {
        console.error("Could not load dashboard focus sessions:", sessionResult.reason);
      }

      if (taskResult.status === "fulfilled") {
        setTaskCount(taskResult.value.size);
      } else {
        console.error("Could not load dashboard tasks:", taskResult.reason);
      }

      if (testResult.status === "fulfilled") {
        const latest = testResult.value.docs[0]?.data();
        const score = Number(latest?.score);
        const total = Number(latest?.total);
        setLatestTestScore(
          Number.isFinite(score) && Number.isFinite(total) && total > 0
            ? { score, total }
            : null
        );
      } else {
        console.error("Could not load dashboard test score:", testResult.reason);
      }

      if (results.some((result) => result.status === "rejected")) {
        setActivityError(
          "কিছু তথ্য লোড করা যায়নি। আবার চেষ্টা করো।"
        );
      }
      setActivityLoading(false);
    }

    void loadDashboardData();
    return () => {
      active = false;
    };
  }, [activityRetry, user]);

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
  const chartDays = dayLabels.map((label, index) => {
    const date = chartWeekStart ? new Date(chartWeekStart) : null;
    if (date && chartWeekStart) date.setDate(chartWeekStart.getDate() + index);
    const minutes = sessions
      .filter((session) => date && session.createdAt.toDateString() === date.toDateString())
      .reduce((total, session) => total + session.durationMinutes, 0);
    return { ...label, minutes };
  });
  const maxMinutes = Math.max(1, ...chartDays.map((day) => day.minutes));
  const studyHours =
    sessions.reduce((total, session) => total + session.durationMinutes, 0) / 60;

  return (
    <StudentShell
      title={{ bn: "সারসংক্ষেপ", en: "Overview" }}
      subtitle={{
        bn: "আজকের কাজ ও অগ্রগতি এক নজরে।",
        en: "A clear view of your day and progress.",
      }}
    >
      <div className="space-y-6">
        {purposeError && !purposePromptOpen && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            <p>{purposeError}</p>
            <button
              type="button"
              onClick={() => setPurposeRetry((attempt) => attempt + 1)}
              className="min-h-11 rounded-lg border border-red-500/30 px-4 py-2"
            >
              <BilingualText bn="আবার চেষ্টা" en="Retry" />
            </button>
          </div>
        )}
        <section className="relative overflow-hidden rounded-2xl border border-orange-500/20 bg-[#171a16] p-6 sm:p-8">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-orange-500/[0.07] blur-3xl" />
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-400">
            <BilingualText bn="সদস্যের কাজের জায়গা" en="Member workspace" />
          </p>
          <h1 className="mt-4 text-2xl font-semibold sm:text-3xl">
            <BilingualText
              bn={`আবার স্বাগতম, ${firstName}`}
              en={`Welcome back, ${firstName}`}
            />
          </h1>
          <p className="mt-3 max-w-xl text-base leading-6 text-[#94a3a1]">
            <BilingualText
              bn="একটি কাজ বেছে নাও, মনোযোগের সময় ঠিক করো এবং নিজের গতিতে এগিয়ে চলো।"
              en="Choose one task, set a focus block, and keep moving at your pace."
              englishClassName="text-sm"
            />
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/student/planner" className="rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-black hover:bg-orange-400">
              <BilingualText bn="পরিকল্পনা খোলো" en="Open planner" />
            </Link>
            <Link href="/student/timer" className="rounded-lg border border-white/10 px-5 py-3 text-sm hover:bg-white/5">
              <BilingualText bn="মনোযোগ শুরু করো" en="Start focus" />
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            {
              label: { bn: "এই সপ্তাহের কাজ", en: "Tasks this week" },
              value: taskCount === null ? "—" : String(taskCount),
              note: { bn: "পরিকল্পনা থেকে", en: "From your planner" },
            },
            {
              label: { bn: "মনোযোগের সেশন", en: "Focus sessions" },
              value: String(sessions.length),
              note: { bn: "এই সপ্তাহে", en: "This week" },
            },
            {
              label: { bn: "মনোযোগের ঘণ্টা", en: "Focus hours" },
              value: studyHours.toFixed(1),
              note: { bn: "এই সপ্তাহে", en: "This week" },
            },
            ...(testsPriority === "primary"
              ? [{
                  label: { bn: "সর্বশেষ পরীক্ষার ফল", en: "Latest test score" },
                  value: latestTestScore
                    ? `${latestTestScore.score}/${latestTestScore.total}`
                    : "—",
                  note: {
                    bn: latestTestScore ? "সর্বশেষ ফল" : "এখনো ফল নেই",
                    en: latestTestScore ? "Latest result" : "No results yet",
                  },
                }]
              : []),
          ].map((stat) => (
            <article key={stat.label.en} className="rounded-xl border border-white/[0.08] bg-[#111513] p-4 sm:p-5">
              <p className="text-sm text-[#94a3a1]">
                <BilingualText bn={stat.label.bn} en={stat.label.en} />
              </p>
              <p className="mt-4 text-2xl font-semibold">{stat.value}</p>
              <p className="mt-2 text-sm text-[#64716c]">
                <BilingualText bn={stat.note.bn} en={stat.note.en} />
              </p>
            </article>
          ))}
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
          <article className="rounded-xl border border-white/[0.08] bg-[#111513] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  <BilingualText bn="সাপ্তাহিক অগ্রগতি" en="Weekly activity" />
                </h2>
                <p className="mt-1 text-sm text-[#64716c]">
                  <BilingualText bn="প্রতিদিনের মনোযোগের সময়" en="Daily focus time" />
                </p>
              </div>
              <span className="rounded-md border border-white/10 px-2 py-1 text-sm text-[#94a3a1]">
                <BilingualText bn="এই সপ্তাহ" en="This week" />
              </span>
            </div>
            {activityLoading ? (
              <p className="py-12 text-center text-base text-[var(--muted)]">
                <BilingualText bn="তথ্য লোড হচ্ছে..." en="Loading activity..." />
              </p>
            ) : activityError ? (
              <div role="alert" className="py-10 text-center">
                <p role="alert" className="text-sm text-red-400">
                  <BilingualText
                    bn={activityError}
                    en="Some activity could not be loaded. Please retry."
                  />
                </p>
                <button
                  type="button"
                  onClick={() => setActivityRetry((attempt) => attempt + 1)}
                  className="mt-4 rounded-lg border border-white/10 px-4 py-2"
                >
                  <BilingualText bn="আবার চেষ্টা" en="Retry" />
                </button>
              </div>
            ) : sessions.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-base text-[var(--muted)]">
                  <BilingualText
                    bn="এখনো কোনো ডেটা নেই। প্রথম মনোযোগের সেশন শুরু করো।"
                    en="No activity yet. Start your first focus session."
                    englishClassName="text-sm"
                  />
                </p>
                <Link
                  href="/student/timer"
                  className="mt-5 inline-flex rounded-lg bg-orange-500 px-5 py-3 font-semibold text-black hover:bg-orange-400"
                >
                  <BilingualText bn="মনোযোগ শুরু করো" en="Start focus" />
                </Link>
              </div>
            ) : (
              <div className="mt-8 flex h-48 items-end justify-between gap-2">
                {chartDays.map((item) => (
                  <div key={item.en} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-xs text-[var(--muted)]">
                      {item.minutes ? `${item.minutes}m` : ""}
                    </span>
                    <div className="flex h-36 w-full items-end rounded-sm bg-white/[0.025]">
                      <div
                        className="w-full rounded-sm"
                        style={{
                          height: item.minutes
                            ? `${Math.max(8, (item.minutes / maxMinutes) * 100)}%`
                            : "0%",
                          backgroundColor: "var(--accent-bg)",
                        }}
                      />
                    </div>
                    <span className="text-xs text-[#64716c]">
                      <BilingualText bn={item.bn} en={item.en} />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="rounded-xl border border-white/[0.08] bg-[#111513] p-5 sm:p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-orange-400">
              <BilingualText bn="আজ" en="Today" />
            </p>
            <h2 className="mt-4 text-lg font-semibold">
              <BilingualText bn="পরের মনোযোগের সময়" en="Next focus block" />
            </h2>
            <p className="mt-2 text-base leading-6 text-[#94a3a1]">
              <BilingualText
                bn="পরিকল্পনায় কাজ যোগ করে ২৫ মিনিটের সেশন শুরু করো।"
                en="Add a task in your planner, then start a 25-minute focus session."
                englishClassName="text-sm"
              />
            </p>
            <Link href="/student/planner" className="mt-7 flex items-center justify-between rounded-lg border border-white/10 p-4 hover:border-orange-500/40">
              <span className="text-sm">
                <BilingualText bn="আজকের কাজ পরিকল্পনা করো" en="Plan today’s work" />
              </span>
              <span className="text-orange-400">→</span>
            </Link>
          </article>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          {[
            { title: { bn: "পরিকল্পনা", en: "Planner" }, text: { bn: "কাজ ও শেষ তারিখ", en: "Tasks and deadlines" }, href: "/student/planner", priority: "primary" as const },
            { title: { bn: "অনুশীলনী পরীক্ষা", en: "Mock tests" }, text: { bn: "অনুশীলন ও সংরক্ষিত ফল", en: "Practice and saved results" }, href: "/student/tests", priority: testsPriority },
            { title: { bn: "আমার কোর্স", en: "My courses" }, text: { bn: "কোর্সের অগ্রগতি", en: "Course progress and learning" }, href: "/student/courses", priority: coursesPriority },
            { title: { bn: "পড়ার জায়গার বুকিং", en: "Study-space bookings" }, text: { bn: "আসনের অনুরোধ ও অবস্থা", en: "Seat requests and status" }, href: "/student/bookings", priority: "primary" as const },
            { title: { bn: "অ্যাকাউন্ট", en: "Account profile" }, text: { bn: "ব্যক্তিগত ও অ্যাকাউন্টের তথ্য", en: "Personal and account settings" }, href: "/student/profile", priority: "primary" as const },
          ].filter((card) => card.priority !== "hidden").map((card) => (
            <Link
              key={card.title.en}
              href={card.href}
              className={`group rounded-xl border bg-[#111513] p-5 transition hover:border-orange-500/30 ${
                card.priority === "secondary"
                  ? "border-white/[0.08] opacity-80"
                  : "border-orange-500/20"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">
                    <BilingualText bn={card.title.bn} en={card.title.en} />
                  </h2>
                  <p className="mt-2 text-sm text-[#64716c]">
                    <BilingualText bn={card.text.bn} en={card.text.en} />
                  </p>
                  {card.priority === "secondary" && (
                    <span className="mt-3 inline-block text-sm text-[#94a3a1]">
                      <BilingualText bn="ঐচ্ছিক" en="Optional" />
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
              <BilingualText bn="একটি ছোট প্রশ্ন" en="A quick question" />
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
            <div className="mt-6 flex w-full gap-3 sm:justify-end">
              <button
                type="button"
                disabled={purposeSaving}
                onClick={() => void savePurposeSelection([])}
              className="min-h-12 flex-1 rounded-xl border border-[var(--border)] px-4 py-3 text-sm disabled:opacity-50 sm:flex-none"
              >
              <BilingualText bn="এখন বাদ দাও" en="Skip for now" />
              </button>
              <button
                type="button"
                disabled={purposeSaving || selectedPurposes.length === 0}
                onClick={() => void savePurposeSelection(selectedPurposes)}
              className="min-h-12 flex-1 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-black disabled:opacity-50 sm:flex-none"
              >
              <BilingualText
                bn={purposeSaving ? "সংরক্ষণ হচ্ছে..." : "এগিয়ে যাও"}
                en={purposeSaving ? "Saving..." : "Continue"}
              />
              </button>
            </div>
          </section>
        </div>
      )}
    </StudentShell>
  );
}

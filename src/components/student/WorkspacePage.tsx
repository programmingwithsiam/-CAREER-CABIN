"use client";

import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { useAuth } from "@/context/AuthContext";
import { auth, db } from "@/lib/firebase";
import StudentShell from "@/components/student/StudentShell";
import ThemeToggle from "@/components/ui/ThemeToggle";

type Item = {
  id: string;
  title?: string;
  description?: string;
  subject?: string;
  status?: string;
  completed?: boolean;
  createdAt?: unknown;
  [key: string]: unknown;
};

const configs = {
  planner: {
    title: "Study Planner",
    subtitle: "Organize your study schedule and daily goals.",
    collection: "tasks",
    placeholder: "What do you need to study?",
    button: "Add Task",
  },
  bookings: {
    title: "My Bookings",
    subtitle: "Manage your study-space booking requests.",
    collection: "bookings",
    placeholder: "Booking date or seat request",
    button: "Request Booking",
  },
  courses: {
    title: "My Courses",
    subtitle: "Keep track of your learning.",
    collection: "courseProgress",
    placeholder: "Enter course name",
    button: "Add Course",
  },
  analytics: {
    title: "Analytics",
    subtitle: "Your personal study activity.",
    collection: "studySessions",
    placeholder: "What did you study?",
    button: "Log Study Session",
  },
} as const;

type ConfigKey = keyof typeof configs;

export default function WorkspacePage({
  type,
}: {
  type: ConfigKey;
}) {
  const { user } = useAuth();
  const config = configs[type];

  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("General");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }

    const ref = collection(db, "users", user.uid, config.collection);
    const q = query(ref, orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setItems(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as Item[]
        );
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error(err);
        setError("Could not load your data. Check Firestore Security Rules.");
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [user, config.collection]);

  async function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!user || !title.trim()) return;

    setSaving(true);
    setError("");

    try {
      await addDoc(
        collection(db, "users", user.uid, config.collection),
        {
          title: title.trim(),
          subject,
          completed: false,
          status: type === "bookings" ? "pending" : "active",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      setTitle("");
    } catch (err) {
      console.error(err);
      setError("Could not save. Please check your Firestore Security Rules.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleItem(item: Item) {
    if (!user) return;

    try {
      await updateDoc(
        doc(db, "users", user.uid, config.collection, item.id),
        {
          completed: !item.completed,
          updatedAt: serverTimestamp(),
        }
      );
    } catch (err) {
      console.error(err);
      setError("Could not update this item.");
    }
  }

  async function removeItem(id: string) {
    if (!user) return;

    try {
      await deleteDoc(
        doc(db, "users", user.uid, config.collection, id)
      );
    } catch (err) {
      console.error(err);
      setError("Could not delete this item.");
    }
  }

  return (
    <StudentShell title={config.title} subtitle={config.subtitle}>
      <div className="space-y-7">

        <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#21180f] to-[#111412] p-7 sm:p-9">
          <p className="text-xs font-semibold tracking-[0.2em] text-orange-400">
            CAREER CABIN WORKSPACE
          </p>
          <h2 className="mt-4 text-3xl font-semibold">
            {config.title}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-gray-400">
            Build consistent habits, organize your work and keep moving
            towards your academic goals.
          </p>
        </section>

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat label="Total Items" value={items.length} />
          <Stat
            label="Completed"
            value={items.filter((x) => x.completed).length}
          />
          <Stat
            label="Remaining"
            value={items.filter((x) => !x.completed).length}
          />
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111512] p-5 sm:p-7">
          <h3 className="text-lg font-semibold">Add New Item</h3>

          <form onSubmit={addItem} className="mt-5 space-y-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={config.placeholder}
              required
              className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none transition focus:border-orange-500"
            />

            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500"
            >
              {["General", "Mathematics", "Physics", "Chemistry", "Biology", "English", "ICT"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>

            <button
              disabled={saving}
              className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-black transition hover:bg-orange-400 disabled:opacity-50"
            >
              {saving ? "Saving..." : config.button}
            </button>
          </form>

          {error && (
            <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111512] p-5 sm:p-7">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Your Activity</h3>
            <span className="text-xs text-gray-500">
              {items.length} items
            </span>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-gray-500">
              Loading your data...
            </p>
          ) : items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-3xl">📚</p>
              <p className="mt-3 font-medium">Nothing here yet</p>
              <p className="mt-2 text-sm text-gray-500">
                Add your first item using the form above.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#090b0a] p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      onClick={() => toggleItem(item)}
                      aria-label="Toggle completion"
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                        item.completed
                          ? "border-orange-500 bg-orange-500 text-black"
                          : "border-white/20 text-gray-500"
                      }`}
                    >
                      {item.completed ? "✓" : ""}
                    </button>
                    <div className="min-w-0">
                      <p className={`break-words text-sm font-medium ${
                        item.completed ? "text-gray-500 line-through" : "text-white"
                      }`}>
                        {item.title || "Untitled"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.subject || "General"} · {item.status || (item.completed ? "Completed" : "Active")}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-xs text-red-400 hover:text-red-300"
                  >
                    Delete
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </StudentShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111512] p-5">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
    </div>
  );
}

export function TestsPage() {
  const { user } = useAuth();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const questions = [
    {
      q: "What is the derivative of x²?",
      options: ["x", "2x", "x²", "2"],
      answer: 1,
    },
    {
      q: "What is the SI unit of force?",
      options: ["Joule", "Watt", "Newton", "Pascal"],
      answer: 2,
    },
    {
      q: "Which gas do plants absorb during photosynthesis?",
      options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"],
      answer: 2,
    },
    {
      q: "What is the chemical symbol of Sodium?",
      options: ["S", "Na", "So", "N"],
      answer: 1,
    },
    {
      q: "Which data type stores True or False in Python?",
      options: ["str", "int", "bool", "list"],
      answer: 2,
    },
  ];

  async function submitTest() {
    if (!user || Object.keys(answers).length !== questions.length) return;

    const score = questions.reduce(
      (total, q, i) => total + (answers[i] === q.answer ? 1 : 0),
      0
    );

    setSaving(true);
    setError("");

    try {
      await addDoc(collection(db, "users", user.uid, "testResults"), {
        score,
        total: questions.length,
        answers,
        createdAt: serverTimestamp(),
      });
      setResult(score);
    } catch (err) {
      console.error(err);
      setError("Could not save your result. Check Firestore Security Rules.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <StudentShell title="Mock Tests" subtitle="Practice, submit and review your results.">
      <div className="space-y-6">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#21180f] to-[#111412] p-7">
          <p className="text-xs font-semibold tracking-widest text-orange-400">PRACTICE TEST</p>
          <h2 className="mt-4 text-3xl font-semibold">General Science & ICT</h2>
          <p className="mt-2 text-sm text-gray-400">
            {questions.length} questions · {questions.length} marks
          </p>
        </div>

        {result === null ? (
          <div className="space-y-5">
            {questions.map((q, i) => (
              <section key={i} className="rounded-2xl border border-white/10 bg-[#111512] p-5 sm:p-7">
                <p className="text-xs text-orange-400">QUESTION {i + 1}</p>
                <h3 className="mt-3 font-semibold">{q.q}</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {q.options.map((option, j) => (
                    <button
                      key={option}
                      onClick={() => setAnswers((old) => ({ ...old, [i]: j }))}
                      className={`rounded-xl border p-3 text-left text-sm transition ${
                        answers[i] === j
                          ? "border-orange-500 bg-orange-500/10 text-orange-300"
                          : "border-white/10 bg-[#090b0a] text-gray-300 hover:border-white/30"
                      }`}
                    >
                      {String.fromCharCode(65 + j)}. {option}
                    </button>
                  ))}
                </div>
              </section>
            ))}

            <button
              onClick={submitTest}
              disabled={saving || Object.keys(answers).length !== questions.length}
              className="rounded-xl bg-orange-500 px-7 py-3 font-semibold text-black disabled:opacity-40"
            >
              {saving ? "Submitting..." : "Submit Test"}
            </button>

            {error && <p className="text-sm text-red-400">{error}</p>}
          </div>
        ) : (
          <section className="rounded-3xl border border-orange-500/20 bg-[#111512] p-10 text-center">
            <p className="text-sm text-gray-400">Your score</p>
            <p className="mt-3 text-6xl font-bold text-orange-400">
              {result}/{questions.length}
            </p>
            <p className="mt-4 text-gray-300">
              {Math.round((result / questions.length) * 100)}% correct
            </p>
            <button
              onClick={() => {
                setAnswers({});
                setResult(null);
              }}
              className="mt-7 rounded-xl bg-orange-500 px-6 py-3 font-semibold text-black"
            >
              Try Again
            </button>
          </section>
        )}
      </div>
    </StudentShell>
  );
}

export function TimerPage() {
  const { user } = useAuth();
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!running) return;

    const timer = window.setInterval(() => {
      setSeconds((old) => {
        if (old > 0) return old - 1;
        if (minutes > 0) {
          setMinutes((m) => m - 1);
          return 59;
        }
        setRunning(false);
        return 0;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running, minutes]);

  useEffect(() => {
    if (minutes === 0 && seconds === 0 && sessions >= 0 && !running) {
      // Timer completion is handled by the completion button below.
    }
  }, [minutes, seconds, sessions, running]);

  async function finishSession() {
    if (!user) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "users", user.uid, "studySessions"), {
        title: "Focus session",
        durationMinutes: 25,
        createdAt: serverTimestamp(),
      });
      setSessions((x) => x + 1);
      setMinutes(25);
      setSeconds(0);
      setRunning(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <StudentShell title="Focus Timer" subtitle="Focus on one task at a time.">
      <section className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-[#111512] p-8 text-center sm:p-12">
        <p className="text-xs font-semibold tracking-widest text-orange-400">POMODORO FOCUS</p>
        <div className="mx-auto mt-8 flex h-64 w-64 items-center justify-center rounded-full border-[10px] border-orange-500/30 sm:h-72 sm:w-72">
          <p className="text-6xl font-bold tabular-nums">
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </p>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button onClick={() => setRunning((x) => !x)} className="rounded-xl bg-orange-500 px-7 py-3 font-semibold text-black">
            {running ? "Pause" : "Start"}
          </button>
          <button onClick={() => { setRunning(false); setMinutes(25); setSeconds(0); }} className="rounded-xl border border-white/15 px-6 py-3">
            Reset
          </button>
          <button disabled={saving || running || (minutes === 25 && seconds === 0)} onClick={finishSession} className="rounded-xl border border-white/15 px-6 py-3 disabled:opacity-40">
            {saving ? "Saving..." : "Save Session"}
          </button>
        </div>
        <p className="mt-7 text-sm text-gray-500">
          Sessions saved: {sessions} · Standard focus duration: 25 minutes
        </p>
      </section>
    </StudentShell>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.displayName || "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!auth.currentUser || !name.trim()) return;

    setSaving(true);
    setMessage("");

    try {
      await updateProfile(auth.currentUser, { displayName: name.trim() });
      setMessage("Profile updated successfully.");
    } catch (err) {
      console.error(err);
      setMessage("Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <StudentShell title="My Profile" subtitle="Manage your account information.">
      <section className="max-w-2xl rounded-2xl border border-white/10 bg-[#111512] p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Appearance</p>
            <p className="mt-1 text-xs text-gray-500">Choose your preferred theme</p>
          </div>
          <ThemeToggle />
        </div>
        <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-orange-500/15 text-3xl font-bold text-orange-400">
          {(name || user?.email || "S").charAt(0).toUpperCase()}
        </div>
        <form onSubmit={saveProfile} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-400">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 outline-none focus:border-orange-500" />
          </div>
          <div>
            <label className="mb-2 block text-sm text-gray-400">Email</label>
            <input value={user?.email || ""} disabled className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-gray-500" />
          </div>
          <button disabled={saving} className="rounded-xl bg-orange-500 px-6 py-3 font-semibold text-black disabled:opacity-50">
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
        {message && <p className="mt-4 text-sm text-orange-300">{message}</p>}
      </section>
    </StudentShell>
  );
}

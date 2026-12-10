"use client";

import { useEffect, useRef, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { useAuth } from "@/context/AuthContext";
import { auth, db } from "@/lib/firebase";
import PurposePicker from "@/components/onboarding/PurposePicker";
import StudentShell from "@/components/student/StudentShell";
import ThemeToggle from "@/components/ui/ThemeToggle";
import {
  ensureUserProfile,
  getUserPurposes,
  saveUserPurposes,
  type MemberPurpose,
} from "@/lib/user-profile";

type Item = {
  id: string;
  title?: string;
  description?: string;
  subject?: string;
  dueDate?: string;
  priority?: "low" | "medium" | "high";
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
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [bookingDate, setBookingDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [seatId, setSeatId] = useState("");
  const [availableSeats, setAvailableSeats] = useState<{ id: string; label: string }[]>([]);
  const [seatsLoading, setSeatsLoading] = useState(type === "bookings");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSubject, setEditSubject] = useState("General");
  const [editDueDate, setEditDueDate] = useState("");
  const [editPriority, setEditPriority] = useState<"low" | "medium" | "high">("medium");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(false);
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

  useEffect(() => {
    if (!user || type !== "bookings") return;
    let active = true;
    getDocs(query(collection(db, "seats"), where("enabled", "==", true)))
      .then((snapshot) => {
        if (active) {
          setAvailableSeats(
            snapshot.docs
              .filter((seat) => seat.data().status === "available")
              .map((seat) => ({
                id: seat.id,
                label:
                  typeof seat.data().label === "string" ? seat.data().label : seat.id,
              }))
          );
        }
      })
      .catch((cause: unknown) => {
        console.error("Could not load available seats:", cause);
        if (active) setError("Could not load available seats. Please try again later.");
      })
      .finally(() => {
        if (active) setSeatsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [type, user]);

  async function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!user || !title.trim()) return;
    if (
      type === "bookings" &&
      (!bookingDate ||
        !/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(timeSlot) ||
        !seatId)
    ) {
      setError("Choose a date, an HH:MM-HH:MM time range, and an available seat.");
      return;
    }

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
          ...(type === "planner" ? { dueDate: dueDate || null, priority } : {}),
          ...(type === "bookings" ? { date: bookingDate, timeSlot, seatId } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      setTitle("");
      setDueDate("");
      setPriority("medium");
      setBookingDate("");
      setTimeSlot("");
      setSeatId("");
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

  function startEditing(item: Item) {
    setEditingId(item.id);
    setEditTitle(item.title || "");
    setEditSubject(item.subject || "General");
    setEditDueDate(item.dueDate || "");
    setEditPriority(item.priority || "medium");
    setError("");
  }

  async function saveEdit(item: Item) {
    if (!user || !editTitle.trim()) {
      setError("Enter a task title before saving.");
      return;
    }

    setUpdating(true);
    setError("");
    try {
      await updateDoc(doc(db, "users", user.uid, config.collection, item.id), {
        title: editTitle.trim(),
        subject: editSubject,
        dueDate: editDueDate || null,
        priority: editPriority,
        updatedAt: serverTimestamp(),
      });
      setEditingId(null);
    } catch (err) {
      console.error(err);
      setError("Could not save your task changes.");
    } finally {
      setUpdating(false);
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

            {type !== "bookings" && (
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500"
              >
                {["General", "Mathematics", "Physics", "Chemistry", "Biology", "English", "ICT"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}

            {type === "bookings" && (
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="booking-date" className="mb-2 block text-xs text-gray-400">Requested date</label>
                  <input
                    id="booking-date"
                    type="date"
                    required
                    value={bookingDate}
                    onChange={(event) => setBookingDate(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="booking-time-slot" className="mb-2 block text-xs text-gray-400">Time range (24-hour HH:MM-HH:MM)</label>
                  <input
                    id="booking-time-slot"
                    type="text"
                    required
                    pattern="([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9]"
                    placeholder="09:00-11:00"
                    maxLength={11}
                    value={timeSlot}
                    onChange={(event) => setTimeSlot(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="booking-seat" className="mb-2 block text-xs text-gray-400">Seat</label>
                  <select
                    id="booking-seat"
                    required
                    value={seatId}
                    onChange={(event) => setSeatId(event.target.value)}
                    disabled={seatsLoading || availableSeats.length === 0}
                    className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500 disabled:opacity-60"
                  >
                    <option value="">
                      {seatsLoading
                        ? "Loading seats..."
                        : availableSeats.length
                          ? "Select a seat"
                          : "No enabled seats"}
                    </option>
                    {availableSeats.map((seat) => (
                      <option key={seat.id} value={seat.id}>{seat.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {type === "planner" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="task-due-date" className="mb-2 block text-xs text-gray-400">Due date</label>
                  <input
                    id="task-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="task-priority" className="mb-2 block text-xs text-gray-400">Priority</label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high")}
                    className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
            )}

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
                  {editingId === item.id && type === "planner" ? (
                    <div className="grid w-full gap-3 sm:grid-cols-2">
                      <input
                        aria-label="Edit task title"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="rounded-lg border border-white/10 bg-[#111512] px-3 py-2 text-sm"
                      />
                      <select value={editSubject} onChange={(e) => setEditSubject(e.target.value)} aria-label="Edit task subject" className="rounded-lg border border-white/10 bg-[#111512] px-3 py-2 text-sm">
                        {["General", "Mathematics", "Physics", "Chemistry", "Biology", "English", "ICT"].map((s) => <option key={s}>{s}</option>)}
                      </select>
                      <input aria-label="Edit due date" type="date" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} className="rounded-lg border border-white/10 bg-[#111512] px-3 py-2 text-sm" />
                      <select value={editPriority} onChange={(e) => setEditPriority(e.target.value as "low" | "medium" | "high")} aria-label="Edit priority" className="rounded-lg border border-white/10 bg-[#111512] px-3 py-2 text-sm">
                        <option value="low">Low priority</option>
                        <option value="medium">Medium priority</option>
                        <option value="high">High priority</option>
                      </select>
                      <div className="flex gap-2 sm:col-span-2">
                        <button disabled={updating} onClick={() => saveEdit(item)} className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-black disabled:opacity-50">{updating ? "Saving..." : "Save changes"}</button>
                        <button onClick={() => setEditingId(null)} className="rounded-lg border border-white/10 px-4 py-2 text-xs">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          onClick={() => toggleItem(item)}
                          aria-label={item.completed ? "Mark as incomplete" : "Mark as complete"}
                          aria-pressed={Boolean(item.completed)}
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
                            {type === "planner" && item.dueDate ? ` · Due ${item.dueDate}` : ""}
                          </p>
                          {type === "planner" && (
                            <span className="mt-2 inline-flex rounded-md border border-white/10 px-2 py-1 text-[10px] capitalize text-gray-400">
                              {item.priority || "medium"} priority
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {type === "planner" && <button onClick={() => startEditing(item)} className="text-xs text-orange-400 hover:text-orange-300">Edit</button>}
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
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
  const [durationInput, setDurationInput] = useState("25");
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState<Item[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const completionHandled = useRef(false);

  useEffect(() => {
    if (!running) return;

    const timer = window.setInterval(() => {
      setRemainingSeconds((remaining) => Math.max(0, remaining - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!user) return;

    const sessionsQuery = query(
      collection(db, "users", user.uid, "studySessions"),
      orderBy("createdAt", "desc")
    );

    return onSnapshot(
      sessionsQuery,
      (snapshot) => {
        setSessions(snapshot.docs.map((entry) => ({
          id: entry.id,
          ...entry.data(),
        })) as Item[]);
      },
      (snapshotError) => {
        console.error(snapshotError);
        setError("Could not load your saved focus sessions.");
      }
    );
  }, [user]);

  useEffect(() => {
    if (!running || remainingSeconds !== 0 || completionHandled.current) return;

    completionHandled.current = true;
    setRunning(false);
    setSaving(true);
    setError("");
    setNotice("");

    async function saveCompletedSession() {
      if (!user) {
        setError("Sign in again to save this completed session.");
        setSaving(false);
        return;
      }

      try {
        await addDoc(collection(db, "users", user.uid, "studySessions"), {
          title: "Focus session",
          durationMinutes,
          completed: true,
          createdAt: serverTimestamp(),
        });
        setNotice("Focus session completed and saved.");
      } catch (saveError) {
        console.error(saveError);
        setError("The timer finished, but the session could not be saved.");
      } finally {
        setSaving(false);
      }
    }

    void saveCompletedSession();
  }, [durationMinutes, remainingSeconds, running, user]);

  function updateDuration(value: string) {
    setDurationInput(value);
    const nextDuration = Number(value);
    if (Number.isInteger(nextDuration) && nextDuration >= 1 && nextDuration <= 180) {
      setDurationMinutes(nextDuration);
      setRemainingSeconds(nextDuration * 60);
    }
  }

  function toggleTimer() {
    if (running) {
      setRunning(false);
      return;
    }

    const selectedDuration = Number(durationInput);
    if (!Number.isInteger(selectedDuration) || selectedDuration < 1 || selectedDuration > 180) {
      setError("Choose a focus duration between 1 and 180 minutes.");
      return;
    }

    setError("");
    setNotice("");
    if (remainingSeconds === 0) {
      setDurationMinutes(selectedDuration);
      setRemainingSeconds(selectedDuration * 60);
      completionHandled.current = false;
    }
    setRunning(true);
  }

  function resetTimer() {
    setRunning(false);
    completionHandled.current = false;
    setError("");
    setNotice("");
    const selectedDuration = Number(durationInput);
    const resetDuration = Number.isInteger(selectedDuration) && selectedDuration >= 1 && selectedDuration <= 180
      ? selectedDuration
      : durationMinutes;
    setDurationInput(String(resetDuration));
    setDurationMinutes(resetDuration);
    setRemainingSeconds(resetDuration * 60);
  }

  const progress = 1 - remainingSeconds / (durationMinutes * 60);
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  return (
    <StudentShell title="Focus Timer" subtitle="Focus on one task at a time.">
      <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-3xl border border-white/10 bg-[#111512] p-6 text-center sm:p-10">
          <p className="text-xs font-semibold tracking-widest text-orange-400">POMODORO FOCUS</p>
          <div
            className="mx-auto mt-8 flex h-64 w-64 items-center justify-center rounded-full p-[10px] sm:h-72 sm:w-72"
            style={{ background: `conic-gradient(var(--accent) ${progress * 100}%, var(--border) ${progress * 100}%)` }}
            role="timer"
            aria-live="off"
          >
            <div className="flex h-full w-full items-center justify-center rounded-full bg-[#111512]">
              <p className="text-6xl font-bold tabular-nums">
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
              </p>
            </div>
          </div>
          <div className="mx-auto mt-7 max-w-xs text-left">
            <label htmlFor="focus-duration" className="mb-2 block text-xs text-gray-400">Focus duration (minutes)</label>
            <input id="focus-duration" type="number" min={1} max={180} value={durationInput} disabled={running} onChange={(e) => updateDuration(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#090b0a] px-4 py-3 text-sm disabled:opacity-60" />
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={toggleTimer} disabled={saving} className="rounded-xl bg-orange-500 px-7 py-3 font-semibold text-black disabled:opacity-50">
              {running ? "Pause" : "Start focus"}
            </button>
            <button onClick={resetTimer} disabled={saving} className="rounded-xl border border-white/15 px-6 py-3 disabled:opacity-50">
              Reset
            </button>
          </div>
          {error && <p role="alert" className="mt-5 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
          {notice && <p role="status" className="mt-5 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}
          {saving && <p role="status" className="mt-5 text-sm text-gray-400">Saving completed session…</p>}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111512] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Session history</h2>
              <p className="mt-1 text-xs text-gray-500">{sessions.length} saved sessions</p>
            </div>
            <span className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-gray-400">{durationMinutes} min focus</span>
          </div>
          {sessions.length === 0 ? (
            <p className="py-12 text-center text-sm text-gray-500">Completed sessions will appear here.</p>
          ) : (
            <ul className="mt-5 space-y-2">
              {sessions.slice(0, 6).map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#090b0a] px-3 py-3">
                  <span className="min-w-0 truncate text-sm">{session.title || "Focus session"}</span>
                  <span className="shrink-0 text-xs text-gray-500">{Number(session.durationMinutes) || "—"} min</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </StudentShell>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.displayName || "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [purposes, setPurposes] = useState<MemberPurpose[]>([]);
  const [purposeLoading, setPurposeLoading] = useState(true);
  const [purposeSaving, setPurposeSaving] = useState(false);
  const [purposeLoadError, setPurposeLoadError] = useState("");
  const [purposeMessage, setPurposeMessage] = useState("");
  const [purposeRetry, setPurposeRetry] = useState(0);

  useEffect(() => {
    if (!user) return;
    const currentUser = user;
    let active = true;

    async function loadPurposes() {
      setPurposeLoading(true);
      setPurposeLoadError("");
      try {
        await ensureUserProfile(currentUser);
        const savedPurposes = await getUserPurposes(currentUser);
        if (active) setPurposes(savedPurposes ?? []);
      } catch (error) {
        console.error("Could not load profile purposes:", error);
        if (active) {
          setPurposeLoadError("Could not load your choices. Please retry.");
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

  async function savePurposePreferences(e: React.FormEvent) {
    e.preventDefault();
    if (!user || purposeLoadError) return;
    const currentUser = user;

    setPurposeSaving(true);
    setPurposeMessage("");
    try {
      await ensureUserProfile(currentUser);
      await saveUserPurposes(currentUser, purposes);
      setPurposeMessage("Choices saved / পছন্দ সংরক্ষিত হয়েছে।");
    } catch (error) {
      console.error("Could not save profile purposes:", error);
      setPurposeMessage("Could not save your choices / পছন্দ সংরক্ষণ করা যায়নি।");
    } finally {
      setPurposeSaving(false);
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
        <form onSubmit={savePurposePreferences} className="mb-8 border-b border-white/10 pb-8">
          <PurposePicker
            selected={purposes}
            onChange={(nextPurposes) => {
              setPurposes(nextPurposes);
              setPurposeMessage("");
            }}
            disabled={purposeLoading || purposeSaving || Boolean(purposeLoadError)}
          />
          {purposeLoading && (
            <p className="mt-3 text-sm text-[var(--muted)]">
              Loading choices... / পছন্দ লোড হচ্ছে...
            </p>
          )}
          {purposeLoadError && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p role="alert" className="text-sm text-red-400">{purposeLoadError}</p>
              <button
                type="button"
                onClick={() => setPurposeRetry((attempt) => attempt + 1)}
                className="min-h-11 rounded-lg border border-white/10 px-4 py-2 text-sm"
              >
                Retry / আবার চেষ্টা
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={purposeLoading || purposeSaving || Boolean(purposeLoadError)}
            className="mt-5 min-h-12 rounded-xl bg-orange-500 px-6 py-3 font-semibold text-black disabled:opacity-50"
          >
            {purposeSaving ? "Saving... / সংরক্ষণ হচ্ছে..." : "Save choices / পছন্দ সংরক্ষণ"}
          </button>
          {purposeMessage && (
            <p
              role={purposeMessage.startsWith("Could not") ? "alert" : "status"}
              className="mt-3 text-sm text-orange-300"
            >
              {purposeMessage}
            </p>
          )}
        </form>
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

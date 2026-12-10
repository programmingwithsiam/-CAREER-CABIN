"use client";

import { useEffect, useId, useRef, useState } from "react";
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
import BilingualText from "@/components/ui/BilingualText";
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

type BilingualCopy = {
  bn: string;
  en: string;
};

type SubjectOption = BilingualCopy & {
  value: string;
};

const OTHER_SUBJECT = "__other__";

const subjectsByPurpose: Record<MemberPurpose, SubjectOption[]> = {
  academic: [
    { value: "Bangla", bn: "বাংলা", en: "Bangla" },
    { value: "English", bn: "ইংরেজি", en: "English" },
    { value: "Mathematics", bn: "গণিত", en: "Mathematics" },
    { value: "Physics", bn: "পদার্থবিজ্ঞান", en: "Physics" },
    { value: "Chemistry", bn: "রসায়ন", en: "Chemistry" },
    { value: "Biology", bn: "জীববিজ্ঞান", en: "Biology" },
    { value: "ICT", bn: "তথ্য ও যোগাযোগ প্রযুক্তি", en: "ICT" },
  ],
  "job-prep": [
    { value: "Bangla", bn: "বাংলা", en: "Bangla" },
    { value: "English", bn: "ইংরেজি", en: "English" },
    { value: "Mathematics", bn: "গণিত", en: "Mathematics" },
    { value: "General Knowledge", bn: "সাধারণ জ্ঞান", en: "General knowledge" },
    { value: "Bangladesh Affairs", bn: "বাংলাদেশ বিষয়াবলি", en: "Bangladesh affairs" },
    { value: "International Affairs", bn: "আন্তর্জাতিক বিষয়াবলি", en: "International affairs" },
    { value: "Mental Ability", bn: "মানসিক দক্ষতা", en: "Mental ability" },
  ],
  "skill-learning": [
    { value: "Programming", bn: "প্রোগ্রামিং", en: "Programming" },
    { value: "Language", bn: "ভাষা", en: "Language" },
    { value: "Design", bn: "ডিজাইন", en: "Design" },
    { value: "Business", bn: "ব্যবসা", en: "Business" },
  ],
  reading: [
    { value: "Story / Novel", bn: "গল্প / উপন্যাস", en: "Stories / novels" },
    { value: "Other books", bn: "অন্যান্য বই", en: "Other books" },
    { value: "Essay", bn: "প্রবন্ধ", en: "Essays" },
  ],
  "own-work": [
    { value: "Project", bn: "প্রজেক্ট", en: "Project" },
    { value: "Client work", bn: "ক্লায়েন্টের কাজ", en: "Client work" },
    { value: "Admin", bn: "প্রশাসনিক কাজ", en: "Admin" },
  ],
  other: [],
};

const generalSubjects: SubjectOption[] = [
  { value: "General", bn: "সাধারণ", en: "General" },
  { value: "Reading", bn: "পড়া", en: "Reading" },
  { value: "Learning", bn: "শেখা", en: "Learning" },
  { value: "Work", bn: "কাজ", en: "Work" },
];

const priorityOptions: SubjectOption[] = [
  { value: "low", bn: "কম", en: "Low" },
  { value: "medium", bn: "মাঝারি", en: "Medium" },
  { value: "high", bn: "বেশি", en: "High" },
];

function getPlannerSubjectOptions(purposes: MemberPurpose[]): SubjectOption[] {
  const purposeSubjects = purposes.flatMap((purpose) => subjectsByPurpose[purpose]);
  const options = purposeSubjects.length > 0 ? purposeSubjects : generalSubjects;
  const uniqueOptions = Array.from(
    new Map(options.map((option) => [option.value, option])).values()
  );
  return [
    ...uniqueOptions,
    { value: OTHER_SUBJECT, bn: "অন্য (নিজে লেখো)", en: "Other (write your own)" },
  ];
}

function SubjectSelect({
  value,
  onChange,
  options,
  id,
  label,
  allowCustom = true,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SubjectOption[];
  id: string;
  label: BilingualCopy;
  allowCustom?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelId = useId();
  const selectedOption = options.find((option) => option.value === value);
  const isCustom = allowCustom && (!selectedOption || value === OTHER_SUBJECT);
  const currentLabel = isCustom
    ? {
        bn: value && value !== OTHER_SUBJECT ? value : "অন্য (নিজে লেখো)",
        en: value && value !== OTHER_SUBJECT ? "Custom category" : "Other (write your own)",
      }
    : selectedOption ?? options[0];

  function focusOption(index: number) {
    const boundedIndex = Math.max(0, Math.min(index, options.length - 1));
    optionRefs.current[boundedIndex]?.focus();
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusOption(0));
    }
  }

  function handleOptionKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusOption((index + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusOption((index - 1 + options.length) % options.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusOption(options.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div className="space-y-2">
      <p id={labelId} className="block text-sm font-medium">
        <BilingualText bn={label.bn} en={label.en} />
      </p>
      <div className="relative">
        <button
          id={id}
          ref={triggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? `${id}-options` : undefined}
          aria-labelledby={labelId}
          onClick={() => setOpen((currentlyOpen) => !currentlyOpen)}
          onKeyDown={handleTriggerKeyDown}
          className="flex min-h-12 w-full items-center justify-between rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-left outline-none focus:border-orange-500"
        >
          <BilingualText
            bn={currentLabel.bn}
            en={currentLabel.en}
            englishClassName="text-xs"
          />
          <span aria-hidden="true" className="ml-3 text-orange-400">⌄</span>
        </button>
        {open && (
          <div
            id={`${id}-options`}
            role="listbox"
            aria-labelledby={labelId}
            className="absolute z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xl"
          >
            {options.map((option, index) => (
              <button
                key={option.value}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                type="button"
                role="option"
                aria-selected={value === option.value}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
                className={`flex min-h-12 w-full items-center rounded-lg px-3 py-2 text-left hover:bg-orange-500/10 focus:bg-orange-500/10 focus:outline-none ${
                  value === option.value ? "text-orange-400" : ""
                }`}
              >
                <BilingualText bn={option.bn} en={option.en} />
              </button>
            ))}
          </div>
        )}
      </div>
      {allowCustom && isCustom && (
        <label className="block text-sm">
          <BilingualText
            bn="নিজের বিষয় বা বিভাগ লিখো"
            en="Write your own subject or category"
            className="mb-2"
          />
          <input
            value={value === OTHER_SUBJECT ? "" : value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="যেমন: ব্যক্তিগত প্রজেক্ট"
            className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 outline-none focus:border-orange-500"
          />
        </label>
      )}
    </div>
  );
}

const configs = {
  planner: {
    title: { bn: "পরিকল্পনা", en: "Planner" },
    subtitle: { bn: "তোমার কাজ ও দৈনিক লক্ষ্য গুছিয়ে নাও।", en: "Organize your work and daily goals." },
    collection: "tasks",
    placeholder: "কাজটির নাম লিখো",
    button: { bn: "কাজ যোগ করো", en: "Add task" },
  },
  bookings: {
    title: { bn: "আমার বুকিং", en: "My bookings" },
    subtitle: { bn: "পড়ার জায়গার বুকিং অনুরোধ দেখো।", en: "Manage your study-space booking requests." },
    collection: "bookings",
    placeholder: "বুকিং তারিখ বা আসনের অনুরোধ",
    button: { bn: "বুকিং অনুরোধ করো", en: "Request booking" },
  },
  courses: {
    title: { bn: "আমার কোর্স", en: "My courses" },
    subtitle: { bn: "শেখার অগ্রগতি ধরে রাখো।", en: "Keep track of your learning." },
    collection: "courseProgress",
    placeholder: "কোর্সের নাম লিখো",
    button: { bn: "কোর্স যোগ করো", en: "Add course" },
  },
  analytics: {
    title: { bn: "অগ্রগতি", en: "Analytics" },
    subtitle: { bn: "তোমার পড়া ও কাজের অগ্রগতি।", en: "Your personal activity." },
    collection: "studySessions",
    placeholder: "কী নিয়ে কাজ বা পড়া করেছ?",
    button: { bn: "সেশন যোগ করো", en: "Log a session" },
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
  const [purposes, setPurposes] = useState<MemberPurpose[]>([]);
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
  const taskTitleRef = useRef<HTMLInputElement>(null);
  const plannerSubjectOptions = getPlannerSubjectOptions(purposes);
  const activeSubject = subject === "General" &&
    !plannerSubjectOptions.some((option) => option.value === subject)
    ? plannerSubjectOptions[0]?.value ?? subject
    : subject;

  useEffect(() => {
    if (!user || type !== "planner") return;
    let active = true;
    getUserPurposes(user)
      .then((savedPurposes) => {
        if (active) setPurposes(savedPurposes ?? []);
      })
      .catch((cause: unknown) => {
        console.error("Could not load planner purposes:", cause);
        if (active) setError("Could not load your preferences. Please try again.");
      });

    return () => {
      active = false;
    };
  }, [type, user]);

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
    const savedSubject =
      type === "planner"
        ? activeSubject === OTHER_SUBJECT
          ? ""
          : activeSubject
        : subject;
    if (type === "planner" && !savedSubject.trim()) {
      setError("নিজের বিষয়টি লিখো।");
      return;
    }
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
          subject: savedSubject,
          completed: false,
          status: type === "bookings" ? "pending" : "active",
          ...(type === "planner" ? { dueDate: dueDate || null, priority } : {}),
          ...(type === "bookings" ? { date: bookingDate, timeSlot, seatId } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      setTitle("");
      setSubject(plannerSubjectOptions.find((option) => option.value !== OTHER_SUBJECT)?.value ?? "General");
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
    const savedSubject = item.subject || "General";
    setEditSubject(
      savedSubject === "General" &&
        !plannerSubjectOptions.some((option) => option.value === savedSubject)
        ? plannerSubjectOptions[0]?.value ?? savedSubject
        : savedSubject
    );
    setEditDueDate(item.dueDate || "");
    setEditPriority(item.priority || "medium");
    setError("");
  }

  async function saveEdit(item: Item) {
    if (!user || !editTitle.trim()) {
      setError("কাজের নাম লিখে সংরক্ষণ করো।");
      return;
    }
    if (type === "planner" && (!editSubject.trim() || editSubject === OTHER_SUBJECT)) {
      setError("নিজের বিষয়টি লিখো।");
      return;
    }

    setUpdating(true);
    setError("");
    try {
      await updateDoc(doc(db, "users", user.uid, config.collection, item.id), {
        title: editTitle.trim(),
        subject: editSubject.trim(),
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
          <p className="text-sm font-semibold tracking-[0.16em] text-orange-400">
            <BilingualText bn="ক্যারিয়ার কেবিন" en="Career Cabin workspace" />
          </p>
          <h2 className="mt-4 text-3xl font-semibold">
            <BilingualText bn={config.title.bn} en={config.title.en} />
          </h2>
          <p className="mt-3 max-w-xl text-base leading-7 text-gray-400">
            <BilingualText
              bn="নিজের কাজ গুছিয়ে নাও, নিয়মিত মনোযোগ দাও এবং নিজের লক্ষ্যে এগিয়ে চলো।"
              en="Organize your work, focus regularly, and move toward your goals."
              englishClassName="text-sm"
            />
          </p>
        </section>

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat label={{ bn: "মোট কাজ", en: "Total items" }} value={items.length} />
          <Stat
            label={{ bn: "সম্পন্ন", en: "Completed" }}
            value={items.filter((x) => x.completed).length}
          />
          <Stat
            label={{ bn: "বাকি", en: "Remaining" }}
            value={items.filter((x) => !x.completed).length}
          />
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111512] p-5 sm:p-7">
          <h3 className="text-lg font-semibold">
            <BilingualText bn="নতুন কাজ যোগ করো" en="Add a new item" />
          </h3>

          <form onSubmit={addItem} className="mt-5 space-y-4">
            <label htmlFor="workspace-item-title" className="block text-sm font-medium">
              <BilingualText bn="কাজের নাম" en="Task or item" />
            </label>
            <input
              id="workspace-item-title"
              ref={taskTitleRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={config.placeholder}
              required
              className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none transition focus:border-orange-500"
            />

            {type === "planner" && (
              <SubjectSelect
                id="planner-subject"
                value={activeSubject}
                onChange={setSubject}
                options={plannerSubjectOptions}
                label={{ bn: "বিষয় / বিভাগ", en: "Subject / category" }}
              />
            )}

            {type !== "bookings" && type !== "planner" && (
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
                  <label htmlFor="booking-date" className="mb-2 block text-sm text-gray-400">
                    <BilingualText bn="পছন্দের তারিখ" en="Requested date" />
                  </label>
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
                  <label htmlFor="booking-time-slot" className="mb-2 block text-sm text-gray-400">
                    <BilingualText bn="সময় (২৪ ঘণ্টা)" en="Time range (24-hour)" />
                  </label>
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
                  <label htmlFor="booking-seat" className="mb-2 block text-sm text-gray-400">
                    <BilingualText bn="আসন" en="Seat" />
                  </label>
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
                  <label htmlFor="task-due-date" className="mb-2 block text-sm text-gray-400">
                    <BilingualText bn="শেষ তারিখ" en="Due date" />
                  </label>
                  <input
                    id="task-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-sm outline-none focus:border-orange-500"
                  />
                </div>
                <SubjectSelect
                  id="task-priority"
                  value={priority}
                  onChange={(value) => setPriority(value as "low" | "medium" | "high")}
                  options={priorityOptions}
                  label={{ bn: "অগ্রাধিকার", en: "Priority" }}
                  allowCustom={false}
                />
              </div>
            )}

            <button
              disabled={saving}
              className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-black transition hover:bg-orange-400 disabled:opacity-50"
            >
              <BilingualText
                bn={saving ? "সংরক্ষণ হচ্ছে..." : config.button.bn}
                en={saving ? "Saving..." : config.button.en}
                englishClassName="text-white/75"
              />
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
            <h3 className="text-lg font-semibold">
              <BilingualText bn="তোমার কাজ" en="Your activity" />
            </h3>
            <span className="text-sm text-gray-500">
              <BilingualText bn={`${items.length}টি`} en={`${items.length} items`} />
            </span>
          </div>

          {loading ? (
            <p className="py-10 text-center text-base text-gray-500">
              <BilingualText bn="তথ্য লোড হচ্ছে..." en="Loading your data..." />
            </p>
          ) : items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-3xl">📚</p>
              <p className="mt-3 font-medium">
                <BilingualText bn="এখনো কিছু যোগ করা হয়নি" en="Nothing here yet" />
              </p>
              <p className="mt-2 text-base text-gray-500">
                <BilingualText
                  bn="প্রথম কাজটি যোগ করে শুরু করো।"
                  en="Add your first item to get started."
                />
              </p>
              {type === "planner" && (
                <button
                  type="button"
                  onClick={() => {
                    taskTitleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                    taskTitleRef.current?.focus();
                  }}
                  className="mt-5 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-black"
                >
                  <BilingualText bn="প্রথম কাজ যোগ করো" en="Add your first task" />
                </button>
              )}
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
                      <SubjectSelect
                        id={`edit-subject-${item.id}`}
                        value={editSubject}
                        onChange={setEditSubject}
                        options={plannerSubjectOptions}
                        label={{ bn: "বিষয় / বিভাগ", en: "Subject / category" }}
                      />
                      <input aria-label="Edit due date" type="date" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} className="rounded-lg border border-white/10 bg-[#111512] px-3 py-2 text-sm" />
                      <SubjectSelect
                        id={`edit-priority-${item.id}`}
                        value={editPriority}
                        onChange={(value) => setEditPriority(value as "low" | "medium" | "high")}
                        options={priorityOptions}
                        label={{ bn: "অগ্রাধিকার", en: "Priority" }}
                        allowCustom={false}
                      />
                      <div className="flex gap-2 sm:col-span-2">
                        <button disabled={updating} onClick={() => saveEdit(item)} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
                          <BilingualText bn={updating ? "সংরক্ষণ হচ্ছে..." : "পরিবর্তন সংরক্ষণ"} en={updating ? "Saving..." : "Save changes"} />
                        </button>
                        <button onClick={() => setEditingId(null)} className="rounded-lg border border-white/10 px-4 py-2 text-sm">
                          <BilingualText bn="বাতিল" en="Cancel" />
                        </button>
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
                            {item.subject || "General"} · {item.status || (item.completed ? "সম্পন্ন" : "চলমান")}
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
                        {type === "planner" && <button onClick={() => startEditing(item)} className="text-sm text-orange-400 hover:text-orange-300">
                          <BilingualText bn="সম্পাদনা" en="Edit" />
                        </button>}
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-sm text-red-400 hover:text-red-300"
                        >
                          <BilingualText bn="মুছুন" en="Delete" />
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

function Stat({ label, value }: { label: BilingualCopy; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111512] p-5">
      <p className="text-sm text-gray-500">
        <BilingualText bn={label.bn} en={label.en} />
      </p>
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
      q: { bn: "x²-এর অন্তরক কত?", en: "What is the derivative of x²?" },
      options: [
        { bn: "x", en: "x" },
        { bn: "2x", en: "2x" },
        { bn: "x²", en: "x²" },
        { bn: "2", en: "2" },
      ],
      answer: 1,
    },
    {
      q: { bn: "বলের SI একক কী?", en: "What is the SI unit of force?" },
      options: [
        { bn: "জুল", en: "Joule" },
        { bn: "ওয়াট", en: "Watt" },
        { bn: "নিউটন", en: "Newton" },
        { bn: "প্যাসকেল", en: "Pascal" },
      ],
      answer: 2,
    },
    {
      q: {
        bn: "সালোকসংশ্লেষণের সময় উদ্ভিদ কোন গ্যাস গ্রহণ করে?",
        en: "Which gas do plants absorb during photosynthesis?",
      },
      options: [
        { bn: "অক্সিজেন", en: "Oxygen" },
        { bn: "নাইট্রোজেন", en: "Nitrogen" },
        { bn: "কার্বন ডাই-অক্সাইড", en: "Carbon dioxide" },
        { bn: "হাইড্রোজেন", en: "Hydrogen" },
      ],
      answer: 2,
    },
    {
      q: { bn: "সোডিয়ামের রাসায়নিক প্রতীক কী?", en: "What is the chemical symbol of Sodium?" },
      options: [
        { bn: "S", en: "S" },
        { bn: "Na", en: "Na" },
        { bn: "So", en: "So" },
        { bn: "N", en: "N" },
      ],
      answer: 1,
    },
    {
      q: {
        bn: "Python-এ True বা False সংরক্ষণে কোন data type ব্যবহৃত হয়?",
        en: "Which data type stores True or False in Python?",
      },
      options: [
        { bn: "str", en: "str" },
        { bn: "int", en: "int" },
        { bn: "bool", en: "bool" },
        { bn: "list", en: "list" },
      ],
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
    <StudentShell
      title={{ bn: "অনুশীলনী পরীক্ষা", en: "Mock tests" }}
      subtitle={{ bn: "অনুশীলন করো, জমা দাও এবং ফল দেখো।", en: "Practice, submit, and review your results." }}
    >
      <div className="space-y-6">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#21180f] to-[#111412] p-7">
          <p className="text-sm font-semibold tracking-widest text-orange-400">
            <BilingualText bn="অনুশীলনী পরীক্ষা" en="Practice test" />
          </p>
          <h2 className="mt-4 text-3xl font-semibold">
            <BilingualText bn="সাধারণ বিজ্ঞান ও আইসিটি" en="General science & ICT" />
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            <BilingualText
              bn={`${questions.length}টি প্রশ্ন · ${questions.length} নম্বর`}
              en={`${questions.length} questions · ${questions.length} marks`}
            />
          </p>
        </div>

        {result === null ? (
          <div className="space-y-5">
            {questions.map((q, i) => (
              <section key={i} className="rounded-2xl border border-white/10 bg-[#111512] p-5 sm:p-7">
                <p className="text-sm text-orange-400">
                  <BilingualText bn={`প্রশ্ন ${i + 1}`} en={`Question ${i + 1}`} />
                </p>
                <h3 className="mt-3 font-semibold">
                  <BilingualText bn={q.q.bn} en={q.q.en} />
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {q.options.map((option, j) => (
                    <button
                      key={option.en}
                      onClick={() => setAnswers((old) => ({ ...old, [i]: j }))}
                      className={`rounded-xl border p-3 text-left text-sm transition ${
                        answers[i] === j
                          ? "border-orange-500 bg-orange-500/10 text-orange-300"
                          : "border-white/10 bg-[#090b0a] text-gray-300 hover:border-white/30"
                      }`}
                    >
                      <span className="mr-2">{String.fromCharCode(65 + j)}.</span>
                      <BilingualText bn={option.bn} en={option.en} />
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
              <BilingualText
                bn={saving ? "জমা হচ্ছে..." : "পরীক্ষা জমা দাও"}
                en={saving ? "Submitting..." : "Submit test"}
              />
            </button>

            {error && <p className="text-sm text-red-400">{error}</p>}
          </div>
        ) : (
          <section className="rounded-3xl border border-orange-500/20 bg-[#111512] p-10 text-center">
            <p className="text-sm text-gray-400">
              <BilingualText bn="তোমার ফল" en="Your score" />
            </p>
            <p className="mt-3 text-6xl font-bold text-orange-400">
              {result}/{questions.length}
            </p>
            <p className="mt-4 text-gray-300">
              <BilingualText
                bn={`${Math.round((result / questions.length) * 100)}% সঠিক`}
                en={`${Math.round((result / questions.length) * 100)}% correct`}
              />
            </p>
            <button
              onClick={() => {
                setAnswers({});
                setResult(null);
              }}
              className="mt-7 rounded-xl bg-orange-500 px-6 py-3 font-semibold text-black"
            >
              <BilingualText bn="আবার চেষ্টা করো" en="Try again" />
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
    <StudentShell
      title={{ bn: "মনোযোগ টাইমার", en: "Focus timer" }}
      subtitle={{ bn: "একবারে একটি কাজে মনোযোগ দাও।", en: "Focus on one task at a time." }}
    >
      <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-3xl border border-white/10 bg-[#111512] p-6 text-center sm:p-10">
          <p className="text-sm font-semibold tracking-widest text-orange-400">
            <BilingualText bn="মনোযোগের সময়" en="Focus session" />
          </p>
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
            <label htmlFor="focus-duration" className="mb-2 block text-sm text-gray-400">
              <BilingualText bn="সময় (মিনিট)" en="Focus duration (minutes)" />
            </label>
            <input id="focus-duration" type="number" min={1} max={180} value={durationInput} disabled={running} onChange={(e) => updateDuration(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#090b0a] px-4 py-3 text-sm disabled:opacity-60" />
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={toggleTimer} disabled={saving} className="rounded-xl bg-orange-500 px-7 py-3 font-semibold text-black disabled:opacity-50">
              <BilingualText bn={running ? "বিরতি" : "মনোযোগ শুরু"} en={running ? "Pause" : "Start focus"} />
            </button>
            <button onClick={resetTimer} disabled={saving} className="rounded-xl border border-white/15 px-6 py-3 disabled:opacity-50">
              <BilingualText bn="আবার শুরু" en="Reset" />
            </button>
          </div>
          {error && <p role="alert" className="mt-5 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
          {notice && <p role="status" className="mt-5 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}
          {saving && <p role="status" className="mt-5 text-sm text-gray-400">Saving completed session…</p>}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111512] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">
                <BilingualText bn="সেশনের ইতিহাস" en="Session history" />
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                <BilingualText bn={`${sessions.length}টি সংরক্ষিত সেশন`} en={`${sessions.length} saved sessions`} />
              </p>
            </div>
            <span className="rounded-lg border border-white/10 px-2.5 py-1 text-sm text-gray-400">
              <BilingualText bn={`${durationMinutes} মিনিট`} en={`${durationMinutes} min focus`} />
            </span>
          </div>
          {sessions.length === 0 ? (
            <p className="py-12 text-center text-base text-gray-500">
              <BilingualText bn="সেশন শেষ করলে এখানে দেখা যাবে।" en="Completed sessions will appear here." />
            </p>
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
  const [purposeMessage, setPurposeMessage] = useState<{
    bn: string;
    en: string;
    error: boolean;
  } | null>(null);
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
    setPurposeMessage(null);
    try {
      await ensureUserProfile(currentUser);
      await saveUserPurposes(currentUser, purposes);
      setPurposeMessage({
        bn: "পছন্দ সংরক্ষিত হয়েছে।",
        en: "Your choices have been saved.",
        error: false,
      });
    } catch (error) {
      console.error("Could not save profile purposes:", error);
      setPurposeMessage({
        bn: "পছন্দ সংরক্ষণ করা যায়নি।",
        en: "Could not save your choices.",
        error: true,
      });
    } finally {
      setPurposeSaving(false);
    }
  }

  return (
    <StudentShell
      title={{ bn: "আমার প্রোফাইল", en: "My profile" }}
      subtitle={{ bn: "অ্যাকাউন্টের তথ্য ও পছন্দ বদলাও।", en: "Manage your account information." }}
    >
      <section className="max-w-2xl rounded-2xl border border-white/10 bg-[#111512] p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">
              <BilingualText bn="চেহারা" en="Appearance" />
            </p>
            <p className="mt-1 text-sm text-gray-500">
              <BilingualText bn="পছন্দের থিম বেছে নাও" en="Choose your preferred theme" />
            </p>
          </div>
          <ThemeToggle />
        </div>
        <form onSubmit={savePurposePreferences} className="mb-8 border-b border-white/10 pb-8">
          <PurposePicker
            selected={purposes}
            onChange={(nextPurposes) => {
              setPurposes(nextPurposes);
              setPurposeMessage(null);
            }}
            disabled={purposeLoading || purposeSaving || Boolean(purposeLoadError)}
          />
          {purposeLoading && (
            <p className="mt-3 text-sm text-[var(--muted)]">
              <BilingualText bn="পছন্দ লোড হচ্ছে..." en="Loading choices..." />
            </p>
          )}
          {purposeLoadError && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p role="alert" className="text-sm text-red-400">
                <BilingualText
                  bn="পছন্দ লোড করা যায়নি। আবার চেষ্টা করো।"
                  en={purposeLoadError}
                />
              </p>
              <button
                type="button"
                onClick={() => setPurposeRetry((attempt) => attempt + 1)}
                className="min-h-11 rounded-lg border border-white/10 px-4 py-2 text-sm"
              >
                <BilingualText bn="আবার চেষ্টা" en="Retry" />
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={purposeLoading || purposeSaving || Boolean(purposeLoadError)}
            className="mt-5 min-h-12 rounded-xl bg-orange-500 px-6 py-3 font-semibold text-black disabled:opacity-50"
          >
            <BilingualText
              bn={purposeSaving ? "সংরক্ষণ হচ্ছে..." : "পছন্দ সংরক্ষণ"}
              en={purposeSaving ? "Saving..." : "Save choices"}
              englishClassName="text-white/75"
            />
          </button>
          {purposeMessage && (
            <p
              role={purposeMessage.error ? "alert" : "status"}
              className="mt-3 text-sm text-orange-300"
            >
              <BilingualText bn={purposeMessage.bn} en={purposeMessage.en} />
            </p>
          )}
        </form>
        <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-orange-500/15 text-3xl font-bold text-orange-400">
          {(name || user?.email || "S").charAt(0).toUpperCase()}
        </div>
        <form onSubmit={saveProfile} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-400">
              <BilingualText bn="পুরো নাম" en="Full name" />
            </label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 outline-none focus:border-orange-500" />
          </div>
          <div>
            <label className="mb-2 block text-sm text-gray-400">
              <BilingualText bn="ইমেইল" en="Email" />
            </label>
            <input value={user?.email || ""} disabled className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 text-gray-500" />
          </div>
          <button disabled={saving} className="rounded-xl bg-orange-500 px-6 py-3 font-semibold text-black disabled:opacity-50">
            <BilingualText bn={saving ? "সংরক্ষণ হচ্ছে..." : "প্রোফাইল সংরক্ষণ"} en={saving ? "Saving..." : "Save profile"} />
          </button>
        </form>
        {message && <p className="mt-4 text-sm text-orange-300">{message}</p>}
      </section>
    </StudentShell>
  );
}

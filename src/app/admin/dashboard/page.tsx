"use client";

import { Children, useEffect, useState, type ReactNode } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { adminRequest } from "@/lib/admin-client";
import { useAuth } from "@/context/AuthContext";

type Summary = {
  students: number;
  bookings: number;
  pendingBookings: number;
  approvedBookings: number;
  payments: number;
  pendingPayments: number;
  verifiedPayments: number;
  seats: number;
  enabledSeats: number;
  recentStudents: { uid: string; name: string; email: string }[];
  recentBookings: { id: string; userId: string; title: string; status: string }[];
};

const emptySummary: Summary = {
  students: 0,
  bookings: 0,
  pendingBookings: 0,
  approvedBookings: 0,
  payments: 0,
  pendingPayments: 0,
  verifiedPayments: 0,
  seats: 0,
  enabledSeats: 0,
  recentStudents: [],
  recentBookings: [],
};

export default function Page() {
  const { user } = useAuth();
  const [range, setRange] = useState("all");
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [loadedRange, setLoadedRange] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [errorRange, setErrorRange] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) return;

    adminRequest<Summary>(user, `/api/admin/summary?range=${range}`)
      .then((data) => {
        if (active) {
          setSummary(data);
          setError("");
          setErrorRange(null);
          setLoadedRange(range);
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          cause instanceof Error ? cause.message : "Could not load the dashboard."
        );
        setErrorRange(range);
      })

    return () => {
      active = false;
    };
  }, [range, user]);

  const loadError = errorRange === range ? error : "";
  const loading = loadedRange !== range && !loadError;
  const stats = [
    { label: "Students", value: summary.students, note: range === "all" ? "All registrations" : `Registered in the last ${range}` },
    { label: "Pending bookings", value: summary.pendingBookings, note: `${summary.bookings} total requests` },
    { label: "Approved bookings", value: summary.approvedBookings, note: "Current booking status" },
    { label: "Seat inventory", value: summary.seats, note: `${summary.enabledSeats} enabled` },
    { label: "Pending payments", value: summary.pendingPayments, note: `${summary.payments} submissions` },
    { label: "Verified payments", value: summary.verifiedPayments, note: "Actual verified records" },
  ];

  return (
    <AdminShell title="Overview" subtitle="Operational metrics from the current Firestore records.">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Business overview</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Registrations and bookings use the selected date range. Payment and seat totals show current records.
            </p>
          </div>
          <label className="flex items-center gap-3 text-sm text-[var(--muted)]">
            Date range
            <select
              value={range}
              onChange={(event) => setRange(event.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
            >
              <option value="all">All time</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </label>
        </div>

        {loadError && (
          <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
            {loadError}
          </div>
        )}
        <p className="text-xs text-[var(--muted)]">
          Revenue is omitted until payment records include a consistent, verified amount and currency.
        </p>

        <section aria-label="Operational statistics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map((stat) => (
            <article key={stat.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <p className="text-sm text-[var(--muted)]">{stat.label}</p>
              <p className="mt-4 text-3xl font-semibold tabular-nums">
                {loading || loadError ? <span className="text-[var(--muted)]">—</span> : stat.value.toLocaleString()}
              </p>
              <p className="mt-2 text-xs text-[var(--muted)]">{stat.note}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-5 xl:grid-cols-2">
          <ActivityList
            title="Recent registrations"
            empty="No student records are available in this date range."
            loading={loading}
            error={loadError}
          >
            {summary.recentStudents.map((student) => (
              <li key={student.uid} className="flex min-w-0 items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{student.name || "Name not provided"}</p>
                  <p className="truncate text-xs text-[var(--muted)]">{student.email || "Email not provided"}</p>
                </div>
                <span className="shrink-0 text-xs text-[var(--muted)]">Student</span>
              </li>
            ))}
          </ActivityList>
          <ActivityList
            title="Recent bookings"
            empty="No booking records are available in this date range."
            loading={loading}
            error={loadError}
          >
            {summary.recentBookings.map((booking) => (
              <li key={`${booking.userId}-${booking.id}`} className="flex min-w-0 items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{booking.title || "Booking request"}</p>
                  <p className="truncate text-xs text-[var(--muted)]">Student ID: {booking.userId}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--surface-secondary)] px-2.5 py-1 text-xs capitalize">
                  {booking.status}
                </span>
              </li>
            ))}
          </ActivityList>
        </section>
      </div>
    </AdminShell>
  );
}

function ActivityList({
  title,
  empty,
  loading,
  error,
  children,
}: {
  title: string;
  empty: string;
  loading: boolean;
  error: string;
  children: ReactNode;
}) {
  const isEmpty = !loading && Children.count(children) === 0;
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {loading ? (
        <p className="py-8 text-sm text-[var(--muted)]">Loading records...</p>
      ) : error ? (
        <p className="py-8 text-sm text-[var(--muted)]">Activity unavailable until the error above is resolved.</p>
      ) : isEmpty ? (
        <p className="py-8 text-sm text-[var(--muted)]">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--border)]">{children}</ul>
      )}
    </article>
  );
}

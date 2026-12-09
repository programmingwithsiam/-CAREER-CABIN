"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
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

type MetricIconName =
  | "students"
  | "pending"
  | "approved"
  | "seats"
  | "payments"
  | "verified";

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

const metricIcons: Record<MetricIconName, ReactNode> = {
  students: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  pending: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  approved: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 2.5 2.5L16 9" />
    </>
  ),
  seats: (
    <>
      <path d="M6 4v9a3 3 0 0 0 3 3h7a3 3 0 0 0 3-3V9" />
      <path d="M6 12h13M8 16v4m10-4v4" />
      <circle cx="18" cy="6" r="2" />
    </>
  ),
  payments: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M7 15h3" />
    </>
  ),
  verified: (
    <>
      <path d="M12 3 19 6v5c0 4.5-3 7.5-7 10-4-2.5-7-5.5-7-10V6l7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
};

const quickActions = [
  {
    title: "Review bookings",
    description: "Handle pending seat requests",
    href: "/admin/bookings",
    icon: "↗",
  },
  {
    title: "Add a seat",
    description: "Update the available inventory",
    href: "/admin/seats",
    icon: "＋",
  },
  {
    title: "Upload media",
    description: "Add photos for Career Cabin",
    href: "/admin/media",
    icon: "↗",
  },
  {
    title: "View students",
    description: "Open the student directory",
    href: "/admin/students",
    icon: "↗",
  },
];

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
      });

    return () => {
      active = false;
    };
  }, [range, user]);

  const loadError = errorRange === range ? error : "";
  const loading = loadedRange !== range && !loadError;
  const firstName = user?.displayName?.trim().split(/\s+/)[0] || "Admin";
  const metrics: {
    label: string;
    value: number;
    note: string;
    icon: MetricIconName;
    accent: string;
  }[] = [
    {
      label: "Total students",
      value: summary.students,
      note: range === "all" ? "All registered accounts" : `In the last ${range}`,
      icon: "students",
      accent: "text-sky-500 bg-sky-500/10",
    },
    {
      label: "Pending bookings",
      value: summary.pendingBookings,
      note: `${summary.bookings.toLocaleString()} total requests`,
      icon: "pending",
      accent: "text-amber-500 bg-amber-500/10",
    },
    {
      label: "Approved bookings",
      value: summary.approvedBookings,
      note: "Confirmed seat requests",
      icon: "approved",
      accent: "text-emerald-500 bg-emerald-500/10",
    },
    {
      label: "Seat inventory",
      value: summary.seats,
      note: `${summary.enabledSeats.toLocaleString()} currently enabled`,
      icon: "seats",
      accent: "text-violet-500 bg-violet-500/10",
    },
    {
      label: "Pending payments",
      value: summary.pendingPayments,
      note: `${summary.payments.toLocaleString()} total submissions`,
      icon: "payments",
      accent: "text-orange-500 bg-orange-500/10",
    },
    {
      label: "Verified payments",
      value: summary.verifiedPayments,
      note: "Confirmed payment records",
      icon: "verified",
      accent: "text-teal-500 bg-teal-500/10",
    },
  ];

  const bookingOther = Math.max(
    0,
    summary.bookings - summary.pendingBookings - summary.approvedBookings
  );
  const bookingScale = Math.max(
    summary.bookings,
    summary.pendingBookings + summary.approvedBookings,
    1
  );
  const enabledSeatPercent =
    summary.seats > 0
      ? Math.min(100, Math.round((summary.enabledSeats / summary.seats) * 100))
      : 0;

  return (
    <AdminShell title="Overview">
      <div className="space-y-7">
        <section className="relative isolate overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-28 -z-10 h-72 w-72 rounded-full bg-[var(--accent-soft)] blur-3xl"
          />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Live workspace
              </p>
              <h2 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
                Welcome back, {firstName}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)] sm:text-base">
                Here&apos;s the latest activity across students, bookings, payments,
                and your study space.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="text-xs font-medium text-[var(--muted)]">
                <span className="mb-2 block">Reporting period</span>
                <select
                  value={range}
                  onChange={(event) => setRange(event.target.value)}
                  className="min-w-40 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent)]"
                >
                  <option value="all">All time</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              </label>
              <Link
                href="/admin/bookings"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Review bookings <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {loadError && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300 sm:flex-row sm:items-center"
          >
            <span className="font-semibold">Dashboard data unavailable.</span>
            <span>{loadError}</span>
          </div>
        )}

        <section aria-label="Operational statistics">
          <div className="mb-3 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">At a glance</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Key numbers from your current records
              </p>
            </div>
            <span className="text-xs text-[var(--muted)]">
              {range === "all" ? "All time" : `Last ${range}`}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map((metric) => (
              <article
                key={metric.label}
                className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/50 hover:shadow-lg hover:shadow-black/5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-[var(--muted)]">
                    {metric.label}
                  </p>
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${metric.accent}`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5"
                    >
                      {metricIcons[metric.icon]}
                    </svg>
                  </span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
                  {loading || loadError ? (
                    <span className="text-[var(--muted)]">—</span>
                  ) : (
                    metric.value.toLocaleString()
                  )}
                </p>
                <p className="mt-2 text-xs text-[var(--muted)]">{metric.note}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-label="Operational health" className="grid gap-4 xl:grid-cols-2">
          <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">Booking status</h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Current request breakdown
                </p>
              </div>
              <Link
                href="/admin/bookings"
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Open bookings →
              </Link>
            </div>
            <div className="mt-6 space-y-5">
              <StatusBar
                label="Pending"
                value={summary.pendingBookings}
                percent={Math.round((summary.pendingBookings / bookingScale) * 100)}
                color="bg-amber-500"
                loading={loading}
              />
              <StatusBar
                label="Approved"
                value={summary.approvedBookings}
                percent={Math.round((summary.approvedBookings / bookingScale) * 100)}
                color="bg-emerald-500"
                loading={loading}
              />
              <StatusBar
                label="Other"
                value={bookingOther}
                percent={Math.round((bookingOther / bookingScale) * 100)}
                color="bg-[var(--accent)]"
                loading={loading}
              />
            </div>
          </article>

          <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">Seat availability</h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Enabled seats in your inventory
                </p>
              </div>
              <Link
                href="/admin/seats"
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Manage seats →
              </Link>
            </div>
            <div className="mt-6 flex items-end gap-3">
              <p className="text-4xl font-semibold tracking-tight tabular-nums">
                {loading || loadError ? "—" : summary.enabledSeats.toLocaleString()}
              </p>
              <p className="pb-1 text-sm text-[var(--muted)]">
                of {loading || loadError ? "—" : summary.seats.toLocaleString()} seats
              </p>
            </div>
            <div
              className="mt-5 h-2.5 overflow-hidden rounded-full bg-[var(--surface-secondary)]"
              role="progressbar"
              aria-label="Enabled seat percentage"
              aria-valuenow={loading || loadError ? 0 : enabledSeatPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500"
                style={{ width: `${loading || loadError ? 0 : enabledSeatPercent}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-[var(--muted)]">
              {loading || loadError
                ? "Availability updates with your inventory"
                : `${enabledSeatPercent}% of seats are enabled`}
            </p>
          </article>
        </section>

        <section aria-label="Quick actions">
          <div className="mb-3">
            <h2 className="text-lg font-semibold">Quick actions</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Jump straight to common admin tasks
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]/60 hover:bg-[var(--surface-secondary)]"
              >
                <span>
                  <span className="block text-sm font-semibold">{action.title}</span>
                  <span className="mt-1 block text-xs text-[var(--muted)]">
                    {action.description}
                  </span>
                </span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-lg text-[var(--accent)] transition group-hover:translate-x-0.5">
                  {action.icon}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <ActivityList
            title="Recent students"
            href="/admin/students"
            empty="New student accounts will appear here."
            loading={loading}
            error={loadError}
            itemCount={summary.recentStudents.length}
          >
            {summary.recentStudents.map((student) => (
              <li key={student.uid} className="flex min-w-0 items-center gap-3 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
                  {getInitials(student.name || student.email)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {student.name || "Name not provided"}
                  </span>
                  <span className="mt-1 block truncate text-xs text-[var(--muted)]">
                    {student.email || "Email not provided"}
                  </span>
                </span>
                <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] font-medium text-[var(--muted)]">
                  Student
                </span>
              </li>
            ))}
          </ActivityList>

          <ActivityList
            title="Recent bookings"
            href="/admin/bookings"
            empty="Booking requests will appear here."
            loading={loading}
            error={loadError}
            itemCount={summary.recentBookings.length}
          >
            {summary.recentBookings.map((booking) => (
              <li
                key={`${booking.userId}-${booking.id}`}
                className="flex min-w-0 items-center justify-between gap-4 py-3.5"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {booking.title || "Booking request"}
                  </span>
                  <span className="mt-1 block truncate text-xs text-[var(--muted)]">
                    Student ID: {booking.userId}
                  </span>
                </span>
                <StatusBadge status={booking.status} />
              </li>
            ))}
          </ActivityList>
        </section>

        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs leading-5 text-[var(--muted)]">
          Revenue is not displayed until payment records contain consistent,
          verified amounts and currency.
        </p>
      </div>
    </AdminShell>
  );
}

function StatusBar({
  label,
  value,
  percent,
  color,
  loading,
}: {
  label: string;
  value: number;
  percent: number;
  color: string;
  loading: boolean;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-[var(--muted)]">
          <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
          {label}
        </span>
        <span className="font-medium tabular-nums">
          {loading ? "—" : value.toLocaleString()}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-secondary)]">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${color}`}
          style={{ width: `${loading ? 0 : percent}%` }}
        />
      </div>
    </div>
  );
}

function ActivityList({
  title,
  href,
  empty,
  loading,
  error,
  itemCount,
  children,
}: {
  title: string;
  href: string;
  empty: string;
  loading: boolean;
  error: string;
  itemCount: number;
  children: ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        <Link
          href={href}
          className="text-xs font-semibold text-[var(--accent)] hover:underline"
        >
          View all →
        </Link>
      </div>
      {loading ? (
        <ul aria-label={`Loading ${title.toLowerCase()}`} className="mt-3 divide-y divide-[var(--border)]">
          {[0, 1, 2].map((item) => (
            <li key={item} className="flex items-center gap-3 py-4">
              <span className="h-10 w-10 animate-pulse rounded-full bg-[var(--surface-secondary)]" />
              <span className="flex-1 space-y-2">
                <span className="block h-3 w-2/3 animate-pulse rounded bg-[var(--surface-secondary)]" />
                <span className="block h-2.5 w-1/2 animate-pulse rounded bg-[var(--surface-secondary)]" />
              </span>
            </li>
          ))}
        </ul>
      ) : error ? (
        <p className="py-8 text-sm text-[var(--muted)]">
          Activity is unavailable until the error above is resolved.
        </p>
      ) : itemCount === 0 ? (
        <p className="py-8 text-sm text-[var(--muted)]">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--border)]">{children}</ul>
      )}
    </article>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const color =
    normalized === "approved"
      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      : normalized === "pending"
        ? "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400"
        : normalized === "rejected"
          ? "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
          : "border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--muted)]";

  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${color}`}
    >
      {status}
    </span>
  );
}

function getInitials(value: string) {
  const initials = value
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  return initials || "S";
}

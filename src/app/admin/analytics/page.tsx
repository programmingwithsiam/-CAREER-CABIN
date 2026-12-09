"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { adminRequest } from "@/lib/admin-client";

type DailyMetric = { date: string; students: number; bookings: number };
type Analytics = { range: string; daily: DailyMetric[] };

export default function Page() {
  const { user } = useAuth();
  const [range, setRange] = useState("7d");
  const [loadedRange, setLoadedRange] = useState<string | null>(null);
  const [data, setData] = useState<DailyMetric[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!user) return;
    adminRequest<Analytics>(user, `/api/admin/analytics?range=${range}`)
      .then((result) => {
        if (active) {
          setData(result.daily);
          setError("");
          setLoadedRange(range);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load analytics.");
          setLoadedRange(range);
        }
      });

    return () => {
      active = false;
    };
  }, [range, user]);

  const loading = loadedRange !== range;
  const maxValue = Math.max(1, ...data.flatMap((day) => [day.students, day.bookings]));
  const totalStudents = data.reduce((total, day) => total + day.students, 0);
  const totalBookings = data.reduce((total, day) => total + day.bookings, 0);

  return (
    <AdminShell title="Analytics" subtitle="Daily registrations and bookings, aggregated from Firestore timestamps.">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">Activity trends</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Only recorded data is included.</p>
          </div>
          <label className="flex items-center gap-3 text-sm text-[var(--muted)]">
            Date range
            <select
              value={range}
              onChange={(event) => setRange(event.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </label>
        </div>
        {error && <ErrorBanner message={error} />}

        <section className="grid gap-3 sm:grid-cols-2">
          <Metric label="Registrations in range" value={loading ? "—" : totalStudents.toLocaleString()} />
          <Metric label="Bookings created in range" value={loading ? "—" : totalBookings.toLocaleString()} />
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
          <h2 className="font-semibold">Daily activity</h2>
          {loading ? (
            <p className="py-12 text-center text-sm text-[var(--muted)]">Loading recorded activity...</p>
          ) : totalStudents + totalBookings === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--muted)]">
              No registrations or bookings were recorded during this date range.
            </p>
          ) : (
            <>
              <div className="mt-6 flex h-64 items-end gap-1 overflow-x-auto border-b border-[var(--border)] pb-2 sm:gap-2">
                {data.map((day) => (
                  <div key={day.date} className="flex h-full min-w-7 flex-1 flex-col items-center justify-end gap-2 sm:min-w-0">
                    <div className="flex h-[80%] w-full items-end justify-center gap-0.5 sm:gap-1">
                      <div
                        aria-label={`${day.students} registrations`}
                        title={`${day.students} registrations`}
                        className="w-1/2 rounded-t bg-[var(--accent)]"
                        style={{ height: `${(day.students / maxValue) * 100}%` }}
                      />
                      <div
                        aria-label={`${day.bookings} bookings`}
                        title={`${day.bookings} bookings`}
                        className="w-1/2 rounded-t bg-emerald-500"
                        style={{ height: `${(day.bookings / maxValue) * 100}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-[var(--muted)] sm:text-[10px]">
                      {new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { month: "numeric", day: "numeric" })}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-5 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-[var(--accent)]" /> Registrations</span>
                <span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Bookings</span>
              </div>
            </>
          )}
        </section>

        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
          Revenue and membership analytics are not shown because those data sources are not configured in the current project.
        </p>
      </div>
    </AdminShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-3 text-3xl font-semibold tabular-nums">{value}</p>
    </article>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
      {message}
    </p>
  );
}

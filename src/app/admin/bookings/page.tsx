"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { adminRequest } from "@/lib/admin-client";

type Booking = {
  id: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  title: string;
  subject: string;
  status: string;
  date: string;
  timeSlot: string;
  seatId: string;
  adminNote: string;
  createdAt: string | null;
};

type BookingPage = { bookings: Booking[] };
type Decision = { booking: Booking; status: "approved" | "rejected" };

export default function Page() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState("");

  const loadBookings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<BookingPage>(user, "/api/admin/bookings");
      setBookings(result.bookings);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load bookings.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    adminRequest<BookingPage>(user, "/api/admin/bookings")
      .then((result) => {
        if (active) setBookings(result.bookings);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load bookings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const visibleBookings = useMemo(() => bookings.filter((booking) => {
    const text = `${booking.title} ${booking.studentName} ${booking.studentEmail} ${booking.userId}`.toLowerCase();
    return (
      text.includes(search.toLowerCase()) &&
      (statusFilter === "all" || booking.status === statusFilter)
    );
  }), [bookings, search, statusFilter]);

  async function submitDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !decision) return;
    setSaving(true);
    setError("");
    try {
      await adminRequest(user, "/api/admin/bookings/status", {
        method: "POST",
        body: JSON.stringify({
          userId: decision.booking.userId,
          bookingId: decision.booking.id,
          status: decision.status,
          note,
        }),
      });
      setDecision(null);
      setNote("");
      await loadBookings();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update booking status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell title="Bookings" subtitle="Review real student requests. Approval checks seat inventory transactionally.">
      <div className="space-y-5">
        <section className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="booking-search">Search bookings</label>
          <input
            id="booking-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, student, email, or UID"
            className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm outline-none focus:border-[var(--accent)]"
          />
          <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
            Status
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[var(--foreground)]"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
        </section>

        {error && <ErrorBanner message={error} />}

        <section aria-label="Booking requests" className="space-y-3">
          {loading ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
              Loading booking requests...
            </p>
          ) : visibleBookings.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-14 text-center">
              <h2 className="font-semibold">No booking requests found</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Try another filter or wait for a student request.
              </p>
            </div>
          ) : visibleBookings.map((booking) => {
            const canApprove = Boolean(booking.date && booking.timeSlot && booking.seatId);
            return (
              <article key={`${booking.userId}-${booking.id}`} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{booking.title || "Booking request"}</h2>
                      <span className="rounded-full bg-[var(--surface-secondary)] px-2.5 py-1 text-xs capitalize">
                        {booking.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm">{booking.studentName || "Student name not provided"}</p>
                    <p className="mt-1 break-all text-xs text-[var(--muted)]">
                      {booking.studentEmail || booking.userId}
                    </p>
                    <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-4">
                      <Field label="Requested date" value={booking.date || "Not provided"} />
                      <Field label="Time slot" value={booking.timeSlot || "Not provided"} />
                      <Field label="Seat" value={booking.seatId || "Not provided"} />
                      <Field label="Submitted" value={formatDate(booking.createdAt)} />
                    </dl>
                    {booking.adminNote && (
                      <p className="mt-4 text-xs text-[var(--muted)]">Admin note: {booking.adminNote}</p>
                    )}
                    {booking.status === "pending" && !canApprove && (
                      <p className="mt-4 text-xs text-amber-700 dark:text-amber-300">
                        Approval is blocked until this request includes a date, time slot, and seat ID.
                      </p>
                    )}
                  </div>
                  {booking.status === "pending" && (
                    <div className="flex shrink-0 gap-2">
                      <button
                        disabled={!canApprove}
                        onClick={() => {
                          setNote("");
                          setDecision({ booking, status: "approved" });
                        }}
                        title={!canApprove ? "Required booking details are missing" : undefined}
                        className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          setNote("");
                          setDecision({ booking, status: "rejected" });
                        }}
                        className="rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--surface-secondary)]"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </div>

      {decision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-decision-title"
            onSubmit={submitDecision}
            className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl sm:p-6"
          >
            <h2 id="booking-decision-title" className="text-lg font-semibold">
              {decision.status === "approved" ? "Approve booking?" : "Reject booking?"}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {decision.booking.studentName || decision.booking.userId} · {decision.booking.date} · {decision.booking.timeSlot} · Seat {decision.booking.seatId}
            </p>
            <label htmlFor="booking-note" className="mt-5 block text-sm font-medium">
              Internal note <span className="text-[var(--muted)]">(optional)</span>
            </label>
            <textarea
              id="booking-note"
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              className="mt-2 w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-sm outline-none focus:border-[var(--accent)]"
            />
            {error && <ErrorBanner message={error} />}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setDecision(null);
                  setError("");
                }}
                className="rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? "Saving..." : `Confirm ${decision.status}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className="mt-1 truncate font-medium">{value}</dd>
    </div>
  );
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : "Not recorded";
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
      {message}
    </p>
  );
}

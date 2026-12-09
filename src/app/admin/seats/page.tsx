"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { adminRequest } from "@/lib/admin-client";

type Seat = {
  id: string;
  label: string;
  enabled: boolean;
  status: string;
};

type SeatList = { seats: Seat[] };

export default function Page() {
  const { user } = useAuth();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [seatId, setSeatId] = useState("");
  const [label, setLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingSeat, setUpdatingSeat] = useState("");
  const [error, setError] = useState("");

  const loadSeats = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<SeatList>(user, "/api/admin/seats");
      setSeats(result.seats);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load seat inventory.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    adminRequest<SeatList>(user, "/api/admin/seats")
      .then((result) => {
        if (active) setSeats(result.seats);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load seat inventory.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function createSeat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    setError("");
    try {
      await adminRequest(user, "/api/admin/seats", {
        method: "POST",
        body: JSON.stringify({ seatId, label }),
      });
      setSeatId("");
      setLabel("");
      await loadSeats();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create seat.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleSeat(seat: Seat) {
    if (!user) return;
    setUpdatingSeat(seat.id);
    setError("");
    const enable = !seat.enabled;
    try {
      await adminRequest(user, "/api/admin/seats/status", {
        method: "PATCH",
        body: JSON.stringify({
          seatId: seat.id,
          enabled: enable,
          status: enable ? "available" : "maintenance",
        }),
      });
      await loadSeats();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update seat status.");
    } finally {
      setUpdatingSeat("");
    }
  }

  return (
    <AdminShell title="Seats" subtitle="Manage the seat inventory used by booking requests.">
      <div className="space-y-5">
        <form onSubmit={createSeat} className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-[1fr_1.5fr_auto] sm:p-5">
          <label className="text-sm">
            Seat ID
            <input
              required
              maxLength={32}
              pattern="[A-Za-z0-9_-]+"
              value={seatId}
              onChange={(event) => setSeatId(event.target.value)}
              placeholder="A-01"
              className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-3 text-sm outline-none focus:border-[var(--accent)]"
            />
            <span className="mt-1 block text-xs text-[var(--muted)]">Letters, numbers, _ and - only</span>
          </label>
          <label className="text-sm">
            Display label
            <input
              required
              maxLength={80}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Window seat 1"
              className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-3 text-sm outline-none focus:border-[var(--accent)]"
            />
          </label>
          <button
            disabled={saving}
            className="self-end rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Adding..." : "Add seat"}
          </button>
        </form>

        {error && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        )}

        <section aria-label="Seat inventory" className="space-y-3">
          {loading ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
              Loading seats...
            </p>
          ) : seats.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-14 text-center">
              <h2 className="font-semibold">No seats configured</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">Add the real seat inventory before accepting bookings.</p>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {seats.map((seat) => (
                <li key={seat.id} className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{seat.label}</p>
                    <p className="mt-1 text-xs text-[var(--muted)]">ID: {seat.id}</p>
                    <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs capitalize ${
                      seat.enabled && seat.status === "available"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    }`}>
                      {!seat.enabled ? "Disabled" : seat.status}
                    </span>
                  </div>
                  <button
                    disabled={updatingSeat === seat.id}
                    onClick={() => void toggleSeat(seat)}
                    className="shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-secondary)] disabled:opacity-60"
                  >
                    {updatingSeat === seat.id ? "Saving..." : seat.enabled ? "Set maintenance" : "Enable"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminShell>
  );
}

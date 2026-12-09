"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { adminRequest } from "@/lib/admin-client";

type AuditEvent = {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  target: string;
  previousStatus: string;
  newStatus: string;
  createdAt: string | null;
};

export default function Page() {
  const { user } = useAuth();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!user) return;
    adminRequest<{ events: AuditEvent[] }>(user, "/api/admin/audit")
      .then((result) => {
        if (active) setEvents(result.events);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load audit events.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <AdminShell title="Audit log" subtitle="Immutable operational actions recorded by trusted admin APIs.">
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      <section aria-label="Admin audit events" className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        {loading ? (
          <p className="p-8 text-center text-sm text-[var(--muted)]">Loading audit events...</p>
        ) : events.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-[var(--muted)]">
            No admin actions have been recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {events.map((event) => (
              <li key={event.id} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
                <div className="min-w-0">
                  <p className="font-medium">{event.action || "Admin action"}</p>
                  <p className="mt-1 break-all text-xs text-[var(--muted)]">{event.target}</p>
                  <p className="mt-1 break-all text-xs text-[var(--muted)]">
                    {event.actorEmail || event.actorUid}
                    {event.previousStatus || event.newStatus
                      ? ` · ${event.previousStatus || "new"} → ${event.newStatus || "updated"}`
                      : ""}
                  </p>
                </div>
                <time className="text-xs text-[var(--muted)]">{formatDate(event.createdAt)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : "Time not recorded";
}

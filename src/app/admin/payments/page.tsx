"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { adminRequest } from "@/lib/admin-client";

type Payment = {
  id: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  method: string;
  transactionId: string;
  amount: number | null;
  currency: string;
  status: string;
  adminNote: string;
  hasScreenshot: boolean;
  submittedAt: string | null;
};

type PaymentList = { payments: Payment[] };
type Decision = { payment: Payment; status: "verified" | "rejected" };

export default function Page() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState("");

  const loadPayments = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<PaymentList>(user, "/api/admin/payments");
      setPayments(result.payments);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load payment records.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    adminRequest<PaymentList>(user, "/api/admin/payments")
      .then((result) => {
        if (active) setPayments(result.payments);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load payment records.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const visiblePayments = useMemo(() => payments.filter((payment) => {
    const text = `${payment.transactionId} ${payment.studentName} ${payment.studentEmail} ${payment.userId}`.toLowerCase();
    return text.includes(search.toLowerCase()) &&
      (statusFilter === "all" || payment.status === statusFilter);
  }), [payments, search, statusFilter]);

  async function submitDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !decision) return;
    setSaving(true);
    setError("");
    try {
      await adminRequest(user, "/api/admin/payments/status", {
        method: "POST",
        body: JSON.stringify({
          paymentId: decision.payment.id,
          status: decision.status,
          note,
        }),
      });
      setDecision(null);
      setNote("");
      await loadPayments();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update payment status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell title="Payments" subtitle="Review real submissions; verify against the payment provider, not a screenshot alone.">
      <div className="space-y-5">
        <section className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="payment-search">Search payments</label>
          <input
            id="payment-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search transaction ID, student, email, or UID"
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
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
        </section>

        {error && <ErrorBanner message={error} />}

        <section aria-label="Payment submissions" className="space-y-3">
          {loading ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
              Loading payment records...
            </p>
          ) : visiblePayments.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-14 text-center">
              <h2 className="font-semibold">No payment submissions found</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Records will appear here when the payment submission backend writes to the payments collection.
              </p>
            </div>
          ) : visiblePayments.map((payment) => (
            <article key={payment.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{payment.studentName || "Student name not provided"}</h2>
                    <span className="rounded-full bg-[var(--surface-secondary)] px-2.5 py-1 text-xs capitalize">{payment.status}</span>
                  </div>
                  <p className="mt-1 break-all text-xs text-[var(--muted)]">
                    {payment.studentEmail || payment.userId}
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-3">
                    <Field label="Submitted amount" value={formatAmount(payment.amount, payment.currency)} />
                    <Field label="Method" value={payment.method} />
                    <Field label="Transaction ID" value={payment.transactionId || "Not provided"} />
                    <Field label="Submitted" value={formatDate(payment.submittedAt)} />
                    <Field label="Proof" value={payment.hasScreenshot ? "Private file attached" : "No file attached"} />
                  </dl>
                  {payment.adminNote && <p className="mt-4 text-xs text-[var(--muted)]">Admin note: {payment.adminNote}</p>}
                </div>
                {payment.status === "pending" && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => {
                        setNote("");
                        setDecision({ payment, status: "verified" });
                      }}
                      className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
                    >
                      Verify
                    </button>
                    <button
                      onClick={() => {
                        setNote("");
                        setDecision({ payment, status: "rejected" });
                      }}
                      className="rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--surface-secondary)]"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>
      </div>

      {decision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-decision-title"
            onSubmit={submitDecision}
            className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl sm:p-6"
          >
            <h2 id="payment-decision-title" className="text-lg font-semibold">
              {decision.status === "verified" ? "Verify payment?" : "Reject payment?"}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Confirm the transaction with the payment provider. A screenshot alone is not verification.
            </p>
            <label htmlFor="payment-note" className="mt-5 block text-sm font-medium">
              {decision.status === "verified" ? "Provider verification reference" : "Reason or internal note"}
            </label>
            <textarea
              id="payment-note"
              required={decision.status === "verified"}
              minLength={decision.status === "verified" ? 4 : undefined}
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
      <dd className="mt-1 break-all font-medium">{value}</dd>
    </div>
  );
}

function formatAmount(amount: number | null, currency: string) {
  if (amount === null) return "Not provided";
  const formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(amount);
  return currency ? `${formatted} ${currency}` : `${formatted} (currency not set)`;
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

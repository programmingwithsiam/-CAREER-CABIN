"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { adminRequest } from "@/lib/admin-client";

type Student = {
  uid: string;
  displayName: string;
  email: string;
  role: string;
  accountStatus: string;
  membershipStatus: string;
  createdAt: string | null;
};

type StudentPage = {
  students: Student[];
  nextCursor: string | null;
};

type StudentDetails = {
  profile: {
    uid: string;
    displayName: string;
    email: string;
    role: string;
    membershipStatus: string;
    createdAt: string | null;
  };
  bookings: { id: string; title: string; status: string; date: string; createdAt: string | null }[];
  courseProgress: { id: string; title: string; status: string }[];
  studySessions: { id: string; title: string; createdAt: string | null }[];
  testResults: { id: string; score: number | null; createdAt: string | null }[];
  payments: { id: string; amount: number | null; currency: string; status: string; method: string; submittedAt: string | null }[];
};

export default function Page() {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [membershipFilter, setMembershipFilter] = useState("all");
  const [detailLoading, setDetailLoading] = useState(false);
  const [studentDetails, setStudentDetails] = useState<StudentDetails | null>(null);

  const loadStudents = useCallback(async (nextCursor?: string, append = false) => {
    if (!user) return;
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError("");

    try {
      const query = nextCursor ? `?cursor=${encodeURIComponent(nextCursor)}` : "";
      const page = await adminRequest<StudentPage>(user, `/api/admin/students${query}`);
      setStudents((current) => append ? [...current, ...page.students] : page.students);
      setCursor(page.nextCursor);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load student records.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    adminRequest<StudentPage>(user, "/api/admin/students")
      .then((page) => {
        if (!active) return;
        setStudents(page.students);
        setCursor(page.nextCursor);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load student records.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const visibleStudents = students.filter((student) => {
    const text = `${student.displayName} ${student.email}`.toLowerCase();
    return (
      text.includes(search.toLowerCase()) &&
      (accountFilter === "all" || student.accountStatus === accountFilter) &&
      (membershipFilter === "all" || student.membershipStatus === membershipFilter)
    );
  });

  async function viewDetails(uid: string) {
    if (!user) return;
    setDetailLoading(true);
    setError("");
    try {
      const details = await adminRequest<StudentDetails>(
        user,
        `/api/admin/student-detail?uid=${encodeURIComponent(uid)}`
      );
      setStudentDetails(details);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load student details.");
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <AdminShell title="Students" subtitle="Student directory from verified Firestore profiles.">
      <div className="space-y-5">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
            <label className="sr-only" htmlFor="student-search">Search students</label>
            <input
              id="student-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search loaded students by name or email"
              className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent)]"
            />
            <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
              Account
              <select
                value={accountFilter}
                onChange={(event) => setAccountFilter(event.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[var(--foreground)]"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="not recorded">Not recorded</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
              Membership
              <select
                value={membershipFilter}
                onChange={(event) => setMembershipFilter(event.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[var(--foreground)]"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="not set">Not set</option>
              </select>
            </label>
          </div>
          <p className="mt-3 text-xs text-[var(--muted)]">
            Search and filters apply to the {students.length} profiles currently loaded.
          </p>
        </section>

        {error && <ErrorBanner message={error} />}

        <section aria-label="Student directory" className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          {loading ? (
            <p className="p-8 text-center text-sm text-[var(--muted)]">Loading student records...</p>
          ) : visibleStudents.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <h2 className="font-semibold">No matching student records</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Try changing the filters or check back after students register.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="bg-[var(--surface-secondary)] text-xs text-[var(--muted)]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Student</th>
                      <th className="px-5 py-3 font-medium">Membership</th>
                      <th className="px-5 py-3 font-medium">Account</th>
                      <th className="px-5 py-3 font-medium">Registered</th>
                      <th className="px-5 py-3 font-medium">UID</th>
                      <th className="px-5 py-3 font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {visibleStudents.map((student) => (
                      <tr key={student.uid}>
                        <td className="px-5 py-4">
                          <p className="font-medium">{student.displayName || "Name not provided"}</p>
                          <p className="mt-1 text-xs text-[var(--muted)]">{student.email || "Email not provided"}</p>
                        </td>
                        <td className="px-5 py-4 capitalize">{student.membershipStatus}</td>
                        <td className="px-5 py-4 capitalize">{student.accountStatus}</td>
                        <td className="px-5 py-4 text-[var(--muted)]">{formatDate(student.createdAt)}</td>
                        <td className="max-w-40 truncate px-5 py-4 font-mono text-xs text-[var(--muted)]">{student.uid}</td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => void viewDetails(student.uid)}
                            className="rounded-md border border-[var(--border)] px-3 py-2 text-xs hover:bg-[var(--surface-secondary)]"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-[var(--border)] md:hidden">
                {visibleStudents.map((student) => (
                  <li key={student.uid} className="space-y-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{student.displayName || "Name not provided"}</p>
                      <p className="truncate text-sm text-[var(--muted)]">{student.email || "Email not provided"}</p>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div><dt className="text-[var(--muted)]">Membership</dt><dd className="mt-1 capitalize">{student.membershipStatus}</dd></div>
                      <div><dt className="text-[var(--muted)]">Account</dt><dd className="mt-1 capitalize">{student.accountStatus}</dd></div>
                      <div><dt className="text-[var(--muted)]">Registered</dt><dd className="mt-1">{formatDate(student.createdAt)}</dd></div>
                      <div className="min-w-0"><dt className="text-[var(--muted)]">UID</dt><dd className="mt-1 truncate font-mono">{student.uid}</dd></div>
                    </dl>
                    <button
                      onClick={() => void viewDetails(student.uid)}
                      className="rounded-md border border-[var(--border)] px-3 py-2 text-xs hover:bg-[var(--surface-secondary)]"
                    >
                      View profile details
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {cursor && (
          <div className="text-center">
            <button
              disabled={loadingMore}
              onClick={() => void loadStudents(cursor, true)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-medium hover:bg-[var(--surface-secondary)] disabled:opacity-60"
            >
              {loadingMore ? "Loading..." : "Load more students"}
            </button>
          </div>
        )}
      </div>
      {(studentDetails || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-details-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="student-details-title" className="text-lg font-semibold">Student profile</h2>
                {studentDetails && (
                  <p className="mt-1 break-all text-sm text-[var(--muted)]">
                    {studentDetails.profile.displayName || studentDetails.profile.email}
                  </p>
                )}
              </div>
              <button
                onClick={() => setStudentDetails(null)}
                className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
              >
                Close
              </button>
            </div>
            {detailLoading ? (
              <p className="py-12 text-center text-sm text-[var(--muted)]">Loading student activity...</p>
            ) : studentDetails ? (
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                <DetailList title="Profile">
                  <p>Email: {studentDetails.profile.email || "Not provided"}</p>
                  <p>Membership: {studentDetails.profile.membershipStatus}</p>
                  <p>Registered: {formatDate(studentDetails.profile.createdAt)}</p>
                  <p className="break-all font-mono text-xs">UID: {studentDetails.profile.uid}</p>
                </DetailList>
                <DetailList title="Bookings">
                  {studentDetails.bookings.length ? studentDetails.bookings.map((booking) => (
                    <p key={booking.id}>{booking.title || "Booking"} · {booking.status} · {booking.date || "Date not set"}</p>
                  )) : <p>No booking history recorded.</p>}
                </DetailList>
                <DetailList title="Course progress">
                  {studentDetails.courseProgress.length ? studentDetails.courseProgress.map((course) => (
                    <p key={course.id}>{course.title} · {course.status}</p>
                  )) : <p>No course progress recorded.</p>}
                </DetailList>
                <DetailList title="Study activity and tests">
                  <p>{studentDetails.studySessions.length} recent study sessions</p>
                  <p>{studentDetails.testResults.length} recent test results</p>
                  {studentDetails.testResults.slice(0, 5).map((test) => (
                    <p key={test.id}>Score: {test.score ?? "Not recorded"} · {formatDate(test.createdAt)}</p>
                  ))}
                </DetailList>
                <DetailList title="Payments">
                  {studentDetails.payments.length ? studentDetails.payments.map((payment) => (
                    <p key={payment.id}>
                      {payment.status} · {payment.method} · {formatAmount(payment.amount, payment.currency)} · {formatDate(payment.submittedAt)}
                    </p>
                  )) : <p>No payment history recorded.</p>}
                </DetailList>
              </div>
            ) : null}
          </section>
        </div>
      )}
    </AdminShell>
  );
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "Not recorded";
}

function formatAmount(amount: number | null, currency: string) {
  if (amount === null) return "Amount not provided";
  const formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(amount);
  return currency ? `${formatted} ${currency}` : `${formatted} (currency not set)`;
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
      {message}
    </p>
  );
}

function DetailList({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 text-sm">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="space-y-2 break-words text-[var(--muted)]">{children}</div>
    </section>
  );
}

import { Timestamp, type Query } from "firebase-admin/firestore";
import { AdminApiError, withAdmin } from "@/lib/admin-server";

export async function GET(request: Request) {
  return withAdmin(request, async ({ db }) => {
    const range = new URL(request.url).searchParams.get("range") ?? "all";
    if (!["all", "7d", "30d"].includes(range)) {
      throw new AdminApiError("Choose a supported date range.", 400);
    }

    const start =
      range === "all"
        ? null
        : Timestamp.fromDate(
            new Date(Date.now() - (range === "7d" ? 7 : 30) * 24 * 60 * 60 * 1000)
          );
    const applyRange = (query: Query) =>
      start ? query.where("createdAt", ">=", start) : query;

    const [
      students,
      bookings,
      pendingBookings,
      approvedBookings,
      payments,
      pendingPayments,
      verifiedPayments,
      seats,
      enabledSeats,
      recentStudents,
      recentBookings,
    ] = await Promise.all([
      applyRange(db.collection("users")).count().get(),
      applyRange(db.collectionGroup("bookings")).count().get(),
      applyRange(db.collectionGroup("bookings"))
        .where("status", "==", "pending")
        .count()
        .get(),
      applyRange(db.collectionGroup("bookings"))
        .where("status", "==", "approved")
        .count()
        .get(),
      db.collection("payments").count().get(),
      db.collection("payments").where("status", "==", "pending").count().get(),
      db.collection("payments").where("status", "==", "verified").count().get(),
      db.collection("seats").count().get(),
      db.collection("seats").where("enabled", "==", true).count().get(),
      applyRange(db.collection("users"))
        .orderBy("createdAt", "desc")
        .limit(5)
        .get(),
      applyRange(db.collectionGroup("bookings"))
        .orderBy("createdAt", "desc")
        .limit(5)
        .get(),
    ]);

    return {
      students: students.data().count,
      bookings: bookings.data().count,
      pendingBookings: pendingBookings.data().count,
      approvedBookings: approvedBookings.data().count,
      payments: payments.data().count,
      pendingPayments: pendingPayments.data().count,
      verifiedPayments: verifiedPayments.data().count,
      seats: seats.data().count,
      enabledSeats: enabledSeats.data().count,
      recentStudents: recentStudents.docs.map((document) => {
        const data = document.data();
        return {
          uid: document.id,
          name: typeof data.displayName === "string" ? data.displayName : "",
          email: typeof data.email === "string" ? data.email : "",
        };
      }),
      recentBookings: recentBookings.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          userId: document.ref.parent.parent?.id ?? "",
          title: typeof data.title === "string" ? data.title : "",
          status: typeof data.status === "string" ? data.status : "not recorded",
        };
      }),
    };
  });
}

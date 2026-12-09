import { Timestamp } from "firebase-admin/firestore";
import { AdminApiError, withAdmin } from "@/lib/admin-server";

export async function GET(request: Request) {
  return withAdmin(request, async ({ db }) => {
    const rawRange = new URL(request.url).searchParams.get("range") ?? "7d";
    if (rawRange !== "7d" && rawRange !== "30d") {
      throw new AdminApiError("Choose a 7-day or 30-day analytics range.", 400);
    }

    const days = rawRange === "7d" ? 7 : 30;
    const today = new Date();
    const start = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - days + 1)
    );
    const daily = await Promise.all(
      Array.from({ length: days }, async (_, index) => {
        const from = new Date(start);
        from.setUTCDate(start.getUTCDate() + index);
        const until = new Date(from);
        until.setUTCDate(until.getUTCDate() + 1);
        const fromTimestamp = Timestamp.fromDate(from);
        const untilTimestamp = Timestamp.fromDate(until);

        const [students, bookings] = await Promise.all([
          db
            .collection("users")
            .where("createdAt", ">=", fromTimestamp)
            .where("createdAt", "<", untilTimestamp)
            .count()
            .get(),
          db
            .collectionGroup("bookings")
            .where("createdAt", ">=", fromTimestamp)
            .where("createdAt", "<", untilTimestamp)
            .count()
            .get(),
        ]);

        return {
          date: from.toISOString().slice(0, 10),
          students: students.data().count,
          bookings: bookings.data().count,
        };
      })
    );

    return { range: rawRange, daily };
  });
}

import { withAdmin } from "@/lib/admin-server";

export async function GET(request: Request) {
  return withAdmin(request, async ({ db }) => {
    const snapshot = await db
      .collectionGroup("bookings")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();
    const userIds = [...new Set(
      snapshot.docs
        .map((document) => document.ref.parent.parent?.id)
        .filter((userId): userId is string => Boolean(userId))
    )];
    const userSnapshots = await Promise.all(
      userIds.map((userId) => db.collection("users").doc(userId).get())
    );
    const students = new Map(
      userSnapshots.map((document) => {
        const data = document.data() ?? {};
        return [
          document.id,
          {
            name: typeof data.displayName === "string" ? data.displayName : "",
            email: typeof data.email === "string" ? data.email : "",
          },
        ];
      })
    );

    return {
      bookings: snapshot.docs.map((document) => {
        const data = document.data();
        const createdAt = data.createdAt;
        const userId = document.ref.parent.parent?.id ?? "";
        return {
          id: document.id,
          userId,
          studentName: students.get(userId)?.name ?? "",
          studentEmail: students.get(userId)?.email ?? "",
          title: typeof data.title === "string" ? data.title : "",
          subject: typeof data.subject === "string" ? data.subject : "",
          status: typeof data.status === "string" ? data.status : "not recorded",
          date: typeof data.date === "string" ? data.date : "",
          timeSlot: typeof data.timeSlot === "string" ? data.timeSlot : "",
          seatId: typeof data.seatId === "string" ? data.seatId : "",
          adminNote: typeof data.adminNote === "string" ? data.adminNote : "",
          createdAt:
            createdAt && typeof createdAt.toDate === "function"
              ? createdAt.toDate().toISOString()
              : null,
        };
      }),
    };
  });
}

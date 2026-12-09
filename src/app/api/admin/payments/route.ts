import { withAdmin } from "@/lib/admin-server";

export async function GET(request: Request) {
  return withAdmin(request, async ({ db }) => {
    const snapshot = await db.collection("payments").limit(100).get();
    const userIds = [...new Set(
      snapshot.docs
        .map((document) => document.data().userId)
        .filter((userId): userId is string => typeof userId === "string" && Boolean(userId))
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
      payments: snapshot.docs.map((document) => {
        const data = document.data();
        const userId = typeof data.userId === "string" ? data.userId : "";
        const submittedAt = data.submittedAt ?? data.createdAt;
        return {
          id: document.id,
          userId,
          studentName: students.get(userId)?.name ?? "",
          studentEmail: students.get(userId)?.email ?? "",
          method: typeof data.method === "string" ? data.method : "Not provided",
          transactionId:
            typeof data.transactionId === "string" ? data.transactionId : "",
          amount: typeof data.amount === "number" ? data.amount : null,
          currency: typeof data.currency === "string" ? data.currency : "",
          status: typeof data.status === "string" ? data.status : "not recorded",
          adminNote: typeof data.adminNote === "string" ? data.adminNote : "",
          hasScreenshot: typeof data.screenshotPath === "string",
          submittedAt:
            submittedAt && typeof submittedAt.toDate === "function"
              ? submittedAt.toDate().toISOString()
              : null,
        };
      }),
    };
  });
}

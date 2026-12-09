import { withAdmin } from "@/lib/admin-server";

export async function GET(request: Request) {
  return withAdmin(request, async ({ db }) => {
    const snapshot = await db
      .collection("adminAuditLogs")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    return {
      events: snapshot.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          actorUid: typeof data.actorUid === "string" ? data.actorUid : "",
          actorEmail: typeof data.actorEmail === "string" ? data.actorEmail : "",
          action: typeof data.action === "string" ? data.action : "",
          target: typeof data.target === "string" ? data.target : "",
          previousStatus:
            typeof data.previousStatus === "string" ? data.previousStatus : "",
          newStatus: typeof data.newStatus === "string" ? data.newStatus : "",
          createdAt:
            data.createdAt && typeof data.createdAt.toDate === "function"
              ? data.createdAt.toDate().toISOString()
              : null,
        };
      }),
    };
  });
}

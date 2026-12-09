import { FieldPath } from "firebase-admin/firestore";
import { withAdmin } from "@/lib/admin-server";

const pageSize = 50;

export async function GET(request: Request) {
  return withAdmin(request, async ({ db }) => {
    const cursor = new URL(request.url).searchParams.get("cursor");
    let query = db.collection("users").orderBy(FieldPath.documentId()).limit(pageSize + 1);
    if (cursor) {
      query = query.startAfter(cursor);
    }

    const snapshot = await query.get();
    const hasMore = snapshot.docs.length > pageSize;
    const documents = snapshot.docs.slice(0, pageSize);

    return {
      students: documents.map((document) => {
        const data = document.data();
        const createdAt = data.createdAt;
        return {
          uid: document.id,
          displayName: typeof data.displayName === "string" ? data.displayName : "",
          email: typeof data.email === "string" ? data.email : "",
          photoURL: typeof data.photoURL === "string" ? data.photoURL : "",
          role: typeof data.role === "string" ? data.role : "student",
          accountStatus:
            typeof data.accountStatus === "string"
              ? data.accountStatus
              : "not recorded",
          membershipStatus:
            typeof data.membershipStatus === "string"
              ? data.membershipStatus
              : "not set",
          createdAt:
            createdAt && typeof createdAt.toDate === "function"
              ? createdAt.toDate().toISOString()
              : null,
        };
      }),
      nextCursor: hasMore ? documents.at(-1)?.id ?? null : null,
    };
  });
}

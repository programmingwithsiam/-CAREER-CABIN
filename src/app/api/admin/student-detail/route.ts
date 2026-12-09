import { AdminApiError, withAdmin } from "@/lib/admin-server";

function toIso(value: unknown) {
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
  }
  return null;
}

export async function GET(request: Request) {
  return withAdmin(request, async ({ db }) => {
    const uid = new URL(request.url).searchParams.get("uid");
    if (!uid || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) {
      throw new AdminApiError("A valid Firebase user ID is required.", 400);
    }

    const userRef = db.collection("users").doc(uid);
    const userSnapshot = await userRef.get();
    if (!userSnapshot.exists) {
      throw new AdminApiError("Student record not found.", 404);
    }

    const [bookings, courseProgress, studySessions, testResults, payments] =
      await Promise.all([
        userRef.collection("bookings").orderBy("createdAt", "desc").limit(20).get(),
        userRef.collection("courseProgress").limit(20).get(),
        userRef.collection("studySessions").orderBy("createdAt", "desc").limit(20).get(),
        userRef.collection("testResults").orderBy("createdAt", "desc").limit(20).get(),
        db.collection("payments").where("userId", "==", uid).limit(20).get(),
      ]);

    const profile = userSnapshot.data() ?? {};
    return {
      profile: {
        uid,
        displayName: typeof profile.displayName === "string" ? profile.displayName : "",
        email: typeof profile.email === "string" ? profile.email : "",
        role: typeof profile.role === "string" ? profile.role : "student",
        membershipStatus:
          typeof profile.membershipStatus === "string"
            ? profile.membershipStatus
            : "not set",
        createdAt: toIso(profile.createdAt),
      },
      bookings: bookings.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          title: typeof data.title === "string" ? data.title : "",
          status: typeof data.status === "string" ? data.status : "not recorded",
          date: typeof data.date === "string" ? data.date : "",
          createdAt: toIso(data.createdAt),
        };
      }),
      courseProgress: courseProgress.docs.map((document) => ({
        id: document.id,
        title:
          typeof document.data().title === "string"
            ? document.data().title
            : document.id,
        status:
          typeof document.data().status === "string"
            ? document.data().status
            : "not recorded",
      })),
      studySessions: studySessions.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          title: typeof data.title === "string" ? data.title : "Study session",
          createdAt: toIso(data.createdAt),
        };
      }),
      testResults: testResults.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          score: typeof data.score === "number" ? data.score : null,
          createdAt: toIso(data.createdAt),
        };
      }),
      payments: payments.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          amount: typeof data.amount === "number" ? data.amount : null,
          currency: typeof data.currency === "string" ? data.currency : "",
          status: typeof data.status === "string" ? data.status : "pending",
          method: typeof data.method === "string" ? data.method : "Not provided",
          submittedAt: toIso(data.submittedAt ?? data.createdAt),
        };
      }),
    };
  });
}

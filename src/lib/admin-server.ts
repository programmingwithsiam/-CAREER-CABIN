import type { DecodedIdToken } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export type AdminActor = {
  uid: string;
  email: string | null;
};

export async function withAdmin(
  request: Request,
  handler: (context: { actor: AdminActor; db: Firestore }) => Promise<unknown>
) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return Response.json({ error: "Sign in is required." }, { status: 401 });
  }

  try {
    let services: ReturnType<typeof getFirebaseAdmin>;
    try {
      services = getFirebaseAdmin();
    } catch (error) {
      console.error("Firebase Admin configuration error:", error);
      throw new AdminApiError(
        "The admin backend is not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON.",
        503
      );
    }

    let decoded: DecodedIdToken;
    try {
      decoded = await services.auth.verifyIdToken(token, true);
    } catch {
      throw new AdminApiError("Your sign-in session is invalid or expired.", 401);
    }

    if (!hasAdminAccess(decoded)) {
      throw new AdminApiError("Administrator access is required.", 403);
    }

    const result = await handler({
      actor: { uid: decoded.uid, email: decoded.email ?? null },
      db: services.db,
    });
    return Response.json(result);
  } catch (error) {
    if (error instanceof AdminApiError) {
      return Response.json({ error: error.message }, { status: error.status });
    }

    console.error("Admin API request failed:", error);
    return Response.json(
      { error: "The admin request failed. Please try again." },
      { status: 500 }
    );
  }
}

function hasAdminAccess(claims: DecodedIdToken) {
  return (
    claims.admin === true ||
    claims.superAdmin === true ||
    claims.role === "admin" ||
    claims.role === "super_admin"
  );
}

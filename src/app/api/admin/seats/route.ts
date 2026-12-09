import { FieldValue } from "firebase-admin/firestore";
import { AdminApiError, withAdmin } from "@/lib/admin-server";

type CreateSeatRequest = {
  seatId?: unknown;
  label?: unknown;
};

export async function GET(request: Request) {
  return withAdmin(request, async ({ db }) => {
    const snapshot = await db.collection("seats").limit(500).get();
    return {
      seats: snapshot.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          label: typeof data.label === "string" ? data.label : document.id,
          enabled: data.enabled === true,
          status: typeof data.status === "string" ? data.status : "unknown",
        };
      }),
    };
  });
}

export async function POST(request: Request) {
  return withAdmin(request, async ({ actor, db }) => {
    let body: CreateSeatRequest;
    try {
      body = (await request.json()) as CreateSeatRequest;
    } catch {
      throw new AdminApiError("Request body must be valid JSON.", 400);
    }

    const seatId =
      typeof body.seatId === "string" ? body.seatId.trim() : "";
    const label =
      typeof body.label === "string" && body.label.trim()
        ? body.label.trim()
        : seatId;
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(seatId)) {
      throw new AdminApiError(
        "Seat ID must use 1–32 letters, numbers, underscores, or hyphens.",
        400
      );
    }
    if (label.length > 80) {
      throw new AdminApiError("Seat label must be 80 characters or fewer.", 400);
    }

    const seatRef = db.collection("seats").doc(seatId);
    const auditRef = db.collection("adminAuditLogs").doc();
    await db.runTransaction(async (transaction) => {
      const current = await transaction.get(seatRef);
      if (current.exists) {
        throw new AdminApiError("That seat ID already exists.", 409);
      }

      transaction.create(seatRef, {
        label,
        enabled: true,
        status: "available",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      transaction.create(auditRef, {
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: "seat.created",
        target: seatRef.path,
        newStatus: "available",
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    return { success: true, seatId };
  });
}

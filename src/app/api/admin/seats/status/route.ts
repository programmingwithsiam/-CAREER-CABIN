import { FieldValue } from "firebase-admin/firestore";
import { AdminApiError, withAdmin } from "@/lib/admin-server";

type SeatStatusRequest = {
  seatId?: unknown;
  enabled?: unknown;
  status?: unknown;
};

export async function PATCH(request: Request) {
  return withAdmin(request, async ({ actor, db }) => {
    let body: SeatStatusRequest;
    try {
      body = (await request.json()) as SeatStatusRequest;
    } catch {
      throw new AdminApiError("Request body must be valid JSON.", 400);
    }

    const { seatId, enabled, status } = body;
    if (
      typeof seatId !== "string" ||
      !/^[A-Za-z0-9_-]{1,32}$/.test(seatId) ||
      typeof enabled !== "boolean" ||
      (status !== "available" && status !== "maintenance") ||
      (status === "available" && enabled !== true) ||
      (status === "maintenance" && enabled !== false)
    ) {
      throw new AdminApiError("Seat status information is invalid.", 400);
    }

    const seatRef = db.collection("seats").doc(seatId);
    const auditRef = db.collection("adminAuditLogs").doc();
    await db.runTransaction(async (transaction) => {
      const seatSnapshot = await transaction.get(seatRef);
      if (!seatSnapshot.exists) {
        throw new AdminApiError("Seat not found.", 404);
      }

      const activeReservations = seatRef
        .collection("availability")
        .where("reservationCount", ">", 0);
      const reservationSnapshot = await transaction.get(activeReservations);
      if ((status === "maintenance" || !enabled) && !reservationSnapshot.empty) {
        throw new AdminApiError(
          "This seat has approved bookings and cannot be disabled or put into maintenance.",
          409
        );
      }

      const previous = seatSnapshot.data()?.status ?? "unknown";
      transaction.update(seatRef, {
        enabled,
        status,
        updatedAt: FieldValue.serverTimestamp(),
      });
      transaction.create(auditRef, {
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: "seat.status_changed",
        target: seatRef.path,
        previousStatus: previous,
        newStatus: status,
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    return { success: true };
  });
}

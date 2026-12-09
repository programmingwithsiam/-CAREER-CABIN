import { FieldValue } from "firebase-admin/firestore";
import { AdminApiError, withAdmin } from "@/lib/admin-server";

type BookingStatusRequest = {
  userId?: unknown;
  bookingId?: unknown;
  status?: unknown;
  note?: unknown;
};

function getTimeRange(timeSlot: string) {
  const match = timeSlot.match(
    /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/
  );
  if (!match) return null;

  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);
  return start < end ? { start, end } : null;
}

export async function POST(request: Request) {
  return withAdmin(request, async ({ actor, db }) => {
    let body: BookingStatusRequest;
    try {
      body = (await request.json()) as BookingStatusRequest;
    } catch {
      throw new AdminApiError("Request body must be valid JSON.", 400);
    }

    const { userId, bookingId, status, note } = body;
    if (
      typeof userId !== "string" ||
      typeof bookingId !== "string" ||
      !userId.trim() ||
      !bookingId.trim()
    ) {
      throw new AdminApiError("A student ID and booking ID are required.", 400);
    }
    if (status !== "approved" && status !== "rejected") {
      throw new AdminApiError("Choose approved or rejected status.", 400);
    }
    if (note !== undefined && (typeof note !== "string" || note.length > 500)) {
      throw new AdminApiError("Admin notes must be 500 characters or fewer.", 400);
    }

    const bookingRef = db.collection("users").doc(userId).collection("bookings").doc(bookingId);
    const auditRef = db.collection("adminAuditLogs").doc();

    await db.runTransaction(async (transaction) => {
      const bookingSnapshot = await transaction.get(bookingRef);
      if (!bookingSnapshot.exists) {
        throw new AdminApiError("Booking not found.", 404);
      }

      const booking = bookingSnapshot.data() ?? {};
      if (booking.status !== "pending") {
        throw new AdminApiError("Only pending bookings can be reviewed.", 409);
      }

      let availabilityRef: FirebaseFirestore.DocumentReference | null = null;
      let availabilityReservations: Record<string, unknown>[] = [];
      let seatRef: FirebaseFirestore.DocumentReference | null = null;
      if (status === "approved") {
        const { date, timeSlot, seatId } = booking;
        const timeRange =
          typeof timeSlot === "string" ? getTimeRange(timeSlot) : null;
        const parsedDate =
          typeof date === "string" ? new Date(`${date}T00:00:00.000Z`) : null;
        if (
          typeof date !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !parsedDate ||
          Number.isNaN(parsedDate.getTime()) ||
          parsedDate.toISOString().slice(0, 10) !== date ||
          typeof timeSlot !== "string" ||
          !timeRange ||
          typeof seatId !== "string" ||
          !seatId.trim()
        ) {
          throw new AdminApiError(
            "This request needs a valid date, seat ID, and time range in HH:MM-HH:MM format.",
            409
          );
        }

        seatRef = db.collection("seats").doc(seatId);
        availabilityRef = seatRef.collection("availability").doc(date);
        const [seatSnapshot, availabilitySnapshot] = await Promise.all([
          transaction.get(seatRef),
          transaction.get(availabilityRef),
        ]);

        if (
          !seatSnapshot.exists ||
          seatSnapshot.data()?.enabled !== true ||
          seatSnapshot.data()?.status !== "available"
        ) {
          throw new AdminApiError("The selected seat is not available.", 409);
        }

        const existing = availabilitySnapshot.data()?.reservations;
        availabilityReservations = Array.isArray(existing)
          ? existing.filter(
              (reservation): reservation is Record<string, unknown> =>
                typeof reservation === "object" && reservation !== null
            )
          : [];
        for (const reservation of availabilityReservations) {
          const existingStart = reservation.startMinutes;
          const existingEnd = reservation.endMinutes;
          if (
            typeof existingStart === "number" &&
            typeof existingEnd === "number" &&
            timeRange.start < existingEnd &&
            timeRange.end > existingStart
          ) {
            throw new AdminApiError(
              "That seat is already reserved during an overlapping time range.",
              409
            );
          }
        }

        availabilityReservations.push({
          bookingId,
          userId,
          timeSlot: timeSlot.trim(),
          startMinutes: timeRange.start,
          endMinutes: timeRange.end,
        });
      }

      transaction.update(bookingRef, {
        status,
        adminNote: typeof note === "string" ? note.trim() : "",
        reviewedBy: actor.uid,
        reviewedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      if (status === "approved" && availabilityRef && seatRef) {
        transaction.set(
          availabilityRef,
          {
            seatId: booking.seatId,
            date: booking.date,
            reservations: availabilityReservations,
            reservationCount: availabilityReservations.length,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        transaction.update(seatRef, {
          lastReservedAt: FieldValue.serverTimestamp(),
        });
      }

      transaction.create(auditRef, {
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: `booking.${status}`,
        target: bookingRef.path,
        previousStatus: booking.status,
        newStatus: status,
        note: typeof note === "string" ? note.trim() : "",
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    return { success: true };
  });
}

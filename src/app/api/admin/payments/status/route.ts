import { FieldValue } from "firebase-admin/firestore";
import { AdminApiError, withAdmin } from "@/lib/admin-server";

type PaymentStatusRequest = {
  paymentId?: unknown;
  status?: unknown;
  note?: unknown;
};

export async function POST(request: Request) {
  return withAdmin(request, async ({ actor, db }) => {
    let body: PaymentStatusRequest;
    try {
      body = (await request.json()) as PaymentStatusRequest;
    } catch {
      throw new AdminApiError("Request body must be valid JSON.", 400);
    }

    const { paymentId, status, note } = body;
    if (typeof paymentId !== "string" || !paymentId.trim()) {
      throw new AdminApiError("A payment ID is required.", 400);
    }
    if (status !== "verified" && status !== "rejected") {
      throw new AdminApiError("Choose verified or rejected status.", 400);
    }
    if (
      typeof note !== "string" ||
      note.trim().length < (status === "verified" ? 4 : 0) ||
      note.length > 500
    ) {
      throw new AdminApiError(
        status === "verified"
          ? "Enter the payment-provider verification reference before verifying."
          : "Admin notes must be 500 characters or fewer.",
        400
      );
    }

    const paymentRef = db.collection("payments").doc(paymentId);
    const auditRef = db.collection("adminAuditLogs").doc();
    await db.runTransaction(async (transaction) => {
      const paymentSnapshot = await transaction.get(paymentRef);
      if (!paymentSnapshot.exists) {
        throw new AdminApiError("Payment record not found.", 404);
      }

      const payment = paymentSnapshot.data() ?? {};
      if (payment.status !== "pending") {
        throw new AdminApiError("Only pending payment records can be reviewed.", 409);
      }

      transaction.update(paymentRef, {
        status,
        adminNote: note.trim(),
        reviewedBy: actor.uid,
        reviewedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      transaction.create(auditRef, {
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: `payment.${status}`,
        target: paymentRef.path,
        previousStatus: payment.status,
        newStatus: status,
        verificationReference: status === "verified" ? note.trim() : null,
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    return { success: true };
  });
}

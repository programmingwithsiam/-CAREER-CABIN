import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const adminAppName = "career-cabin-admin";

export function getFirebaseAdmin() {
  const credentialsJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!credentialsJson) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured.");
  }

  let credentials: unknown;
  try {
    credentials = JSON.parse(credentialsJson);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
  }

  if (typeof credentials !== "object" || credentials === null) {
    throw new Error("Firebase service account credentials are invalid.");
  }

  const values = credentials as Record<string, unknown>;
  const projectId = values.project_id;
  const clientEmail = values.client_email;
  const privateKey = values.private_key;
  if (
    typeof projectId !== "string" ||
    typeof clientEmail !== "string" ||
    typeof privateKey !== "string"
  ) {
    throw new Error("Firebase service account credentials are incomplete.");
  }

  const existingApp = getApps().find((app) => app.name === adminAppName);
  const app =
    existingApp ??
    initializeApp(
      {
        credential: cert({ projectId, clientEmail, privateKey }),
        projectId,
      },
      adminAppName
    );

  return {
    auth: getAuth(app),
    db: getFirestore(app),
  };
}
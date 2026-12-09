const { cert, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

async function main() {
  const credentialsJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const targetEmail = process.env.ADMIN_TARGET_EMAIL?.trim().toLowerCase();
  if (!credentialsJson || !targetEmail) {
    throw new Error(
      "Set FIREBASE_SERVICE_ACCOUNT_JSON and ADMIN_TARGET_EMAIL before running this command."
    );
  }

  const credentials = JSON.parse(credentialsJson);
  if (
    typeof credentials.project_id !== "string" ||
    typeof credentials.client_email !== "string" ||
    typeof credentials.private_key !== "string"
  ) {
    throw new Error("The Firebase service account JSON is incomplete.");
  }

  const app = initializeApp({
    credential: cert({
      projectId: credentials.project_id,
      clientEmail: credentials.client_email,
      privateKey: credentials.private_key,
    }),
    projectId: credentials.project_id,
  });
  const auth = getAuth(app);
  const user = await auth.getUserByEmail(targetEmail);
  if (!user.emailVerified) {
    throw new Error("The target Firebase Auth account must have a verified email.");
  }

  await auth.setCustomUserClaims(user.uid, {
    ...user.customClaims,
    admin: true,
    superAdmin: true,
    role: "super_admin",
  });

  console.log(`Super Admin custom claim configured for Firebase UID ${user.uid}.`);
  console.log("The user must sign out and back in, or refresh their ID token.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Admin claim setup failed.");
  process.exitCode = 1;
});

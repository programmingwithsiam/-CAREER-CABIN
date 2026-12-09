# Career Cabin

## Secure admin setup

Admin access is determined by Firebase Authentication custom claims. Email
addresses are not used to authorize admin users. The privileged admin API
requires `FIREBASE_SERVICE_ACCOUNT_JSON` in the server environment; never put
this service account value in a `NEXT_PUBLIC_*` variable or client-side code.

To grant the Super Admin claim to an existing, email-verified Firebase Auth
user, run this from a trusted environment. The email is used only to look up
the Firebase UID during this one-time operation; access checks at login use the
custom claim, never an email comparison:

```sh
FIREBASE_SERVICE_ACCOUNT_JSON='{"project_id":"PROJECT_ID","client_email":"SERVICE_ACCOUNT_EMAIL","private_key":"PRIVATE_KEY"}' \
ADMIN_TARGET_EMAIL='verified-account@example.com' \
npm run admin:grant-super-admin
```

The script preserves existing custom claims and must only be run by an
operator authorized to manage Firebase Authentication. The target user must
refresh their ID token or sign in again for the claim to take effect.

The admin API also requires the same secret as a server-only environment
variable in the deployment platform. Admin pages backed by server APIs will
show a configuration error until it is set. Never paste the credential into
client code, source control, or `NEXT_PUBLIC_*`.

## Admin data and deployment

The current admin APIs read student profiles from `users`, booking requests
from `users/{uid}/bookings`, and operational records from the top-level
`payments`, `seats`, and `adminAuditLogs` collections. Seat reservations are
stored under `seats/{seatId}/availability/{date}`. Booking approval validates
the requested date/time/seat and checks overlapping reservations in a
Firestore transaction.

After enabling Firebase Storage, deploy Firestore and Storage rules with
`firebase deploy --only firestore,storage`. The admin Media page allows custom-
claim administrators to upload JPEG, PNG, WebP, and GIF images up to 5 MB and
copy their download URLs. The rules restrict uploads and reads to the
authenticated administrator's own media folder.

The Firestore rules prevent client-side role changes and booking approvals;
privileged admin APIs verify Firebase ID tokens and custom claims on the
server.

Course/test authoring, announcements, membership plans, student account
suspension, payment submission/storage previews, provider integrations,
business settings, and staff-scoped permissions are not configured yet. Their
admin pages show setup notices rather than sample data or inactive controls.

# Firebase backend, local development

Backend selection: Firebase for Bazar Pathai. Existing Supabase SQL is an unused historical draft. Do not deploy it. The existing Next.js demo still uses local demo data and remains unchanged.

## First milestone: authentication and data isolation

Use Firebase Authentication and Cloud Firestore. A deployed app must verify the Firebase session on the server before reading private records or performing privileged writes. Never trust the demo role switcher, a role sent from the browser, or an unverified ID token. A trusted backend owns access records, checks active status and permissions on each sensitive mutation, and creates an audit event. No client may write any collection in the initial rules. The server-side Admin SDK bypasses rules; it must check permission explicitly before touching data.

- `access/{uid}`: trusted roles and active status, readable by the owner (including blocked users for status) and super admin; clients cannot write.
- `profiles/{uid}`: private identity; only active owner and super admin can read.
- `orders/{id}`: customer-facing snapshot for the owner or operations admin. Never store a plaintext OTP here. Customer queries must filter by customer UID.
- `sellerOrders/{id}`: shop-scoped projection with only the fields required by the shop. The backend assigns seller UIDs; seller list queries must be constrained by array membership. No full customer profile or payment credential.
- `riderJobs/{id}`: assigned job only. Store minimal pickup/drop-off details; do not include the OTP secret or any payment credentials. Rider queries must filter by assigned UID.

Map the application's existing role labels to these stored permissions explicitly (customer and expat do not need an operator role; farmer/merchant get seller only after approval). Authentication alone does not activate or authorize a new account. Keep checkout and production permissions disabled until the secure setup and end-to-end tests are complete.

## Local verification only

With Firebase CLI and Java installed, from this directory: `firebase emulators:exec --only auth,firestore --project demo-bazar-pathai "node scripts/firebase-access-smoke.mjs"`. This uses only loopback addresses, dummy accounts and a demo-prefixed project ID. It does not provision a project, send SMS, read customer data, deploy rules, or take payment. The emulator may need to download its Firestore runtime the first time.

## Next milestones

1. Connect an isolated Firebase project for staging. Wire the Next.js sign-in flow and server-side sessions; test owner onboarding, logout, disabled accounts and multi-role users. No demo impersonation in a deployed auth flow.
2. Build a server-side transactions flow for stock reservation, one customer order and seller packets, rider assignment and proof of delivery. Unit-test ordering, retries, cancellation, stock release and access.
3. Add sandbox payments and approved refunds; process verified provider events only once and reconcile each COD balance. Real payments and public release require separate review and configuration.

References: https://firebase.google.com/docs/firestore/security/test-rules-emulator and https://firebase.google.com/docs/auth/admin/verify-id-tokens.

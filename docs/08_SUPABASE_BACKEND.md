# Bazar Pathai backend decision

Use Supabase (PostgreSQL, Auth, Storage) for the backend. The Firebase files are a non-deployed experiment from before this decision; do not use them for app authentication or database. Keep the existing demo independent from staging.

The opt-in /backend-auth route uses a dedicated Supabase project and an isolated server-side cookie. It does not grant access to the demo Super Admin or attach real customer data. A verified account and an explicit role assignment are separate.

Configure only a dedicated project, never any unrelated application project. Set BAZAR_STAGING_AUTH_ENABLED=true, BAZAR_STAGING_SUPABASE_URL, and BAZAR_STAGING_SUPABASE_PUBLISHABLE_KEY in a local untracked environment file. Never paste a service-role key into public app code or enable demo impersonation on a real admin route. Before production: implement session refresh, provisioning, MFA and route-specific server authorization; test separate test users.

Product image files go to a private Storage bucket. Begin with merchant-owned paths, allow access only to approved active shops, and apply content length/type limits. Review and serving to catalog users are separate. Keep image object paths in PostgreSQL and avoid logged signed URLs. Later integrate transactional reservations and stock on the order paths, then sandbox payments and refunds.

Reference: https://supabase.com/docs/guides/auth/server-side/nextjs

Staging was provisioned in ap-south-1. The two migration filenames match the registered staging versions. No existing customer or order data was copied.

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export function stagingAuthConfigured() {
  return process.env.BAZAR_STAGING_AUTH_ENABLED === "true" &&
    Boolean(process.env.BAZAR_STAGING_SUPABASE_URL && process.env.BAZAR_STAGING_SUPABASE_PUBLISHABLE_KEY);
}

export async function createStagingAuthClient() {
  if (!stagingAuthConfigured()) return null;
  const jar = await cookies();
  return createServerClient(
    process.env.BAZAR_STAGING_SUPABASE_URL!,
    process.env.BAZAR_STAGING_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: { name: "bp-staging-auth", path: "/backend-auth", sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" },
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (updates) => {
          for (const { name, value, options } of updates) {
            try { jar.set(name, value, { ...options, path: "/backend-auth", httpOnly: true }); }
            catch { /* A read-only server component cannot write cookies. Login and logout run as server actions. */ }
          }
        },
      },
    },
  );
}

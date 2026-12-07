import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Demo is client-rendered from a LocalStorage-backed store, so Cache Components / partial
  // prefetching are left off. Re-enable when pages fetch from Supabase on the server.
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

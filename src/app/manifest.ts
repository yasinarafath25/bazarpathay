import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "বাজার পাঠাই — Bazar Pathai",
    short_name: "বাজার পাঠাই",
    description: "করিমগঞ্জের স্থানীয় বাজার, এখন আপনার হাতের মুঠোয়। (Demo)",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F0",
    theme_color: "#174D36",
    lang: "bn",
    icons: [
      { src: "/icons/rider-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/rider-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/rider-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/rider-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

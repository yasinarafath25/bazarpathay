import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/layout/providers";
import { DemoBar } from "@/components/layout/demo-bar";

export const metadata: Metadata = {
  title: { default: "বাজার পাঠাই — Bazar Pathai", template: "%s · বাজার পাঠাই" },
  description: "করিমগঞ্জের স্থানীয় বাজার, এখন আপনার হাতের মুঠোয়। Demo prototype by Nine Star Technologies.",
  applicationName: "Bazar Pathai",
  appleWebApp: { capable: true, title: "বাজার পাঠাই", statusBarStyle: "default" },
  icons: { icon: "/icons/rider-favicon.png", apple: "/icons/rider-icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#174D36",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body className="min-h-screen antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
          মূল অংশে যান / Skip to content
        </a>
        <Providers>
          <DemoBar />
          {children}
        </Providers>
      </body>
    </html>
  );
}

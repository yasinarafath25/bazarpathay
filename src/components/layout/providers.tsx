"use client";

import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { useStore } from "@/lib/store";
import { Skeleton } from "@/components/ui";

/** Renders a skeleton until the persisted demo store has loaded from LocalStorage (avoids hydration mismatch). */
export function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);
  const lang = useStore((s) => s.session.lang);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client mount flag
    setReady(true);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  if (!ready) return <AppSkeleton />;
  return (
    <>
      {!online && (
        <div role="status" className="fixed inset-x-0 bottom-16 z-[70] bg-ink px-4 py-2 text-center text-sm text-white md:bottom-0">
          {lang === "bn" ? "আপনি অফলাইনে আছেন — অর্ডার ও পেমেন্ট বন্ধ থাকবে।" : "You are offline — ordering and payments are paused."}
        </div>
      )}
      {children}
      <Toaster position="top-center" richColors closeButton toastOptions={{ style: { fontFamily: "inherit" } }} />
    </>
  );
}

function AppSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="min-h-screen">
      <div className="h-8 bg-gold/40" />
      <div className="h-16 bg-primary" />
      <div className="mx-auto max-w-6xl space-y-4 p-4">
        <Skeleton className="h-44 w-full" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      </div>
    </div>
  );
}

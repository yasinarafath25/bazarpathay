import Link from "next/link";

export const metadata = { title: "অফলাইন" };

export default function OfflinePage() {
  return (
    <main id="main" className="mx-auto max-w-md px-6 py-20 text-center">
      <h1 className="text-2xl font-bold text-primary">আপনি এখন অফলাইনে আছেন</h1>
      <p className="mt-2 text-ink/70">ইন্টারনেট সংযোগ ফিরে এলে আবার চেষ্টা করুন। অফলাইনে কোনো অর্ডার বা পেমেন্ট সম্পন্ন হয় না।</p>
      <p className="mt-1 text-sm text-ink/55">You are offline. Orders and payments are never completed offline.</p>
      <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-5 font-semibold text-white">আবার চেষ্টা করুন</Link>
    </main>
  );
}

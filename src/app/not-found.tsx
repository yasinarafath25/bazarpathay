import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-md px-6 py-20 text-center">
      <p className="text-5xl font-bold text-gold">৪০৪</p>
      <h1 className="mt-2 text-2xl font-bold text-primary">পেজটি পাওয়া যায়নি</h1>
      <p className="mt-1 text-sm text-ink/60">Page not found</p>
      <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-5 font-semibold text-white">হোমে ফিরুন</Link>
    </main>
  );
}

"use client";

import { useT } from "@/lib/i18n";

export default function PrivacyPage() {
  const { t } = useT();
  const items: [string, string][] = [
    ["আমরা নাম, মোবাইল নম্বর, ডেলিভারি ঠিকানা ও অর্ডারের তথ্য সংগ্রহ করি — শুধু অর্ডার পূরণের জন্য।", "We collect name, mobile number, delivery address and order details — only to fulfil orders."],
    ["প্রাপকের ঠিকানা শুধু অর্ডারকারী, সংশ্লিষ্ট বিক্রেতা (এলাকা পর্যন্ত) ও নির্ধারিত ডেলিভারি কর্মী দেখতে পারেন।", "Recipient addresses are visible only to the buyer, the relevant seller (area level) and the assigned rider."],
    ["আমরা কার্ড নম্বর, মোবাইল ব্যাংকিং পিন বা ওটিপি সংরক্ষণ করি না; পেমেন্ট গেটওয়ে তা প্রক্রিয়া করে।", "We never store card numbers, mobile banking PINs or OTPs; payment gateways process them."],
    ["এই ডেমোতে সব তথ্য শুধু আপনার ব্রাউজারে (LocalStorage) থাকে।", "In this demo all data stays in your browser (LocalStorage)."],
  ];
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">{t("গোপনীয়তা নীতি", "Privacy policy")}</h1>
      <p className="mt-1 text-sm text-ink/60">{t("খসড়া — প্রকাশের আগে আইনি পর্যালোচনা প্রয়োজন।", "Draft — requires legal review before publication.")}</p>
      <ul className="mt-5 list-disc space-y-2 pl-5 text-ink/80">{items.map(([bn, en]) => <li key={bn}>{t(bn, en)}</li>)}</ul>
    </article>
  );
}

"use client";

import { useT } from "@/lib/i18n";

export default function TermsPage() {
  const { t } = useT();
  const items: [string, string][] = [
    ["পণ্যের মান ও পরিমাণের দায় সংশ্লিষ্ট বিক্রেতার; প্ল্যাটফর্ম বিরোধ নিষ্পত্তিতে সহায়তা করবে।", "Sellers are responsible for product quality and quantity; the platform helps resolve disputes."],
    ["বিক্রেতা গ্রহণ করার আগে অর্ডার বাতিল করা যায়। অগ্রিম পেমেন্টের রিফান্ড নীতিমালা অনুযায়ী হবে।", "Orders may be cancelled before a seller accepts. Prepaid refunds follow the refund policy."],
    ["প্রেসক্রিপশন ওষুধ বিক্রি করা হয় না।", "Prescription medicines are not sold."],
    ["দাম, কমিশন ও ফি পরিবর্তনযোগ্য এবং অর্ডারের সময়ের দাম প্রযোজ্য।", "Prices, commission and fees may change; the price at time of order applies."],
  ];
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">{t("শর্তাবলি", "Terms of use")}</h1>
      <p className="mt-1 text-sm text-ink/60">{t("খসড়া — প্রকাশের আগে আইনি পর্যালোচনা প্রয়োজন।", "Draft — requires legal review before publication.")}</p>
      <ul className="mt-5 list-disc space-y-2 pl-5 text-ink/80">{items.map(([bn, en]) => <li key={bn}>{t(bn, en)}</li>)}</ul>
    </article>
  );
}

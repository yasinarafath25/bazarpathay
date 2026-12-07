"use client";

import { useT } from "@/lib/i18n";
import { Card } from "@/components/ui";

export default function AboutPage() {
  const { t } = useT();
  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-bold">{t("আমাদের সম্পর্কে", "About us")}</h1>
      <p className="text-ink/80">{t("বাজার পাঠাই একটি হাইপারলোকাল ডিজিটাল মার্কেটপ্লেস, যা কিশোরগঞ্জের করিমগঞ্জ উপজেলার দোকান, কৃষক, ডেলিভারি কর্মী এবং দেশ-বিদেশের গ্রাহকদের এক প্ল্যাটফর্মে যুক্ত করে।", "Bazar Pathai is a hyperlocal marketplace connecting shops, farmers, riders and customers at home and abroad for Karimganj Upazila, Kishoreganj.")}</p>
      <Card className="p-5">
        <h2 className="font-semibold">{t("লক্ষ্য", "Goals")}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/75">
          <li>{t("স্থানীয় বাজার ও ক্ষুদ্র ব্যবসার ডিজিটালাইজেশন", "Digitise local markets and small businesses")}</li>
          <li>{t("প্রবাসীদের পরিবারের জন্য সহজে বাজার পাঠানো", "Let expatriates shop for their families easily")}</li>
          <li>{t("কৃষকদের সরাসরি ক্রেতার সাথে যুক্ত করা", "Connect farmers directly with buyers")}</li>
          <li>{t("স্থানীয় ডেলিভারি কর্মসংস্থান তৈরি", "Create local delivery jobs")}</li>
        </ul>
      </Card>
      <p className="text-sm text-ink/60">{t("ডেভেলপার: Nine Star Technologies। এটি একটি ডেমো প্রোটোটাইপ — সব দোকান, দাম ও পরিসংখ্যান কাল্পনিক।", "Developed by Nine Star Technologies. This is a demo prototype — all shops, prices and figures are fictional.")}</p>
    </article>
  );
}

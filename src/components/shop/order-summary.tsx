"use client";

import { useT } from "@/lib/i18n";
import type { CartTotals } from "@/lib/pricing";
import { ForeignEstimate } from "./foreign";

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between pt-2 text-lg font-bold" : "flex justify-between text-sm text-ink/75"}>
      <dt>{label}</dt>
      <dd className={strong ? "text-primary" : ""}>{value}</dd>
    </div>
  );
}

export function TotalsBlock({ totals, isExpat }: { totals: Pick<CartTotals, "subtotalMinor" | "discountMinor" | "deliveryFeeMinor" | "serviceFeeMinor" | "totalMinor" | "familyOfferStep" | "serviceFeeWaiverMinor">; isExpat?: boolean }) {
  const { t, money } = useT();
  return (
    <dl className="space-y-1.5">
      <Row label={t("পণ্যের দাম", "Subtotal")} value={money(totals.subtotalMinor)} />
      {totals.discountMinor > 0 && <Row label={totals.familyOfferStep ? t("পরিবারের বাজার ছাড়", "Family grocery discount") : t("কুপন ছাড়", "Coupon discount")} value={`-${money(totals.discountMinor)}`} />}
      <Row label={t("ডেলিভারি চার্জ", "Delivery fee")} value={totals.deliveryFeeMinor ? money(totals.deliveryFeeMinor) : t("ফ্রি", "Free")} />
      {(isExpat || totals.serviceFeeMinor > 0) && <Row label={t("প্রবাসী সার্ভিস ফি", "Expat service fee")} value={money(totals.serviceFeeMinor)} />}
      {!!totals.serviceFeeWaiverMinor && <Row label={t("পরিবারের বাজারে সার্ভিস ফি মাফ", "Family grocery service fee waived")} value={t(money(totals.serviceFeeWaiverMinor) + " বাঁচল", money(totals.serviceFeeWaiverMinor) + " saved")} />}
      <div className="border-t border-border" />
      <Row label={t("সর্বমোট", "Total")} value={money(totals.totalMinor)} strong />
      <div className="text-right"><ForeignEstimate minor={totals.totalMinor} /></div>
    </dl>
  );
}

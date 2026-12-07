"use client";

import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { Button, buttonVariants, EmptyState } from "@/components/ui";
import { PAYMENT_LABEL, useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { riderCanReadReceipt } from "@/lib/rider-receipt";

const PRINT_STYLES = `
  @page { margin: 16mm; }
  @media print {
    body:has(#rider-receipt) { min-height: 0 !important; background: white !important; }
    body:has(#rider-receipt) > :not(#rider-receipt) { display: none !important; }
    #rider-receipt { width: 100%; max-width: none; margin: 0; padding: 0; color: black; }
    #rider-receipt article { box-shadow: none; border: none; padding: 0; }
    #rider-receipt .receipt-controls { display: none !important; }
    #rider-receipt tr, #rider-receipt dl { break-inside: avoid; }
    #rider-receipt h2 { break-after: avoid; }
  }
`;

export default function RiderReceiptPage() {
  const { id } = useParams<{id: string}>();
  const { t, pick, date, n, money, lang } = useT();
  const db = useStore(s => s.db);
  const session = useStore(s => s.session);
  const order = db.orders.find(o => o.id === id);
  if (!order || !riderCanReadReceipt(session.role, session.activeRiderId, order)) {
    return <main id="main" className="mx-auto max-w-2xl p-5"><EmptyState
      title={t("রশিদটি পাওয়া যায়নি", "Receipt unavailable")}
      body={t("শুধু দায়িত্বপ্রাপ্ত রাইডার রশিদটি দেখতে পারবেন।", "Only the assigned rider can view this receipt.")}
      action={<Link className={buttonVariants()} href="/delivery">{t("ডেলিভারি ড্যাশবোর্ড", "Delivery dashboard")}</Link>}
    /></main>;
  }

  const L = lang === "bn" ? 0 : 1;
  const hasRejected = order.sellerOrders.some(s => s.status === "rejected");
  const closedWithoutDelivery = ["failed_delivery", "cancelled", "rejected"].includes(order.status);
  const amountDue = order.paymentStatus === "cod_due" && !hasRejected && !closedWithoutDelivery;
  const rows = [
    [t("পণ্যের উপমোট", "Items subtotal"), money(order.subtotalMinor)],
    [t("ছাড়", "Discount"), order.discountMinor ? "−" + money(order.discountMinor) : money(0)],
    [t("ডেলিভারি চার্জ", "Delivery fee"), money(order.deliveryFeeMinor)],
    ...(order.serviceFeeMinor > 0 ? [[t("সার্ভিস ফি", "Service fee"), money(order.serviceFeeMinor)]] : []),
    [t("অর্ডারের নথিভুক্ত মোট", "Recorded order total"), money(order.totalMinor)],
  ];

  return (
    <main id="rider-receipt" className="mx-auto max-w-3xl p-4 sm:p-8">
      <style>{PRINT_STYLES}</style>
      <div className="receipt-controls mb-3 flex flex-wrap justify-between gap-2">
        <Link className={buttonVariants({ variant: "outline" })} href="/delivery"><ArrowLeft />{t("ডেলিভারিতে ফিরুন", "Back to deliveries")}</Link>
        <Button onClick={() => window.print()}><Printer />{t("প্রিন্ট / PDF হিসেবে সেভ", "Print / Save as PDF")}</Button>
      </div>
      <p className="receipt-controls mb-4 text-sm text-ink/70">{t("প্রিন্ট মেনুতে ‘Save as PDF’ বেছে নিন। সেভ করার পর প্রয়োজন হলে গ্রাহককে নিজে পাঠাতে পারবেন।", "Choose Save as PDF in the print dialog. You can then send the saved file to the customer yourself.")}</p>
      <article className="rounded-2xl border border-border bg-white p-4 sm:p-7">
        <header className="mb-5 border-b border-border pb-4">
          <p className="mb-1 flex items-center gap-2 text-sm font-bold text-primary"><BrandMark className="h-8 w-11 shrink-0" />{t("বাজার পাঠাই", "Bazar Pathai")}</p>
          <h1 className="text-2xl font-bold">{t("অর্ডারের রশিদ", "Order receipt")} <span className="whitespace-nowrap">{order.code}</span></h1>
          <p className="text-sm">{t("অর্ডারের তারিখ", "Order date")}: {date(order.createdAt)}</p>
          <p className="text-sm">{t("পেমেন্ট", "Payment")}: {PAYMENT_LABEL[order.paymentMethod][L]} · {PAYMENT_LABEL[order.paymentStatus][L]}</p>
          <p className="mt-2 text-xs font-bold">{t("নমুনা রশিদ • প্রকৃত লেনদেনের প্রমাণ নয়", "Demo receipt • not proof of a real transaction")}</p>
        </header>
        {order.sellerOrders.map(s => {
          const seller = s.sellerType === "merchant" ? db.merchants.find(m => m.id === s.sellerId) : db.farmers.find(f => f.id === s.sellerId);
          return <section key={s.id} className="mb-5">
            <h2 className="mb-1 font-bold">{pick(seller) || t("বিক্রেতা", "Seller")}{s.status === "rejected" && " · " + t("বিক্রেতা বাতিল করেছেন", "Rejected by seller")}</h2>
            <table className="w-full table-auto text-sm">
              <thead><tr className="border-b border-border text-left"><th scope="col">{t("পণ্য", "Item")}</th><th scope="col" className="px-2 text-right">{t("পরিমাণ", "Qty")}</th><th scope="col" className="text-right">{t("দাম", "Amount")}</th></tr></thead>
              <tbody>{s.items.map((item, i) => <tr key={item.variantId + i} className="border-b border-border align-top">
                <td className="py-1.5">{t(item.nameBn, item.nameEn)}<span className="block text-xs">{item.variantLabelBn} · {money(item.unitPriceMinor)}</span></td>
                <td className="px-2 py-1.5 text-right">{n(item.qty)}</td>
                <td className="py-1.5 text-right"><span className="whitespace-nowrap">{money(item.lineTotalMinor)}</span></td>
              </tr>)}</tbody>
            </table>
          </section>;
        })}
        <dl className="ml-auto max-w-sm space-y-1 border-t border-border pt-3 text-sm">
          {rows.map(([label, val], i) => <div key={label} className={"flex justify-between gap-3 " + (i === rows.length - 1 ? "font-bold" : "")}><dt>{label}</dt><dd className="whitespace-nowrap">{val}</dd></div>)}
          {Boolean(order.advanceDeliveryFeeMinor) && <div className="flex justify-between gap-3"><dt>{t("ডেলিভারি চার্জ আগে দেওয়া (ডেমো)", "Delivery fee prepaid (demo)")}</dt><dd>{money(order.advanceDeliveryFeeMinor ?? 0)}</dd></div>}
          {amountDue && <div className="flex justify-between gap-3 font-bold"><dt>{t("ডেলিভারিতে আদায়যোগ্য", "Due on delivery")}</dt><dd className="whitespace-nowrap">{money(order.totalMinor - (order.advanceDeliveryFeeMinor ?? 0))}</dd></div>}
        </dl>
        {hasRejected && <p className="mt-3 text-sm font-semibold">{t("কিছু পণ্য বাতিল হয়েছে। নথিভুক্ত মোটকে বর্তমান আদায়যোগ্য টাকা ধরে নেবেন না।", "Some items were rejected. Do not treat the recorded total as the amount due.")}</p>}
      </article>
    </main>
  );
}

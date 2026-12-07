"use client";

import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { sellerOrdersFor } from "@/lib/db/ops";
import { Badge, Card, DemoTag, Stat } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";
import { BarCard, byDay } from "@/components/dashboard/charts";

export default function MerchantReports() {
  const { t, money, n, date, lang } = useT();
  const db = useStore((s) => s.db);
  const mid = useStore((s) => s.session.activeMerchantId);
  const rows = sellerOrdersFor(db, "merchant", mid).filter((r) => r.order.status === "delivered" && r.so.status !== "rejected");
  const gross = rows.reduce((s, r) => s + r.so.subtotalMinor, 0);
  const commission = rows.reduce((s, r) => s + r.so.commissionMinor, 0);
  const settled = db.settlements.filter((s) => s.sellerType === "merchant" && s.sellerId === mid);
  const paidOut = settled.filter((s) => s.status === "paid").reduce((a, s) => a + s.payoutMinor, 0);
  return (
    <div className="space-y-6">
      <PageTitle title={t("রিপোর্ট ও সেটেলমেন্ট", "Reports & settlements")} subtitle={t("শুধু ডেলিভারি সম্পন্ন অর্ডার ধরা হয়েছে", "Delivered orders only")} action={<DemoTag />} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("মোট বিক্রি", "Gross sales")} value={money(gross)} />
        <Stat label={t("কমিশন", "Commission")} value={money(commission)} hint={t(`বর্তমান হার ${db.settings.commissionRateBp / 100}% (অ্যাডমিন নির্ধারিত)`, `Current rate ${db.settings.commissionRateBp / 100}% (set by admin)`)} />
        <Stat label={t("নিট আয়", "Net earnings")} value={money(gross - commission)} />
        <Stat label={t("পরিশোধিত সেটেলমেন্ট", "Settled payouts")} value={money(paidOut)} />
      </div>
      <BarCard title={t("দৈনিক রাজস্ব — শেষ ৩০ দিন (৳)", "Daily revenue — last 30 days (৳)")} data={byDay(rows, (r) => r.order.createdAt, (r) => r.so.subtotalMinor, 30, new Date(), lang)} format={(v) => `৳${n(v)}`} />
      <Card className="overflow-x-auto">
        <h2 className="p-4 pb-0 font-semibold">{t("বিক্রির ইতিহাস ও কমিশন হিসাব", "Sales history & commission")}</h2>
        <table className="mt-2 w-full min-w-[560px] text-sm">
          <thead className="text-left text-ink/60"><tr><th className="p-3">{t("অর্ডার", "Order")}</th><th className="p-3">{t("তারিখ", "Date")}</th><th className="p-3 text-right">{t("বিক্রি", "Sale")}</th><th className="p-3 text-right">{t("হার", "Rate")}</th><th className="p-3 text-right">{t("কমিশন", "Commission")}</th><th className="p-3 text-right">{t("নিট", "Net")}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.so.id} className="border-t border-border">
                <td className="p-3 font-medium">{r.order.code}</td><td className="p-3">{date(r.order.createdAt)}</td>
                <td className="p-3 text-right">{money(r.so.subtotalMinor)}</td><td className="p-3 text-right">{n(r.so.commissionRateBp / 100)}%</td>
                <td className="p-3 text-right">{money(r.so.commissionMinor)}</td><td className="p-3 text-right font-semibold">{money(r.so.subtotalMinor - r.so.commissionMinor)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-ink/55">{t("এখনো কোনো সম্পন্ন বিক্রি নেই", "No completed sales yet")}</td></tr>}
          </tbody>
        </table>
      </Card>
      <Card className="p-4">
        <h2 className="font-semibold">{t("সেটেলমেন্ট ইতিহাস", "Settlement history")}</h2>
        {settled.length ? (
          <ul className="mt-2 divide-y divide-border text-sm">
            {settled.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{s.periodBn}</span>
                <span className="text-ink/60">{t("মোট", "Gross")} {money(s.grossMinor)} − {t("কমিশন", "comm.")} {money(s.commissionMinor)}</span>
                <span className="font-semibold">{money(s.payoutMinor)} <Badge>{s.status === "paid" ? t("পরিশোধিত", "Paid") : t("নির্ধারিত", "Scheduled")}</Badge></span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-sm text-ink/60">{t("এখনো কোনো সেটেলমেন্ট নেই।", "No settlements yet.")}</p>}
        <p className="mt-2 text-xs text-ink/55">{t("প্রোডাকশনে সাপ্তাহিক সেটেলমেন্ট বিকাশ/ব্যাংকে স্বয়ংক্রিয়ভাবে তৈরি হবে।", "In production, weekly settlements are generated automatically to mobile wallet/bank.")}</p>
      </Card>
    </div>
  );
}

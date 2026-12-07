"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Coins, Percent } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { sellerOrdersFor } from "@/lib/db/ops";
import { Card, EmptyState, Stat } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";
import { BarCard, byDay } from "@/components/dashboard/charts";
import { SellerOrderCard } from "@/components/dashboard/seller-order-card";

export default function MerchantHome() {
  const { t, money, n, pick, lang } = useT();
  const db = useStore((s) => s.db);
  const mid = useStore((s) => s.session.activeMerchantId);
  const shop = db.merchants.find((m) => m.id === mid);
  const rows = sellerOrdersFor(db, "merchant", mid);
  const delivered = rows.filter((r) => r.order.status === "delivered" && r.so.status !== "rejected");
  const pending = rows.filter((r) => ["pending", "accepted", "preparing"].includes(r.so.status) && !["cancelled", "rejected"].includes(r.order.status));
  const sales = delivered.reduce((s, r) => s + r.so.subtotalMinor, 0);
  const commission = delivered.reduce((s, r) => s + r.so.commissionMinor, 0);
  const lowStock = db.products.filter((p) => p.sellerType === "merchant" && p.sellerId === mid).flatMap((p) => p.variants.filter((v) => v.stock < 10).map((v) => ({ p, v })));
  const chart = byDay(delivered, (r) => r.order.createdAt, (r) => r.so.subtotalMinor, 14, new Date(), lang);
  return (
    <div>
      <PageTitle title={pick(shop)} subtitle={t("আজকের অবস্থা এক নজরে (ডেমো ডেটা)", "Your shop at a glance (demo data)")} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("মোট বিক্রি (ডেলিভারড)", "Total sales (delivered)")} value={money(sales)} icon={<Coins />} />
        <Stat label={t("চলমান অর্ডার", "Pending orders")} value={n(pending.length)} icon={<Clock />} />
        <Stat label={t("সম্পন্ন অর্ডার", "Completed orders")} value={n(delivered.length)} icon={<CheckCircle2 />} />
        <Stat label={t("প্ল্যাটফর্ম কমিশন", "Platform commission")} value={money(commission)} hint={`${t("নিট আয়", "Net")}: ${money(sales - commission)}`} icon={<Percent />} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{t("নতুন ও চলমান অর্ডার", "New & active orders")}</h2>
            <Link href="/merchant/orders" className="text-sm font-semibold text-primary">{t("সব অর্ডার", "All orders")}</Link>
          </div>
          {pending.length ? (
            <div className="space-y-3">{pending.slice(0, 3).map((r) => <SellerOrderCard key={r.so.id} order={r.order} so={r.so} />)}</div>
          ) : (
            <EmptyState icon={<CheckCircle2 />} title={t("কোনো চলমান অর্ডার নেই", "No active orders")} />
          )}
        </div>
        <div className="space-y-4">
          <BarCard title={t("দৈনিক বিক্রি — শেষ ১৪ দিন (৳)", "Daily sales — last 14 days (৳)")} data={chart} format={(v) => `৳${n(v)}`} />
          <Card className="p-4">
            <h3 className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4 text-gold" /> {t("স্টক কম", "Low stock")}</h3>
            {lowStock.length ? (
              <ul className="mt-2 space-y-1 text-sm">{lowStock.map(({ p, v }) => <li key={v.id} className="flex justify-between"><span>{pick(p)} ({lang === "bn" ? v.labelBn : v.labelEn})</span><span className="font-semibold text-[#B3261E]">{n(v.stock)}</span></li>)}</ul>
            ) : <p className="mt-1 text-sm text-ink/60">{t("সব পণ্যের স্টক ঠিক আছে।", "All products are well stocked.")}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}

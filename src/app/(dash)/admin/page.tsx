"use client";

import Link from "next/link";
import { Bike, ClipboardList, Coins, Landmark, Sprout, Store, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { ORDER_STATUS_LABEL, useT } from "@/lib/i18n";
import { platformRevenue } from "@/lib/db/ops";
import type { OrderStatus } from "@/lib/types";
import { Card, DemoTag, Stat } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";
import { BarCard, byDay } from "@/components/dashboard/charts";
import { StatusBadge } from "@/components/shop/order-bits";

export default function AdminHome() {
  const { t, money, n, lang, date } = useT();
  const db = useStore((s) => s.db);
  const rev = platformRevenue(db);
  const customers = db.profiles.filter((p) => p.roles.some((r) => r === "CUSTOMER" || r === "EXPAT_CUSTOMER"));
  const live = db.orders.filter((o) => !["cancelled", "rejected"].includes(o.status));
  const statusCounts = (Object.keys(ORDER_STATUS_LABEL) as OrderStatus[])
    .map((s) => ({ label: ORDER_STATUS_LABEL[s][lang === "bn" ? 0 : 1], value: db.orders.filter((o) => o.status === s).length }))
    .filter((x) => x.value > 0);
  const pendingMerchants = db.merchants.filter((m) => m.status === "pending").length + db.farmers.filter((f) => f.status === "pending").length;
  const pendingProducts = db.products.filter((p) => p.status === "pending").length;
  const pendingPayments = db.orders.filter((o) => o.paymentStatus === "pending").length;
  const refunds = db.refunds.filter((r) => r.status === "requested").length;
  const expatShare = db.orders.length ? Math.round((db.orders.filter((o) => o.isExpat).length * 100) / db.orders.length) : 0;
  return (
    <div className="space-y-6">
      <PageTitle title={t("প্ল্যাটফর্ম ওভারভিউ", "Platform overview")} subtitle={t("সব সংখ্যা ডেমো ডেটা থেকে হিসাব করা", "All figures computed from demo data")} action={<DemoTag />} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("গ্রাহক", "Customers")} value={n(customers.length)} hint={`${t("প্রবাসী অর্ডার", "Expat orders")}: ${n(expatShare)}%`} icon={<Users />} />
        <Stat label={t("বিক্রেতা", "Merchants")} value={n(db.merchants.length)} icon={<Store />} />
        <Stat label={t("কৃষক", "Farmers")} value={n(db.farmers.length)} icon={<Sprout />} />
        <Stat label={t("ডেলিভারি কর্মী", "Delivery partners")} value={n(db.riders.length)} icon={<Bike />} />
        <Stat label={t("মোট অর্ডার", "Total orders")} value={n(db.orders.length)} icon={<ClipboardList />} />
        <Stat label={t("জিএমভি", "GMV")} value={money(rev.gmv)} hint={t("বাতিল বাদে পণ্যমূল্য", "Item value excl. cancelled")} icon={<Coins />} />
        <Stat label={t("প্ল্যাটফর্ম রাজস্ব", "Platform revenue")} value={money(rev.total)} hint={t("ডেলিভারড অর্ডার থেকে", "From delivered orders")} icon={<Landmark />} />
        <Stat label={t("কমিশন / সার্ভিস ফি", "Commission / service fee")} value={`${money(rev.commission)} / ${money(rev.serviceFees)}`} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [t("বিক্রেতা/কৃষক অনুমোদন", "Seller approvals"), pendingMerchants, "/admin/merchants"],
          [t("পণ্য অনুমোদন", "Product approvals"), pendingProducts, "/admin/products"],
          [t("পেমেন্ট যাচাই", "Payments to verify"), pendingPayments, "/admin/payments"],
          [t("রিফান্ড অনুরোধ", "Refund requests"), refunds, "/admin/payments"],
        ].map(([label, count, href]) => (
          <Link key={label as string} href={href as string} className="flex items-center justify-between rounded-2xl border border-border bg-white p-4 hover:border-secondary">
            <span className="text-sm font-medium">{label as string}</span>
            <span className={`grid h-8 min-w-8 place-items-center rounded-full px-2 text-sm font-bold ${(count as number) > 0 ? "bg-gold text-ink" : "bg-ink/6 text-ink/60"}`}>{n(count as number)}</span>
          </Link>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <BarCard title={t("দৈনিক জিএমভি — শেষ ৩০ দিন (৳)", "Daily GMV — last 30 days (৳)")} data={byDay(live, (o) => o.createdAt, (o) => o.subtotalMinor, 30, new Date(), lang)} format={(v) => `৳${n(v)}`} />
        <BarCard horizontal title={t("স্ট্যাটাস অনুযায়ী অর্ডার", "Orders by status")} data={statusCounts} format={(v) => n(v)} />
      </div>
      <Card className="overflow-x-auto">
        <div className="flex items-center justify-between p-4 pb-0">
          <h2 className="font-semibold">{t("সাম্প্রতিক অর্ডার", "Recent orders")}</h2>
          <Link href="/admin/orders" className="text-sm font-semibold text-primary">{t("সব", "All")}</Link>
        </div>
        <table className="mt-2 w-full min-w-[560px] text-sm">
          <tbody>
            {db.orders.slice(0, 6).map((o) => (
              <tr key={o.id} className="border-t border-border">
                <td className="p-3 font-medium">{o.code}</td>
                <td className="p-3">{db.profiles.find((p) => p.id === o.customerId)?.name}</td>
                <td className="p-3 text-ink/60">{date(o.createdAt, true)}</td>
                <td className="p-3"><StatusBadge status={o.status} /></td>
                <td className="p-3 text-right font-semibold">{money(o.totalMinor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

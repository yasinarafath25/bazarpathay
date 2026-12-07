"use client";

import { BarChart3, ClipboardList, LayoutDashboard, Package, Settings } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { DemoTag, Select } from "@/components/ui";

export default function MerchantLayout({ children }: { children: React.ReactNode }) {
  const { t, pick } = useT();
  const merchants = useStore((s) => s.db.merchants);
  const active = useStore((s) => s.session.activeMerchantId);
  const setSession = useStore((s) => s.setSession);
  return (
    <DashboardShell
      roles={["MERCHANT"]}
      title={t("বিক্রেতা ড্যাশবোর্ড", "Merchant dashboard")}
      nav={[
        { href: "/merchant", label: t("ওভারভিউ", "Overview"), icon: LayoutDashboard },
        { href: "/merchant/orders", label: t("অর্ডার", "Orders"), icon: ClipboardList },
        { href: "/merchant/products", label: t("পণ্য", "Products"), icon: Package },
        { href: "/merchant/reports", label: t("রিপোর্ট ও সেটেলমেন্ট", "Reports"), icon: BarChart3 },
        { href: "/merchant/settings", label: t("দোকানের তথ্য", "Shop profile"), icon: Settings },
      ]}
      switcher={
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-gold bg-gold/8 p-3 text-sm">
          <DemoTag /> <label htmlFor="shop-switch">{t("যে দোকান হিসেবে দেখছেন", "Viewing as shop")}:</label>
          <Select id="shop-switch" className="h-9 w-auto" value={active} onChange={(e) => setSession({ activeMerchantId: e.target.value })}>
            {merchants.filter((m) => m.status === "approved").map((m) => <option key={m.id} value={m.id}>{pick(m)}</option>)}
          </Select>
        </div>
      }
    >
      {children}
    </DashboardShell>
  );
}

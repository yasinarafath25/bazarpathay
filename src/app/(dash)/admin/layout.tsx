"use client";

import { Bike, ClipboardList, CreditCard, FileText, LayoutDashboard, LifeBuoy, Package, Settings, Store, Users } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useT } from "@/lib/i18n";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = useT();
  return (
    <DashboardShell
      roles={["SUPER_ADMIN", "ADMIN"]}
      title={t("সুপার অ্যাডমিন", "Super admin")}
      nav={[
        { href: "/admin", label: t("ড্যাশবোর্ড", "Dashboard"), icon: LayoutDashboard },
        { href: "/admin/orders", label: t("অর্ডার", "Orders"), icon: ClipboardList },
        { href: "/admin/payments", label: t("পেমেন্ট ও রিফান্ড", "Payments"), icon: CreditCard },
        { href: "/admin/merchants", label: t("বিক্রেতা ও কৃষক", "Merchants & farmers"), icon: Store },
        { href: "/admin/products", label: t("পণ্য ও ক্যাটাগরি", "Products"), icon: Package },
        { href: "/admin/users", label: t("ব্যবহারকারী", "Users"), icon: Users },
        { href: "/admin/delivery", label: t("ডেলিভারি ও জোন", "Delivery & zones"), icon: Bike },
        { href: "/admin/support", label: t("সাপোর্ট টিকিট", "Support"), icon: LifeBuoy },
        { href: "/admin/audit", label: t("অডিট লগ", "Audit log"), icon: FileText },
        { href: "/admin/settings", label: t("সেটিংস", "Settings"), icon: Settings },
      ]}
    >
      {children}
    </DashboardShell>
  );
}

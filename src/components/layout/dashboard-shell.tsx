"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bike, ShieldCheck, Sprout, Store } from "lucide-react";
import { useStore } from "@/lib/store";
import { ROLE_LABEL, useT } from "@/lib/i18n";
import type { Role } from "@/lib/types";
import { Button, Card, cn } from "@/components/ui";
import { Logo } from "./site-chrome";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function DashboardShell({
  roles,
  nav,
  title,
  switcher,
  children,
}: {
  roles: Role[];
  nav: NavItem[];
  title: string;
  switcher?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t, lang } = useT();
  const role = useStore((s) => s.session.role);
  const switchRole = useStore((s) => s.switchRole);
  const pathname = usePathname();
  const allowed = roles.includes(role);
  const currentNav = nav.find((item) => item.href === pathname);
  const isFarmer = pathname.startsWith("/farmer");
  const isRider = pathname.startsWith("/delivery");
  const isAdmin = pathname.startsWith("/admin");
  const CoverIcon = isFarmer ? Sprout : isRider ? Bike : isAdmin ? ShieldCheck : Store;
  const cover = isFarmer ? "/role-headers/farmer.webp" : isRider ? "/role-headers/delivery.webp" : isAdmin ? "/role-headers/admin.webp" : "/role-headers/merchant.webp";
  const kicker = isFarmer ? t("আমার খামার", "Farm workspace") : isRider ? t("ডেলিভারি ডেস্ক", "Delivery desk") : isAdmin ? (role === "SUPER_ADMIN" ? t("সুপার অ্যাডমিন", "Super admin") : t("অ্যাডমিন", "Admin")) : t("দোকান পরিচালনা", "Shop operations");
  const caption = isFarmer ? t("পণ্য, অর্ডার আর পাওনা এক জায়গায়।", "Manage your produce, orders and earnings.") : isRider ? t("কাজ নিন, প্যাকেট সংগ্রহ করুন, ডেলিভারি নিশ্চিত করুন।", "Accept jobs, collect parcels and confirm delivery.") : isAdmin ? t("অর্ডার, যাচাই আর বাজারের হিসাব দেখুন।", "Review orders, approvals and market activity.") : t("স্টক, নতুন অর্ডার আর বিক্রির হিসাব দেখুন।", "Keep track of stock, orders and sales.");

  return (
    <div className="min-h-[calc(100vh-44px)] md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-[#fffdf8] md:block">
        <div className="sticky top-11 p-4">
          <Logo />
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink/50">{title}</p>
          <nav className="mt-2 space-y-1" aria-label={title}>
            {nav.map((n) => {
              const active = pathname === n.href;
              const Icon = n.icon;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                    active ? "bg-primary text-white" : "text-ink/80 hover:bg-primary/5",
                  )}
                >
                  <Icon className="h-4 w-4" /> {n.label}
                </Link>
              );
            })}
          </nav>
          <Link href="/" className="mt-6 flex items-center gap-2 text-sm text-ink/60 hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> {t("মার্কেটপ্লেসে ফিরুন", "Back to marketplace")}
          </Link>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="sticky top-11 z-30 border-b border-border bg-white md:hidden">
          <div className="flex items-center justify-between px-4 pt-3">
            <Logo />
            <Link href="/" className="text-xs font-medium text-primary">
              {t("মার্কেটপ্লেস", "Marketplace")}
            </Link>
          </div>
          <nav className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3" aria-label={title}>
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={pathname === n.href ? "page" : undefined}
                className={cn(
                  "h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium leading-9",
                  pathname === n.href ? "border-primary bg-primary text-white" : "border-border text-ink",
                )}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <main id="main" className="market-dashboard mx-auto max-w-6xl p-4 pb-16 md:p-8">
          {allowed ? (
            <>
              <section className="role-cover role-banner mb-5" aria-label={kicker}>
                <div className="role-cover-content">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-1 text-xs font-semibold">
                    <CoverIcon className="h-4 w-4" aria-hidden="true" /> {kicker}
                  </div>
                  <p className="mt-2 text-2xl font-bold leading-tight sm:text-3xl">{currentNav?.label ?? title}</p>
                  <p className="mt-1 max-w-md text-sm leading-normal text-white/85">{caption}</p>
                </div>
                <div className="role-banner-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cover} alt="" width={840} height={560} decoding="async" />
                </div>
              </section>
              {switcher}
              {children}
            </>
          ) : (
            <Card className="mx-auto mt-10 max-w-md p-6 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-secondary" />
              <h1 className="mt-3 text-lg font-semibold">{t("এই ড্যাশবোর্ড আপনার ভূমিকার জন্য নয়", "This dashboard is not for your role")}</h1>
              <p className="mt-1 text-sm text-ink/65">
                {t("ডেমো মোডে আপনি ভূমিকা পরিবর্তন করে দেখতে পারেন। প্রোডাকশনে সার্ভারে অনুমতি যাচাই হবে।", "In Demo Mode you can switch role to explore. In production, access is enforced on the server.")}
              </p>
              <Button className="mt-5" onClick={() => switchRole(roles[0])}>
                {t("ডেমো: ", "Demo: ")}
                {ROLE_LABEL[roles[0]][lang === "bn" ? 0 : 1]} {t("হিসেবে দেখুন", "view")}
              </Button>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink/65">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

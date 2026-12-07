"use client";

import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, House, LayoutGrid, MapPin, Plane, Search, ShoppingCart, User, Phone } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/components/ui";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Bazar Pathai — home">
      <BrandMark className={cn("h-9 w-11 shrink-0", light && "rounded-lg bg-cream px-1")} />
      <span className="leading-tight">
        <span className={cn("block whitespace-nowrap text-[15px] font-bold sm:text-[17px]", light ? "text-cream" : "text-primary")}>বাজার পাঠাই</span>
        <span className={cn("block whitespace-nowrap text-[9px] font-medium tracking-wide sm:text-[10px]", light ? "text-cream/70" : "text-ink/55")}>BAZAR PATHAI</span>
      </span>
    </Link>
  );
}

function useCartCount() {
  return useStore((s) => s.session.cart.reduce((a, c) => a + c.qty, 0));
}

function SearchBox({ className }: { className?: string }) {
  const { t } = useT();
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/products${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
      }}
    >
      <label htmlFor="site-search" className="sr-only">
        {t("পণ্য খুঁজুন", "Search products")}
      </label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
      <input
        id="site-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("চাল, ডাল, মাছ, সবজি খুঁজুন…", "Search rice, fish, vegetables…")}
        className="h-11 w-full rounded-xl border border-border bg-white pl-9 pr-3 text-[15px] text-ink placeholder:text-ink/45 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/25"
      />
    </form>
  );
}

function LocationChip({ compact }: { compact?: boolean }) {
  const { t, pick } = useT();
  const db = useStore((s) => s.db);
  const zoneId = useStore((s) => s.session.zoneId);
  const setSession = useStore((s) => s.setSession);
  return (
    <label className="flex min-w-0 items-center gap-1.5 rounded-xl border border-border bg-white px-2.5 py-1.5 text-sm">
      <MapPin className="h-4 w-4 shrink-0 text-secondary" aria-hidden />
      <span className="sr-only">{t("ডেলিভারি এলাকা", "Delivery area")}</span>
      <select
        value={zoneId}
        onChange={(e) => setSession({ zoneId: e.target.value })}
        className={cn("min-w-0 truncate bg-transparent font-medium text-ink focus:outline-none", compact ? "max-w-[6.5rem] text-xs" : "max-w-[11rem]")}
      >
        {db.zones.filter((z) => z.active).map((z) => (
          <option key={z.id} value={z.id}>
            {pick(z)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Header() {
  const { t } = useT();
  const count = useCartCount();
  const pathname = usePathname();
  const links = [
    { href: "/products", label: t("সব পণ্য", "Products") },
    { href: "/shops", label: t("দোকান", "Shops") },
    { href: "/farmers", label: t("কৃষকের বাজার", "Farmers") },
    { href: "/expat", label: t("প্রবাসীদের জন্য", "For Expatriates") },
    { href: "/packages", label: t("প্যাকেজ", "Packages") },
    { href: "/regular-market", label: t("নিয়মিত বাজার", "Regular groceries") },
  ];
  return (
    <header className="sticky top-11 z-40 border-b border-border bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-16 items-center gap-3">
          <Logo />
          <div className="ml-auto min-w-0 md:hidden">
            <LocationChip compact />
          </div>
          <div className="ml-4 hidden lg:block">
            <LocationChip />
          </div>
          <SearchBox className="ml-2 hidden flex-1 md:block" />
          <div className="flex items-center gap-1 md:ml-auto">
            <Link href="/wishlist" className="hidden h-11 w-11 place-items-center rounded-xl text-ink hover:bg-primary/5 md:grid" aria-label={t("উইশলিস্ট", "Wishlist")}>
              <Heart className="h-5 w-5" />
            </Link>
            <Link href="/account" className="hidden h-11 w-11 place-items-center rounded-xl text-ink hover:bg-primary/5 md:grid" aria-label={t("অ্যাকাউন্ট", "Account")}>
              <User className="h-5 w-5" />
            </Link>
            <Link href="/cart" className="relative grid h-11 w-11 place-items-center rounded-xl bg-primary text-white" aria-label={`${t("কার্ট", "Cart")} (${count})`}>
              <ShoppingCart className="h-5 w-5" />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-ink"
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          </div>
        </div>
        <div className="pb-3 md:hidden">
          <SearchBox />
        </div>
        <nav aria-label={t("প্রধান মেনু", "Main menu")} className="hidden gap-1 pb-2 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium text-ink/80 hover:bg-primary/5 hover:text-primary",
                pathname.startsWith(l.href) && "bg-primary/8 text-primary",
              )}
            >
              {l.label}
            </Link>
          ))}
          <span className="lg:hidden">
            <LocationChip />
          </span>
        </nav>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { t } = useT();
  const pathname = usePathname();
  const count = useCartCount();
  const items = [
    { href: "/", label: t("হোম", "Home"), icon: House, match: (p: string) => p === "/" },
    { href: "/products", label: t("পণ্য", "Products"), icon: LayoutGrid, match: (p: string) => p.startsWith("/products") || p.startsWith("/categories") },
    { href: "/expat", label: t("প্রবাসী", "Expat"), icon: Plane, match: (p: string) => p.startsWith("/expat") || p.startsWith("/packages") },
    { href: "/cart", label: t("কার্ট", "Cart"), icon: ShoppingCart, match: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout") },
    { href: "/account", label: t("অ্যাকাউন্ট", "Account"), icon: User, match: (p: string) => ["/account", "/orders", "/wishlist"].some((x) => p.startsWith(x)) },
  ];
  return (
    <nav aria-label={t("নিচের মেনু", "Bottom menu")} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {items.map((it) => {
          const active = it.match(pathname);
          const Icon = it.icon;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={cn("relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", active ? "text-primary" : "text-ink/60")}
              >
                <Icon className={cn("h-5 w-5", active && "stroke-[2.4]")} />
                {it.label}
                {it.href === "/cart" && count > 0 && (
                  <span className="absolute right-[22%] top-2 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">{count}</span>
                )}
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Footer() {
  const { t } = useT();
  const support = useStore((s) => s.db.settings.supportPhone);
  return (
    <footer className="mt-16 bg-primary pb-24 text-cream md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-3 max-w-md text-sm text-cream/80">
            {t(
              "করিমগঞ্জের স্থানীয় বাজার, দোকান ও কৃষকদের একটি ডিজিটাল প্ল্যাটফর্ম — দেশে কিংবা প্রবাসে।",
              "A digital marketplace for Karimganj's local shops and farmers — for families at home and abroad.",
            )}
          </p>
          <p className="mt-3 flex items-center gap-2 text-sm text-cream/80">
            <Phone className="h-4 w-4" /> {support}
          </p>
        </div>
        <div>
          <h3 className="mb-2 font-semibold">{t("কেনাকাটা", "Shop")}</h3>
          <ul className="space-y-1.5 text-sm text-cream/80">
            <li><Link href="/products" className="hover:text-white">{t("সব পণ্য", "All products")}</Link></li>
            <li><Link href="/shops" className="hover:text-white">{t("দোকানসমূহ", "Shops")}</Link></li>
            <li><Link href="/expat" className="hover:text-white">{t("প্রবাসীদের জন্য বাজার", "For expatriates")}</Link></li>
            <li><Link href="/packages" className="hover:text-white">{t("বাজার প্যাকেজ", "Packages")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-2 font-semibold">{t("সহায়তা", "Help")}</h3>
          <ul className="space-y-1.5 text-sm text-cream/80">
            <li><Link href="/support" className="hover:text-white">{t("গ্রাহক সহায়তা", "Support")}</Link></li>
            <li><Link href="/about" className="hover:text-white">{t("আমাদের সম্পর্কে", "About")}</Link></li>
            <li><Link href="/privacy" className="hover:text-white">{t("গোপনীয়তা নীতি", "Privacy")}</Link></li>
            <li><Link href="/terms" className="hover:text-white">{t("শর্তাবলি", "Terms")}</Link></li>
            <li><Link href="/photo-credits.html" className="hover:text-white">{t("ছবির উৎস", "Photo credits")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/15">
        <div className="mx-auto max-w-7xl px-4 py-4 text-xs text-cream/70">
          © ২০২৬ Nine Star Technologies · {t("এটি একটি ডেমো প্রোটোটাইপ; সব দাম, দোকান ও তথ্য কাল্পনিক।", "This is a demo prototype; all prices, shops and data are fictional.")}
        </div>
      </div>
    </footer>
  );
}

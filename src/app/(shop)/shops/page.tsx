"use client";

import Link from "next/link";
import { Clock, MapPin, Star } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Badge } from "@/components/ui";
import { ShopLogo } from "@/components/shop/product-bits";

export default function ShopsPage() {
  const { t, pick, n, lang } = useT();
  const db = useStore((s) => s.db);
  const zoneId = useStore((s) => s.session.zoneId);
  const shops = db.merchants.filter((m) => m.status === "approved");
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("দোকানসমূহ", "Shops")}</h1>
      <p className="mt-1 text-sm text-ink/65">{t("সব দোকানের নাম ও তথ্য ডেমো ডেটা।", "All shop names and details are demo data.")}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shops.map((m) => {
          const count = db.products.filter((p) => p.sellerType === "merchant" && p.sellerId === m.id && p.status === "active").length;
          const covers = m.zoneIds.includes(zoneId);
          return (
            <Link key={m.id} href={`/shops/${m.slug}`} className="rounded-2xl border border-border bg-white p-4 hover:border-secondary">
              <div className="flex items-center gap-3">
                <ShopLogo name={m.nameBn} color={m.logoColor} size={56} />
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{pick(m)}</h2>
                  <p className="text-xs text-ink/60">{lang === "bn" ? m.typeBn : m.typeEn} · {n(count)} {t("পণ্য", "products")}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/70">
                <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-gold text-gold" /> {n(m.rating.toFixed(1))} ({n(m.ratingCount)})</span>
                <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {m.hours}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {pick(db.markets.find((x) => x.id === m.marketId))}</span>
              </div>
              <Badge tone={covers ? "green" : "gray"} className="mt-3">{covers ? t("আপনার এলাকায় ডেলিভারি দেয়", "Delivers to your area") : t("আপনার এলাকার বাইরে", "Outside your area")}</Badge>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

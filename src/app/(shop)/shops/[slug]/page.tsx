"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { Clock, MapPin, Phone, Star, Truck } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Card, EmptyState, buttonVariants } from "@/components/ui";
import { ShopLogo } from "@/components/shop/product-bits";
import { ProductsBrowser } from "@/components/shop/products-browser";

export default function ShopPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, pick, n, lang } = useT();
  const db = useStore((s) => s.db);
  const m = db.merchants.find((x) => x.slug === slug && x.status === "approved");
  if (!m) return <EmptyState title={t("দোকান পাওয়া যায়নি", "Shop not found")} action={<Link href="/shops" className={buttonVariants()}>{t("সব দোকান", "All shops")}</Link>} />;
  return (
    <div>
      <Card className="mb-6 p-5 md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <ShopLogo name={m.nameBn} color={m.logoColor} size={72} />
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{pick(m)}</h1>
            <p className="text-sm text-ink/65">{lang === "bn" ? m.typeBn : m.typeEn} — {m.descriptionBn}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/75">
              <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-gold text-gold" /> {n(m.rating.toFixed(1))} ({n(m.ratingCount)})</span>
              <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {m.hours}</span>
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {pick(db.markets.find((x) => x.id === m.marketId))}</span>
              <span className="flex items-center gap-1"><Phone className="h-4 w-4" /> {n(m.phone)}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-ink/65">
              <Truck className="h-3.5 w-3.5" /> {t("ডেলিভারি এলাকা", "Delivers to")}: {m.zoneIds.map((z) => pick(db.zones.find((x) => x.id === z))).join(", ")}
            </div>
          </div>
        </div>
      </Card>
      <Suspense>
        <ProductsBrowser fixedSeller={`merchant:${m.id}`} title={t("এই দোকানের পণ্য", "Products from this shop")} />
      </Suspense>
    </div>
  );
}

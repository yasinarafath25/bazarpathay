"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Apple, Beef, CupSoda, Croissant, Droplet, Egg, Fish, Flame, Heart, Pill, Plus, ShoppingBasket, Sparkles, SprayCan, Sprout, Star, Wheat, Carrot,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, cn } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import type { Category, Product } from "@/lib/types";
import photosData from "@/lib/catalog-photos.json";
import { ForeignEstimate } from "./foreign";

export const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  wheat: Wheat, carrot: Carrot, apple: Apple, fish: Fish, beef: Beef, egg: Egg, "shopping-basket": ShoppingBasket,
  flame: Flame, droplet: Droplet, croissant: Croissant, "cup-soda": CupSoda, "spray-can": SprayCan, sprout: Sprout,
  sparkles: Sparkles, pill: Pill,
};

const TINTS: Record<string, string> = {
  "c-rice": "#F1EAD6", "c-veg": "#E3F0E2", "c-fruit": "#F8E6D8", "c-fish": "#DFEBF1", "c-meat": "#F3E0DC", "c-egg": "#F6EED9",
  "c-grocery": "#EEEDE4", "c-spice": "#F4E3D6", "c-oil": "#F5EED2", "c-bakery": "#F1E6DA", "c-drink": "#DFEFEE", "c-house": "#E7E5F0",
  "c-agri": "#E5EFDA", "c-care": "#F1E3EA", "c-pharma": "#E1EAF1",
};

export function CategoryIcon({ category, className }: { category?: Category; className?: string }) {
  const Icon = CATEGORY_ICONS[category?.icon ?? "shopping-basket"] ?? ShoppingBasket;
  return <Icon className={className} />;
}

type CatalogPhoto = { src: string; kind: "photo" | "generated" };
const photos = photosData as Partial<Record<string, CatalogPhoto>>;

export function CategoryPhoto({ category, className }: { category: Category; className?: string }) {
  const photo = photos[`cat-${category.slug}`];
  const [failed, setFailed] = useState<string>();
  return (
    <span aria-hidden className={cn("relative isolate grid overflow-hidden bg-primary/8 text-primary", className)}>
      {photo && failed !== photo.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="absolute inset-0 h-full w-full object-cover" src={photo.src} alt="" loading="lazy" decoding="async" onError={() => setFailed(photo.src)} />
      ) : <CategoryIcon category={category} className="m-auto h-6 w-6" />}
    </span>
  );
}

export function ProductImage({ product, className, large }: { product: Product; className?: string; large?: boolean }) {
  const cat = useStore((s) => s.db.categories.find((c) => c.id === product.categoryId));
  const { t, lang } = useT();
  const [failed, setFailed] = useState<string>();
  const catalog = photos[product.slug];
  const spec = product.image ? { src: product.image, kind: "custom" } : catalog;
  const name = lang === "bn" ? product.nameBn : product.nameEn;
  if (spec && failed !== spec.src) {
    return (
      <div className={cn("relative isolate aspect-square w-full overflow-hidden rounded-xl bg-cream", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spec.src} alt={name} loading={large ? "eager" : "lazy"} decoding="async" className={cn("absolute inset-0 h-full w-full object-cover", large && "object-contain")} onError={() => setFailed(spec.src)} />
        {large && spec.kind !== "custom" && (
          <Link href="/photo-credits.html" className="absolute bottom-2 right-2 rounded-md bg-white/95 px-2 py-1 text-xs font-medium text-ink">
            {spec.kind === "generated" ? t("তৈরি করা পণ্যের ছবি", "Generated product visual") : t("পণ্যের প্রতিনিধিত্বমূলক ছবি", "Representative product photograph")}
          </Link>
        )}
      </div>
    );
  }
  return (
    <div role="img" aria-label={`${name} — ${t("ছবি নেই", "no photo")}`}
      className={cn("relative flex aspect-square w-full flex-col items-center justify-center rounded-xl", className)}
      style={{ background: TINTS[product.categoryId] ?? "#EEEDE4" }}>
      <CategoryIcon category={cat} className={cn("text-primary/70", large ? "h-20 w-20" : "h-10 w-10")} />
      {large && <span className="mt-2 px-2 text-center text-lg font-semibold text-primary/80">{name}</span>}
      <span className="absolute bottom-1.5 right-2 text-xs text-ink/55">{t("ছবি নেই", "No photo")}</span>
    </div>
  );
}

export function useSellerName() {
  const db = useStore((s) => s.db);
  const { pick } = useT();
  return (p: { sellerType: string; sellerId: string }) =>
    p.sellerType === "farmer" ? pick(db.farmers.find((f) => f.id === p.sellerId)) : pick(db.merchants.find((m) => m.id === p.sellerId));
}

export function ProductCard({ product }: { product: Product }) {
  const { t, money, n, lang } = useT();
  const add = useStore((s) => s.addToCart);
  const wish = useStore((s) => s.session.wishlist.includes(product.id));
  const toggleWish = useStore((s) => s.toggleWishlist);
  const sellerName = useSellerName();
  const v = product.variants[0];
  const out = product.variants.every((x) => x.stock <= 0);
  const name = lang === "bn" ? product.nameBn : product.nameEn;
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="group relative flex flex-col rounded-2xl border border-border bg-white p-2.5 sm:p-3">
      <Link href={`/products/${product.slug}`} className="block">
        <ProductImage product={product} />
      </Link>
      <button
        onClick={() => {
          toggleWish(product.id);
          toast.success(wish ? t("উইশলিস্ট থেকে সরানো হয়েছে", "Removed from wishlist") : t("উইশলিস্টে যোগ হয়েছে", "Added to wishlist"));
        }}
        aria-label={t("উইশলিস্ট", "Wishlist")}
        aria-pressed={wish}
        className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-primary shadow-sm cursor-pointer"
      >
        <Heart className={cn("h-4 w-4", wish && "fill-[#B3261E] text-[#B3261E]")} />
      </button>
      {product.sellerType === "farmer" && (
        <Badge tone="gold" className="absolute left-4 top-4">
          <Sprout className="h-3 w-3" /> {t("কৃষকের", "Farmer")}
        </Badge>
      )}
      <div className="mt-2.5 flex flex-1 flex-col">
        <Link href={`/products/${product.slug}`} className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink hover:text-primary">
          {name}
        </Link>
        <p className="mt-0.5 line-clamp-1 text-xs text-ink/60">{sellerName(product)}</p>
        <div className="mt-1 flex items-center gap-1 text-xs text-ink/70">
          <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {n(product.rating.toFixed(1))} <span className="text-ink/45">({n(product.ratingCount)})</span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            <div className="text-base font-bold text-primary">{money(v.priceMinor)}</div>
            <div className="text-xs text-ink/60">
              {lang === "bn" ? v.labelBn : v.labelEn}
              {v.compareAtMinor && <span className="ml-1 line-through">{money(v.compareAtMinor)}</span>}
            </div>
            <ForeignEstimate minor={v.priceMinor} compact />
          </div>
          <Button
            size="icon"
            className="h-10 w-10 shrink-0"
            disabled={out}
            aria-label={`${t("কার্টে যোগ করুন", "Add to cart")}: ${name}`}
            onClick={() => {
              add(product.id, v.id, 1);
              toast.success(t("কার্টে যোগ হয়েছে", "Added to cart"), { description: name });
            }}
          >
            <Plus />
          </Button>
        </div>
        {out && <p className="mt-1 text-xs font-medium text-[#B3261E]">{t("স্টক নেই", "Out of stock")}</p>}
      </div>
    </motion.div>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export function ProductRow({ products }: { products: Product[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 lg:grid-cols-5">
      {products.map((p) => (
        <div key={p.id} className="w-[44vw] max-w-[200px] shrink-0 snap-start md:w-auto md:max-w-none">
          <ProductCard product={p} />
        </div>
      ))}
    </div>
  );
}

export function ShopLogo({ name, color, size = 48 }: { name: string; color: string; size?: number }) {
  return (
    <div aria-hidden className="grid shrink-0 place-items-center rounded-2xl font-bold text-white" style={{ background: color, width: size, height: size, fontSize: size * 0.42 }}>
      {name.slice(0, 1)}
    </div>
  );
}

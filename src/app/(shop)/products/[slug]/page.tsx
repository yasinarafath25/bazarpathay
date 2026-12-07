"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { CalendarDays, ChevronRight, Heart, Minus, Plus, ShoppingCart, Sprout, Star, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Badge, Button, buttonVariants, Card, EmptyState, cn } from "@/components/ui";
import { ProductImage, ProductRow, useSellerName } from "@/components/shop/product-bits";

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, pick, money, n, lang, date } = useT();
  const db = useStore((s) => s.db);
  const add = useStore((s) => s.addToCart);
  const toggleWish = useStore((s) => s.toggleWishlist);
  const wished = useStore((s) => s.session.wishlist);
  const sellerName = useSellerName();
  const product = db.products.find((p) => p.slug === slug && p.status === "active");
  const [vid, setVid] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  if (!product)
    return <EmptyState title={t("পণ্য পাওয়া যায়নি", "Product not found")} action={<Link href="/products" className={buttonVariants()}>{t("সব পণ্য", "All products")}</Link>} />;

  const variant = product.variants.find((v) => v.id === vid) ?? product.variants[0];
  const cat = db.categories.find((c) => c.id === product.categoryId);
  const sellerHref = product.sellerType === "farmer" ? "/farmers" : `/shops/${db.merchants.find((m) => m.id === product.sellerId)?.slug}`;
  const reviews = db.reviews.filter((r) => r.productId === product.id);
  const related = db.products.filter((p) => p.categoryId === product.categoryId && p.id !== product.id && p.status === "active").slice(0, 8);
  const inStock = variant.stock > 0;
  const wish = wished.includes(product.id);

  return (
    <div>
      <nav aria-label="breadcrumb" className="mb-4 flex items-center gap-1 text-sm text-ink/60">
        <Link href="/" className="hover:text-primary">{t("হোম", "Home")}</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={`/categories/${cat?.slug}`} className="hover:text-primary">{pick(cat)}</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate text-ink">{pick(product)}</span>
      </nav>
      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <Card className="p-3"><ProductImage product={product} large /></Card>
        <div>
          {product.sellerType === "farmer" && <Badge tone="gold" className="mb-2"><Sprout className="h-3 w-3" /> {t("সরাসরি কৃষকের কাছ থেকে", "Direct from farmer")}</Badge>}
          <h1 className="text-2xl font-bold md:text-3xl">{pick(product)}</h1>
          <div className="mt-2 flex items-center gap-3 text-sm text-ink/70">
            <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-gold text-gold" /> {n(product.rating.toFixed(1))} ({n(product.ratingCount)} {t("রিভিউ", "reviews")})</span>
            <Link href={sellerHref} className="flex items-center gap-1 font-medium text-primary"><Store className="h-4 w-4" /> {sellerName(product)}</Link>
          </div>
          <div className="mt-5 flex items-end gap-3">
            <span className="text-3xl font-bold text-primary">{money(variant.priceMinor)}</span>
            {variant.compareAtMinor && <span className="pb-1 text-ink/50 line-through">{money(variant.compareAtMinor)}</span>}
          </div>
          <p className="mt-1 text-xs text-ink/55">{t("দাম ডেমো ডেটা", "Price is demo data")}</p>

          <fieldset className="mt-5">
            <legend className="mb-2 text-sm font-semibold">{t("পরিমাণ / ইউনিট", "Size / unit")}</legend>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setVid(v.id)}
                  aria-pressed={v.id === variant.id}
                  className={cn("min-h-11 rounded-xl border px-4 text-sm font-medium cursor-pointer", v.id === variant.id ? "border-primary bg-primary/8 text-primary" : "border-border bg-white")}
                >
                  {lang === "bn" ? v.labelBn : v.labelEn} · {money(v.priceMinor)}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-border bg-white">
              <Button variant="ghost" size="icon" aria-label={t("কমান", "Decrease")} onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus /></Button>
              <span className="w-10 text-center font-semibold" aria-live="polite">{n(qty)}</span>
              <Button variant="ghost" size="icon" aria-label={t("বাড়ান", "Increase")} onClick={() => setQty((q) => Math.min(variant.stock, 99, q + 1))}><Plus /></Button>
            </div>
            <span className={cn("text-sm", inStock ? "text-secondary" : "text-[#B3261E]")}>
              {inStock ? `${t("স্টকে আছে", "In stock")}: ${n(variant.stock)}` : t("স্টক নেই", "Out of stock")}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-[1fr_auto] gap-2">
            <Button size="lg" disabled={!inStock} onClick={() => { add(product.id, variant.id, qty); toast.success(t("কার্টে যোগ হয়েছে", "Added to cart")); }}>
              <ShoppingCart /> {t("কার্টে যোগ করুন", "Add to cart")}
            </Button>
            <Button size="lg" variant="outline" aria-pressed={wish} aria-label={t("উইশলিস্ট", "Wishlist")} onClick={() => toggleWish(product.id)}>
              <Heart className={cn(wish && "fill-[#B3261E] text-[#B3261E]")} />
            </Button>
          </div>

          <ul className="mt-6 space-y-2 rounded-2xl bg-white p-4 text-sm text-ink/75">
            <li className="flex gap-2"><Truck className="h-4 w-4 shrink-0 text-secondary" /> {t("ডেলিভারি চার্জ এলাকা অনুযায়ী; নির্দিষ্ট পরিমাণের বেশি অর্ডারে ফ্রি।", "Delivery fee by area; free above a set order value.")}</li>
            {product.harvestDate && <li className="flex gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-secondary" /> {t("সংগ্রহের তারিখ", "Harvested")}: {date(product.harvestDate)}</li>}
          </ul>
          <p className="mt-4 text-sm text-ink/70">{product.descriptionBn.replace("ছবি ও দাম ডেমো ডেটা।", "দাম ডেমো ডেটা।")}</p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-3 text-xl font-bold">{t("গ্রাহক রিভিউ", "Customer reviews")}</h2>
        {reviews.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {reviews.map((r) => (
              <Card key={r.id} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{r.userName}</span>
                  <span className="flex">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={cn("h-4 w-4", i < r.rating ? "fill-gold text-gold" : "text-ink/20")} />)}</span>
                </div>
                {r.comment && <p className="mt-1 text-sm text-ink/75">{r.comment}</p>}
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink/60">{t("এখনো কোনো লিখিত রিভিউ নেই। ডেলিভারির পর অর্ডার পেজ থেকে রিভিউ দিন।", "No written reviews yet. Review from your order page after delivery.")}</p>
        )}
      </section>

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">{t("একই ধরনের পণ্য", "Similar products")}</h2>
          <ProductRow products={related} />
        </section>
      )}
    </div>
  );
}

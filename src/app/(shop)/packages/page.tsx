"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, Minus, Plus, Search, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import type { PackageItem } from "@/lib/types";
import { Button, Card, Input, SectionHeader } from "@/components/ui";
import { packagePrice } from "@/lib/pricing";
import { PackageCard } from "@/components/shop/package-card";
import { ProductImage } from "@/components/shop/product-bits";
import { ForeignEstimate } from "@/components/shop/foreign";

function Customizer({ slug }: { slug: string }) {
  const { t, pick, money, n, lang } = useT();
  const db = useStore((s) => s.db);
  const add = useStore((s) => s.addToCart);
  const pkg = db.packages.find((p) => p.slug === slug) ?? db.packages[0];
  const [items, setItems] = useState<PackageItem[]>(pkg.items);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const stockByVariant = new Map(items.map((item) => [item.variantId, item.qty]));
  const needle = query.trim().toLowerCase();
  const products = db.products.filter((p) => p.status === "active" && p.variants.length > 0 &&
    (!needle || `${p.nameBn} ${p.nameEn} ${p.slug}`.toLowerCase().includes(needle)));
  const total = useMemo(
    () => items.reduce((s, it) => {
      const p = db.products.find((x) => x.id === it.productId);
      const v = p?.variants.find((x) => x.id === it.variantId);
      return s + (p && v ? packagePrice(p, v) * it.qty : 0);
    }, 0),
    [items, db.products],
  );
  const savings = items.reduce((s, it) => {
    const p = db.products.find((x) => x.id === it.productId);
    const v = p?.variants.find((x) => x.id === it.variantId);
    return s + (p && v ? (v.priceMinor - packagePrice(p, v)) * it.qty : 0);
  }, 0);
  const setQty = (i: number, q: number) => setItems((arr) => (q <= 0 ? arr.filter((_, j) => j !== i) : arr.map((x, j) => (j === i ? { ...x, qty: Math.min(20, q) } : x))));
  return (
    <Card className="p-5">
      <h2 className="text-xl font-bold">{lang === "bn" ? pkg.nameBn : pkg.nameEn}</h2>
      <p className="text-sm text-ink/65">{t("পরিমাণ বদলান, পণ্য সরান বা নতুন যোগ করুন।", "Change quantities, remove or add items.")}</p>
      <ul className="mt-4 divide-y divide-border">
        {items.map((it, i) => {
          const p = db.products.find((x) => x.id === it.productId);
          const v = p?.variants.find((x) => x.id === it.variantId);
          if (!p || !v) return null;
          return (
            <li key={`${it.variantId}-${i}`} className="package-product-line grid items-center gap-x-3 gap-y-1 py-2.5 text-sm">
              <div className="flex min-w-0 items-center gap-3">
                <div className="w-12 shrink-0" aria-hidden="true"><ProductImage product={p} className="rounded-lg" /></div>
                <div className="min-w-0">
                  <div className="break-words font-medium">{pick(p)}</div>
                  <div className="text-xs text-ink/65">{lang === "bn" ? v.labelBn : v.labelEn}</div>
                </div>
              </div>
              <span data-package-line-price className="package-line-price justify-self-end whitespace-nowrap rounded-md bg-primary/5 px-2.5 py-1 text-right text-base font-semibold leading-normal text-primary tabular-nums">{money(packagePrice(p, v) * it.qty).replace("৳", "৳ ")}</span>
              <div className="package-line-controls flex shrink-0 items-center justify-end gap-1">
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={t("কমান", "Decrease")} onClick={() => setQty(i, it.qty - 1)}><Minus /></Button>
              <span className="w-6 text-center">{n(it.qty)}</span>
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={t("বাড়ান", "Increase")} onClick={() => setQty(i, it.qty + 1)}><Plus /></Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 text-[#B3261E]" aria-label={t("সরান", "Remove")} onClick={() => setQty(i, 0)}><Trash2 /></Button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 border-t border-border pt-4">
        <Button type="button" variant="outline" aria-expanded={pickerOpen} aria-controls="package-product-picker" onClick={() => setPickerOpen((x) => !x)} className="w-full justify-between sm:w-auto">
          <span className="inline-flex items-center gap-2"><Plus className="h-4 w-4" />{t("পণ্য যোগ করুন", "Add a product")}</span>
          <ChevronDown className={pickerOpen ? "h-4 w-4 rotate-180" : "h-4 w-4"} />
        </Button>
        {pickerOpen && (
          <section id="package-product-picker" className="mt-3 rounded-2xl border border-border bg-cream/45 p-3 sm:p-4" aria-label={t("প্যাকেজ অফারের পণ্য", "Package offer products")}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-primary">{t("প্যাকেজে আরও যোগ করুন", "Add more to your package")}</h3>
                <p className="text-sm text-ink/65">{t("এই ছাড় শুধু প্যাকেজের জন্য। ডেমো মূল্য।", "These offers apply to this package only. Demo prices.")}</p>
              </div>
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/55" />
                <Input aria-label={t("পণ্য খুঁজুন", "Search products")} placeholder={t("পণ্যের নাম লিখুন", "Search by product name")} value={query} onChange={(e) => setQuery(e.target.value)} className="bg-white pl-9" />
              </div>
            </div>
            <ul className="max-h-[25rem] divide-y divide-border overflow-y-auto rounded-xl border border-border bg-white">
              {products.map((p) => {
                const v = p.variants.find((x) => x.stock > 0) ?? p.variants[0];
                const offer = packagePrice(p, v);
                const percent = v.priceMinor > offer ? Math.round((v.priceMinor - offer) * 100 / v.priceMinor) : 0;
                const disabled = (stockByVariant.get(v.id) ?? 0) >= Math.min(v.stock, 20);
                const name = pick(p);
                return (
                  <li key={p.id} className="flex min-w-0 items-center gap-2 px-2 py-1.5 sm:gap-3 sm:px-3">
                    <div aria-hidden="true" className="w-10 shrink-0 sm:w-11">
                      <ProductImage product={p} className="rounded-md" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="break-words text-sm font-semibold leading-snug">{name}</div>
                      <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink/65">
                        <span>{lang === "bn" ? v.labelBn : v.labelEn}</span>
                        {percent > 0 && <span className="rounded bg-[#A53027]/10 px-1 text-[#8C251D]">{n(percent)}% {t("ছাড়", "off")}</span>}
                      </div>
                    </div>
                    <div className="shrink-0 whitespace-nowrap text-right leading-tight">
                      <strong className="block text-sm text-primary">{money(offer)}</strong>
                      {offer < v.priceMinor && <del className="block text-xs text-ink/60">{money(v.priceMinor)}</del>}
                    </div>
                    <Button type="button" size="sm" className="h-10 w-10 shrink-0 p-0 sm:w-auto sm:px-2.5" disabled={disabled} aria-label={`${t("যোগ করুন", "Add")}: ${name}`} onClick={() => {
                      setItems((list) => {
                        const current = list.find((x) => x.variantId === v.id);
                        if ((current?.qty ?? 0) >= Math.min(v.stock, 20)) return list;
                        return current ? list.map((x) => x.variantId === v.id ? { ...x, qty: x.qty + 1 } : x) : [...list, { productId: p.id, variantId: v.id, qty: 1 }];
                      });
                      toast.success(t("প্যাকেজে যোগ হয়েছে", "Added to package"), { description: name });
                    }}><Plus className="h-4 w-4" /><span className="hidden sm:inline">{disabled ? t("যোগ করা যাবে না", "Unavailable") : t("যোগ করুন", "Add")}</span></Button>
                  </li>
                );
              })}
            </ul>
            {!products.length && <p className="py-4 text-sm text-ink/65" role="status">{t("কোনো পণ্য পাওয়া যায়নি।", "No products found.")}</p>}
          </section>
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div>
          <div className="text-sm text-ink/60">{t("প্যাকেজের মোট", "Package total")}</div>
          <div className="text-2xl font-bold text-primary">{money(total)}</div>
          {savings > 0 && <p className="text-sm font-semibold text-primary">{t("এই প্যাকেজে সাশ্রয়", "You save on this package")} {money(savings)}</p>}
          <ForeignEstimate minor={total} />
        </div>
        <Button size="lg" disabled={!items.length} onClick={() => { items.forEach((it) => add(it.productId, it.variantId, it.qty, true)); toast.success(t("প্যাকেজ কার্টে যোগ হয়েছে", "Package added to cart")); }}>
          <ShoppingCart /> {t("কার্টে যোগ করুন", "Add to cart")}
        </Button>
      </div>
    </Card>
  );
}

function Inner() {
  const { t } = useT();
  const db = useStore((s) => s.db);
  const slug = useSearchParams().get("pkg");
  return (
    <div className="space-y-8">
      <SectionHeader title={t("পারিবারিক বাজার প্যাকেজ", "Family grocery packages")} subtitle={t("তৈরি প্যাকেজ বেছে নিন বা নিজের মতো বানান। দাম ডেমো ডেটা।", "Pick a ready package or build your own. Prices are demo data.")} />
      {slug && db.packages.some(p=>p.slug===slug&&!p.hidden) && <Customizer key={slug} slug={slug} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {db.packages.filter(p=>!p.hidden).map((p) => <PackageCard key={p.id} pkg={p} />)}
      </div>
    </div>
  );
}

export default function PackagesPage() {
  return <Suspense><Inner /></Suspense>;
}

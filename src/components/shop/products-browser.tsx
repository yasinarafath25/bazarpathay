"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Button, EmptyState, Input, Select, cn } from "@/components/ui";
import { CategoryPhoto, ProductGrid } from "./product-bits";

type Sort = "popular" | "price_asc" | "price_desc" | "new";

export function ProductsBrowser({ fixedCategory, fixedSeller, title }: { fixedCategory?: string; fixedSeller?: string; title?: string }) {
  const { t, pick, n } = useT();
  const db = useStore((s) => s.db);
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState(fixedCategory ?? params.get("category") ?? "");
  const [seller, setSeller] = useState(fixedSeller ?? params.get("shop") ?? "");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState<Sort>("popular");
  const [showFilters, setShowFilters] = useState(false);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const minM = min ? Math.round(Number(min) * 100) : 0;
    const maxM = max ? Math.round(Number(max) * 100) : Infinity;
    const list = db.products.filter((p) => {
      if (p.status !== "active") return false;
      if (cat && p.categoryId !== cat) return false;
      if (seller && `${p.sellerType}:${p.sellerId}` !== seller) return false;
      const price = p.variants[0].priceMinor;
      if (price < minM || price > maxM) return false;
      if (needle && !`${p.nameBn} ${p.nameEn} ${p.slug}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    const s = [...list];
    if (sort === "price_asc") s.sort((a, b) => a.variants[0].priceMinor - b.variants[0].priceMinor);
    if (sort === "price_desc") s.sort((a, b) => b.variants[0].priceMinor - a.variants[0].priceMinor);
    if (sort === "popular") s.sort((a, b) => b.ratingCount - a.ratingCount);
    if (sort === "new") s.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return s;
  }, [db.products, q, cat, seller, min, max, sort]);

  const clear = () => {
    setQ("");
    if (!fixedCategory) setCat("");
    if (!fixedSeller) setSeller("");
    setMin("");
    setMax("");
    router.replace("?");
  };

  const sellers = [
    ...db.merchants.filter((m) => m.status === "approved").map((m) => ({ v: `merchant:${m.id}`, label: pick(m) })),
    ...db.farmers.filter((f) => f.status === "approved").map((f) => ({ v: `farmer:${f.id}`, label: `${pick(f)} (${t("কৃষক", "farmer")})` })),
  ];

  const selectedCategory = fixedCategory ? db.categories.find((category) => category.id === fixedCategory) : undefined;
  return (
    <div>
      {title && (selectedCategory ? (
        <div className="relative isolate mb-4 flex min-h-32 items-end overflow-hidden rounded-2xl bg-primary p-5 text-white sm:min-h-44 sm:p-7">
          <CategoryPhoto category={selectedCategory} className="absolute inset-0 -z-20" />
          <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/40 to-black/10" />
          <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        </div>
      ) : <h1 className="mb-4 text-2xl font-bold">{title}</h1>)}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
          <Input aria-label={t("পণ্য খুঁজুন", "Search products")} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("পণ্যের নাম লিখুন…", "Type a product name…")} className="pl-9" />
        </div>
        <Button variant="outline" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} className="md:hidden">
          <SlidersHorizontal /> {t("ফিল্টার", "Filter")}
        </Button>
      </div>

      <div className={cn("mt-3 grid gap-3 rounded-2xl border border-border bg-white p-3 md:grid md:grid-cols-5", showFilters ? "grid" : "hidden md:grid")}>
        {!fixedCategory && (
          <Select aria-label={t("ক্যাটাগরি", "Category")} value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">{t("সব ক্যাটাগরি", "All categories")}</option>
            {db.categories.filter((c) => !c.regulated).map((c) => (
              <option key={c.id} value={c.id}>{pick(c)}</option>
            ))}
          </Select>
        )}
        {!fixedSeller && (
          <Select aria-label={t("দোকান", "Shop")} value={seller} onChange={(e) => setSeller(e.target.value)}>
            <option value="">{t("সব দোকান ও কৃষক", "All shops & farmers")}</option>
            {sellers.map((s) => (
              <option key={s.v} value={s.v}>{s.label}</option>
            ))}
          </Select>
        )}
        <Input inputMode="numeric" aria-label={t("সর্বনিম্ন দাম (৳)", "Min price (৳)")} placeholder={t("সর্বনিম্ন ৳", "Min ৳")} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
        <Input inputMode="numeric" aria-label={t("সর্বোচ্চ দাম (৳)", "Max price (৳)")} placeholder={t("সর্বোচ্চ ৳", "Max ৳")} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
        <Select aria-label={t("সাজান", "Sort")} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="popular">{t("জনপ্রিয়", "Popular")}</option>
          <option value="price_asc">{t("দাম: কম থেকে বেশি", "Price: low to high")}</option>
          <option value="price_desc">{t("দাম: বেশি থেকে কম", "Price: high to low")}</option>
          <option value="new">{t("নতুন", "Newest")}</option>
        </Select>
      </div>

      {!fixedCategory && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          <button onClick={() => setCat("")} className={cn("h-9 shrink-0 rounded-full border px-3.5 text-sm cursor-pointer", !cat ? "border-primary bg-primary text-white" : "border-border bg-white")}>
            {t("সব", "All")}
          </button>
          {db.categories.filter((c) => !c.regulated).map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={cn("h-9 shrink-0 rounded-full border px-3.5 text-sm cursor-pointer", cat === c.id ? "border-primary bg-primary text-white" : "border-border bg-white")}>
              {pick(c)}
            </button>
          ))}
        </div>
      )}

      <div className="my-4 flex items-center justify-between text-sm text-ink/65">
        <span aria-live="polite">{n(results.length)} {t("টি পণ্য পাওয়া গেছে", "products found")}</span>
        {(q || (!fixedCategory && cat) || (!fixedSeller && seller) || min || max) && (
          <button onClick={clear} className="flex items-center gap-1 font-medium text-primary cursor-pointer"><X className="h-4 w-4" /> {t("ফিল্টার মুছুন", "Clear filters")}</button>
        )}
      </div>

      {results.length ? (
        <ProductGrid products={results} />
      ) : (
        <EmptyState icon={<Search />} title={t("কোনো পণ্য পাওয়া যায়নি", "No products found")} body={t("অন্য নাম লিখে বা ফিল্টার বদলে আবার চেষ্টা করুন।", "Try another name or change the filters.")} action={<Button variant="outline" onClick={clear}>{t("ফিল্টার মুছুন", "Clear filters")}</Button>} />
      )}
    </div>
  );
}

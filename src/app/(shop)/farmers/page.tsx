"use client";

import { MapPin, Sprout } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Card } from "@/components/ui";
import { ProductGrid } from "@/components/shop/product-bits";

export default function FarmersPage() {
  const { t, pick, lang } = useT();
  const db = useStore((s) => s.db);
  const farmers = db.farmers.filter((f) => f.status === "approved");
  const products = db.products.filter((p) => p.sellerType === "farmer" && p.status === "active");
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("কৃষকের বাজার", "Farmers' market")}</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink/65">{t("করিমগঞ্জের কৃষকরা সরাসরি তাদের ফসল বিক্রি করছেন। কৃষকের নাম ও তথ্য ডেমো ডেটা।", "Karimganj farmers selling their harvest directly. Farmer names and details are demo data.")}</p>
      <div className="no-scrollbar -mx-4 mt-5 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:px-0">
        {farmers.map((f) => (
          <Card key={f.id} className="w-60 shrink-0 p-4 md:w-auto">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-secondary/15 text-primary"><Sprout className="h-5 w-5" /></span>
              <div>
                <h2 className="font-semibold">{pick(f)}</h2>
                <p className="flex items-center gap-1 text-xs text-ink/60"><MapPin className="h-3 w-3" /> {lang === "bn" ? f.villageBn : f.villageEn}</p>
              </div>
            </div>
            <p className="mt-2 text-sm text-ink/70">{f.cropsBn}</p>
          </Card>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-xl font-bold">{t("কৃষকের পণ্য", "Farm products")}</h2>
      <ProductGrid products={products} />
    </div>
  );
}

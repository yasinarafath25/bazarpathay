"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ProductsBrowser } from "@/components/shop/products-browser";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { EmptyState, buttonVariants } from "@/components/ui";

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, pick } = useT();
  const cat = useStore((s) => s.db.categories.find((c) => c.slug === slug));
  if (!cat || cat.regulated)
    return (
      <EmptyState
        title={cat?.regulated ? t("ফার্মেসি শীঘ্রই আসছে", "Pharmacy coming soon") : t("ক্যাটাগরি পাওয়া যায়নি", "Category not found")}
        body={cat?.regulated ? t("ওষুধ বিক্রি নিয়ন্ত্রিত। প্রেসক্রিপশন যাচাই ও লাইসেন্স ছাড়া এটি চালু হবে না।", "Medicine sales are regulated and will only launch with licence and prescription checks.") : undefined}
        action={<Link href="/products" className={buttonVariants()}>{t("সব পণ্য", "All products")}</Link>}
      />
    );
  return (
    <Suspense>
      <ProductsBrowser key={cat.id} fixedCategory={cat.id} title={pick(cat)} />
    </Suspense>
  );
}

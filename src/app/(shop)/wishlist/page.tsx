"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { EmptyState, buttonVariants } from "@/components/ui";
import { ProductGrid } from "@/components/shop/product-bits";

export default function WishlistPage() {
  const { t } = useT();
  const db = useStore((s) => s.db);
  const ids = useStore((s) => s.session.wishlist);
  const products = db.products.filter((p) => ids.includes(p.id) && p.status === "active");
  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold">{t("উইশলিস্ট", "Wishlist")}</h1>
      {products.length ? <ProductGrid products={products} /> : (
        <EmptyState icon={<Heart />} title={t("উইশলিস্ট খালি", "Your wishlist is empty")} body={t("পণ্যের ♥ চাপলে এখানে জমা হবে।", "Tap ♥ on any product to save it here.")} action={<Link href="/products" className={buttonVariants()}>{t("পণ্য দেখুন", "Browse products")}</Link>} />
      )}
    </div>
  );
}

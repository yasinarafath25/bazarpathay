"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ProductsBrowser } from "@/components/shop/products-browser";
import { useT } from "@/lib/i18n";

function Inner() {
  const params = useSearchParams();
  const { t } = useT();
  return <ProductsBrowser key={params.toString()} title={t("সব পণ্য", "All products")} />;
}

export default function ProductsPage() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}

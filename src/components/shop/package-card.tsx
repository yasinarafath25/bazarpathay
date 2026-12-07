"use client";

import Link from "next/link";
import { Gift, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import type { GroceryPackage } from "@/lib/types";
import { Button, buttonVariants, Card } from "@/components/ui";
import { ProductImage } from "./product-bits";
import { packagePrice } from "@/lib/pricing";

export function packageTotal(db: ReturnType<typeof useStore.getState>["db"], pkg: GroceryPackage) {
  return pkg.items.reduce((s, it) => {
    const p = db.products.find((p) => p.id === it.productId);
    const v = p?.variants.find((x) => x.id === it.variantId);
    return s + (p && v ? packagePrice(p, v) * it.qty : 0);
  }, 0);
}

export function PackageCard({ pkg }: { pkg: GroceryPackage }) {
  const { t, money, n, lang } = useT();
  const db = useStore((s) => s.db);
  const add = useStore((s) => s.addToCart);
  const total = packageTotal(db, pkg);
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/25 text-ink"><Gift className="h-5 w-5" /></span>
        <span className="text-xs text-ink/55">{n(pkg.items.length)} {t("ধরনের পণ্য", "items")}</span>
      </div>
      <h3 className="mt-3 text-lg font-bold">{lang === "bn" ? pkg.nameBn : pkg.nameEn}</h3>
      <p className="mt-1 text-sm text-ink/65">{lang === "bn" ? pkg.descriptionBn : pkg.descriptionEn}</p>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2">
        {pkg.items.map((item) => {
          const product = db.products.find((p) => p.id === item.productId);
          if (!product) return null;
          const name = lang === "bn" ? product.nameBn : product.nameEn;
          return (
            <li key={item.variantId} className="flex min-w-0 items-center gap-2">
              <div className="w-9 shrink-0" aria-hidden="true"><ProductImage product={product} className="rounded-lg" /></div>
              <span className="min-w-0 break-words text-sm leading-snug text-ink">{name}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto pt-4">
        <div className="text-xl font-bold text-primary">{money(total)}</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href={`/packages?pkg=${pkg.slug}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {t("দেখুন ও বদলান", "View & customize")}
          </Link>
          <Button
            size="sm"
            onClick={() => {
              pkg.items.forEach((it) => add(it.productId, it.variantId, it.qty, true));
              toast.success(t("প্যাকেজ কার্টে যোগ হয়েছে", "Package added to cart"));
            }}
          >
            <ShoppingCart /> {t("কার্টে নিন", "Add all")}
          </Button>
        </div>
      </div>
    </Card>
  );
}

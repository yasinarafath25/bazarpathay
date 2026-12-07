"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartHandshake, PackageCheck, ShoppingBasket, Sprout, Store } from "lucide-react";
import { useT } from "@/lib/i18n";

export function ShopPageGuide() {
  const pathname = usePathname();
  const { t } = useT();
  const section = pathname.split("/")[1];
  if (!section || section === "expat" || section === "categories" || (section === "products" && pathname !== "/products")) return null;
  const shopping = section === "products" || section === "packages" || section === "wishlist" || section === "shops";
  const order = ["cart", "checkout", "orders", "order-success", "account"].includes(section);
  const farmer = section === "farmers";
  const Icon = order ? PackageCheck : farmer ? Sprout : shopping ? ShoppingBasket : HeartHandshake;
  const image = farmer ? "/role-headers/farmer.webp" : section === "shops" ? "/role-headers/merchant.webp" : section === "account" ? "/role-headers/customer.webp" :
    order || section === "packages" ? "/catalog/cat-rice-dal.webp" : "/catalog/cat-vegetables.webp";
  const title = farmer ? t("কৃষকের কাছ থেকে সরাসরি", "Direct from local farmers") :
    order ? t("তোমার কেনাকাটা", "Your shopping") :
    shopping ? t("করিমগঞ্জের বাজার", "Karimganj marketplace") : t("বাজার পাঠাই সহায়তা", "Marketplace help");
  return (
    <aside className="shop-guide mb-4" aria-label={title}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" decoding="async" />
      <div className="shop-guide-content">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/14"><Icon className="h-4 w-4" aria-hidden="true" /></span>
          <span className="text-sm font-semibold sm:text-base">{title}</span>
        </div>
        <Link href={shopping ? "/shops" : order ? "/orders" : "/products"} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/30 bg-[#12392c]/80 px-2.5 text-xs font-semibold hover:bg-[#12392c] sm:text-sm">
          {shopping && <Store className="hidden h-4 w-4 sm:block" aria-hidden="true" />}
          {shopping ? t("দোকান দেখুন", "Browse shops") : order ? t("আমার অর্ডার", "My orders") : t("পণ্য দেখুন", "Browse products")}
        </Link>
      </div>
    </aside>
  );
}
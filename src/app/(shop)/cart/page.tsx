"use client";

import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, ShoppingCart, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useStore, isExpatRole } from "@/lib/store";
import { COUPON_ERR, useT } from "@/lib/i18n";
import { computeTotals, getFamilyPromo } from "@/lib/pricing";
import { Button, buttonVariants, Card, EmptyState, Input } from "@/components/ui";
import { ProductImage, useSellerName } from "@/components/shop/product-bits";
import { TotalsBlock } from "@/components/shop/order-summary";
import { FamilyOfferPanel } from "@/components/shop/family-offer";


export default function CartPage() {
  const { t, money, n, pick, lang } = useT();
  const db = useStore((s) => s.db);
  const promo=getFamilyPromo(db);
  const session = useStore((s) => s.session);
  const setQty = useStore((s) => s.setQty);
  const remove = useStore((s) => s.removeFromCart);
  const setSession = useStore((s) => s.setSession);
  const sellerName = useSellerName();
  const [code, setCode] = useState(session.couponCode ?? "");
  const isExpat = isExpatRole(session.role);
  const totals = computeTotals(db, session.cart, { zoneId: session.zoneId, couponCode: session.couponCode, isExpat, customerId: session.userId });

  if (!totals.lines.length)
    return (
      <EmptyState
        icon={<ShoppingCart />}
        title={t("আপনার কার্ট খালি", "Your cart is empty")}
        body={t("পছন্দের পণ্য কার্টে যোগ করুন।", "Add some products to get started.")}
        action={<Link href="/products" className={buttonVariants({ size: "lg" })}>{t("বাজার শুরু করুন", "Start shopping")}</Link>}
      />
    );

  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold">{t("আমার কার্ট", "My cart")} ({n(totals.itemCount)})</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {totals.groups.map((g) => (
            <Card key={g.sellerId} className="p-4">
              <h2 className="mb-3 text-sm font-semibold text-ink/70">{sellerName(g)}</h2>
              <ul className="divide-y divide-border">
                {g.lines.map((l) => (
                  <li key={`${l.variantId}:${!!l.packageOffer}`} className="flex gap-3 py-3">
                    <Link href={`/products/${l.product.slug}`} className="w-20 shrink-0"><ProductImage product={l.product} /></Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/products/${l.product.slug}`} className="font-medium hover:text-primary">{pick(l.product)}</Link>
                      <div className="text-xs text-ink/60">{lang === "bn" ? l.variant.labelBn : l.variant.labelEn} · {money(l.variant.priceMinor)}</div>
                      {l.regularPriceMinor > l.variant.priceMinor && (
                        <span className="mt-1 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                          {t("প্যাকেজে সাশ্রয়", "Package savings")} {money((l.regularPriceMinor - l.variant.priceMinor) * l.qty)}
                        </span>
                      )}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-xl border border-border">
                          <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={t("কমান", "Decrease")} onClick={() => setQty(l.productId, l.variantId, l.qty - 1, l.packageOffer)}><Minus /></Button>
                          <span className="w-8 text-center text-sm font-semibold">{n(l.qty)}</span>
                          <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={t("বাড়ান", "Increase")} disabled={l.qty >= l.variant.stock} onClick={() => setQty(l.productId, l.variantId, l.qty + 1, l.packageOffer)}><Plus /></Button>
                        </div>
                        <span className="font-bold text-primary">{money(l.lineTotalMinor)}</span>
                        <Button variant="ghost" size="icon" className="h-9 w-9 text-[#B3261E]" aria-label={t("সরান", "Remove")} onClick={() => { remove(l.productId, l.variantId, l.packageOffer); toast(t("কার্ট থেকে সরানো হয়েছে", "Removed from cart")); }}><Trash2 /></Button>
                      </div>
                      {l.qty > l.variant.stock && <p className="mt-1 text-xs text-[#B3261E]">{t("স্টকে এত পরিমাণ নেই", "Not enough stock")}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-40 lg:self-start">
          <Card className="p-4">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const c = code.trim().toUpperCase();
                const r = computeTotals(db, session.cart, { couponCode: c, zoneId: session.zoneId, isExpat, customerId: session.userId });
                if (r.coupon) { setSession({ couponCode: c }); toast.success(r.couponApplied ? t("কুপন প্রয়োগ হয়েছে", "Coupon applied") : t("বড় অফারটি রাখা হয়েছে", "Kept the better offer")); }
                else toast.error(COUPON_ERR[r.couponError ?? "not_found"][lang === "bn" ? 0 : 1]);
              }}
            >
              <label htmlFor="coupon" className="sr-only">{t("কুপন কোড", "Coupon code")}</label>
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
                <Input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder={isExpat ? "প্রবাসী" : "WELCOME50"} className="pl-9 uppercase" />
              </div>
              <Button type="submit" variant="outline">{t("প্রয়োগ", "Apply")}</Button>
            </form>
            {session.couponCode && (
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-secondary">{session.couponCode} {totals.coupon ? "✓" : `— ${COUPON_ERR[totals.couponError ?? "not_found"][lang === "bn" ? 0 : 1]}`}</span>
                <button className="text-ink/60 underline cursor-pointer" onClick={() => { setSession({ couponCode: undefined }); setCode(""); }}>{t("সরান", "Remove")}</button>
              </div>
            )}
            {(!isExpat || promo.couponEnabled) && <p className="mt-2 text-xs text-ink/55">{isExpat ? <>{t("কুপন", "Coupon")}: প্রবাসী · {n(promo.couponPercent)}% · {t("সর্বোচ্চ", "up to")} {money(promo.couponCapMinor)}</> : "Demo coupon: WELCOME50"}</p>}
          </Card>
          <Card className="p-4">
            <TotalsBlock totals={totals} isExpat={isExpat} />
            {isExpat && <FamilyOfferPanel totals={totals} />}
            <p className="mt-2 text-xs text-ink/55">
              {t("ডেলিভারি চার্জ নির্বাচিত এলাকা অনুযায়ী; ", "Delivery fee by selected area; ")}
              {t("ফ্রি ডেলিভারি", "free delivery over")} {money(db.settings.freeDeliveryThresholdMinor)}{t("-এর বেশি অর্ডারে।", ".")}
            </p>
            <Link href="/checkout" className={buttonVariants({ size: "lg", className: "mt-4 w-full" })}>{t("চেকআউট করুন", "Proceed to checkout")}</Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}

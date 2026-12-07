"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gift, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button, Card } from "@/components/ui";
import { reorderItems } from "@/lib/db/ops";
import { useT } from "@/lib/i18n";
import { getFamilyPromo, type CartTotals } from "@/lib/pricing";
import { useStore } from "@/lib/store";

export function FamilyOfferPanel({ totals }: { totals?: CartTotals }) {
  const { t, money, n } = useT();
  const promo = useStore(s=>getFamilyPromo(s.db));
  if(!promo.enabled&&!promo.couponEnabled)return null;
  const offer = totals?.familyOffer;
  const rewards = [
    t("প্রবাসী সার্ভিস ফি মাফ", "Expat service fee waived"),
    money(promo.step2Minor) + t(" ছাড়", " off"),
    money(promo.step3Minor) + t(" ছাড়", " off"),
  ];
  return (
    <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
      <div className="flex items-center gap-2 font-bold text-primary"><Gift className="h-4 w-4" aria-hidden="true" /> {t("পরিবারের বাজার", "Family groceries")}</div>
      {promo.enabled && (!totals ? (
        <>
          <ol className="mt-2 grid gap-1 sm:grid-cols-3">
            {promo.minimums.map((minimum, i) => <li key={i} className="rounded-lg bg-white/80 p-2"><b>{t("অর্ডার " + n(i + 1), "Order " + (i + 1))}:</b> {money(minimum)}+ · {rewards[i]}</li>)}
          </ol>
          <p className="mt-2 text-ink/70">{t("শুধু সফল ডেলিভারি গোনা হয়। এক অর্ডারে বড় অফারটাই লাগবে।", "Only successfully delivered orders count. The larger offer applies.")}</p>
        </>
      ) : offer ? (
        <div className="mt-1" aria-live="polite">
          <p className="font-medium">{t("অর্ডার " + n(offer.step) + "/৩", "Order " + offer.step + "/3")} · {rewards[offer.step - 1]}</p>
          {offer.pending ? <p>{t("এই ধাপের অফার আগের চলমান অর্ডারে আছে।", "This reward is reserved on an open order.")}</p>
            : offer.remaining > 0 ? <p>{t("ছাড় পেতে আর " + money(offer.remaining) + " টাকার পণ্য নিন।", "Add " + money(offer.remaining) + " in products to qualify.")}</p>
            : totals.familyOfferStep ? <p>{t("এই অর্ডারে অফারটি যোগ হয়েছে।", "Reward applied to this order.")}</p>
            : totals.couponApplied ? <p>{t("এই অর্ডারে বেশি সাশ্রয়ের কুপনটি লাগানো হয়েছে।", "The coupon saves more and has been applied instead.")}</p>
            : null}
        </div>
      ) : <p className="mt-1">{t("প্রথম তিন অর্ডারের ধাপ শেষ।", "You have finished the first three order steps.")}</p>)}
      {promo.couponEnabled && <p className="mt-2 text-xs text-ink/75">{t("কোড", "Code")} <b>প্রবাসী</b> · {n(promo.couponPercent)}% · {t("সর্বোচ্চ", "up to")} {money(promo.couponCapMinor)}</p>}
    </div>
  );
}

export function RebuyFamilyGroceries() {
  const { t, n } = useT();
  const router = useRouter();
  const db = useStore(s => s.db);
  const session = useStore(s => s.session);
  const add = useStore(s => s.addToCart);
  const latest = db.orders.filter(o => o.isExpat && o.customerId === session.userId && o.status === "delivered" && o.paymentStatus !== "refunded")
    .sort((a,b) => (b.deliveredAt ?? b.createdAt).localeCompare(a.deliveredAt ?? a.createdAt))[0];
  if (!latest) return null;
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <h2 className="font-bold">{t("আগের বাজার আবার নিন", "Buy your last groceries again")}</h2>
        <p className="text-sm text-ink/70">{t("বর্তমান দাম ও স্টক অনুযায়ী কার্টে যোগ হবে। পরিমাণ বদলাতে পারবেন।", "Available items are added at current prices. You can adjust quantities in the cart.")}</p>
        <Link href={"/orders/" + latest.id} className="text-sm font-semibold text-primary underline">{latest.code}</Link>
      </div>
      <Button variant="soft" onClick={() => {
        const sold = new Map<string, number>();
        for (const line of session.cart) sold.set(line.variantId, (sold.get(line.variantId) ?? 0) + line.qty);
        let added = 0;
        let requested = 0;
        for (const sub of latest.sellerOrders) for (const line of sub.items) requested += line.qty;
        for (const line of reorderItems(db, latest.id)) {
          const stock = db.products.find(p => p.id === line.productId)?.variants.find(v => v.id === line.variantId)?.stock ?? 0;
          const used = sold.get(line.variantId) ?? 0;
          const qty = Math.max(0, Math.min(line.qty, stock - used, 99 - used));
          if (!qty) continue;
          add(line.productId, line.variantId, qty);
          sold.set(line.variantId, used + qty);
          added += qty;
        }
        if (!added) {
          toast.error(t("যোগ করার মতো স্টক নেই।", "No additional units available to add."));
          return;
        }
        if (added < requested) toast.info(t("স্টক অনুযায়ী " + n(added) + "টি ইউনিট যোগ হয়েছে।", "Added " + added + " units subject to stock."));
        else toast.success(t("আগের বাজার কার্টে যোগ হয়েছে।", "Previous groceries added to your cart."));
        router.push("/cart");
      }}><RotateCcw aria-hidden="true" /> {t("আগের বাজার আবার নিন", "Buy again")}</Button>
    </Card>
  );
}

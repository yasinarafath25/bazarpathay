"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardList, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { reorderItems } from "@/lib/db/ops";
import { Button, buttonVariants, Card, EmptyState, Tabs } from "@/components/ui";
import { StatusBadge } from "@/components/shop/order-bits";

type F = "all" | "active" | "done";

export default function OrdersPage() {
  const { t, money, n, date } = useT();
  const db = useStore((s) => s.db);
  const userId = useStore((s) => s.session.userId);
  const add = useStore((s) => s.addToCart);
  const [f, setF] = useState<F>("all");
  const mine = db.orders.filter((o) => o.customerId === userId);
  const closed = (s: string) => ["delivered", "cancelled", "rejected", "failed_delivery"].includes(s);
  const list = mine.filter((o) => (f === "all" ? true : f === "active" ? !closed(o.status) : closed(o.status)));
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">{t("আমার অর্ডার", "My orders")}</h1>
      <p className="mb-3 text-sm text-ink/65">{t("ডেমোর অর্ডার এই ব্রাউজারেই থাকে। বাতিল অর্ডার সম্পন্ন/বাতিল তালিকায় পাবেন।", "Demo orders stay in this browser. Cancelled orders remain in the Completed/Cancelled tab.")}</p>
      <Tabs value={f} onChange={setF} className="mb-4" items={[
        { value: "all", label: t("সব", "All"), count: mine.length },
        { value: "active", label: t("চলমান", "Active"), count: mine.filter((o) => !closed(o.status)).length },
        { value: "done", label: t("সম্পন্ন/বাতিল", "Completed/Cancelled"), count: mine.filter((o) => closed(o.status)).length },
      ]} />
      {list.length === 0 ? (
        <EmptyState icon={<ClipboardList />} title={t("কোনো অর্ডার নেই", "No orders yet")} action={<Link href="/products" className={buttonVariants()}>{t("বাজার শুরু করুন", "Start shopping")}</Link>} />
      ) : (
        <div className="space-y-3">
          {list.map((o) => {
            const items = o.sellerOrders.flatMap((s) => s.items);
            return (
              <Card key={o.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/orders/${o.id}`} className="font-semibold text-primary hover:underline">{o.code}</Link>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-1 line-clamp-1 text-sm text-ink/70">{items.map((i) => i.nameBn).join(", ")}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-ink/60">{date(o.createdAt)} · {n(items.length)} {t("পণ্য", "items")} · {t("প্রাপক", "to")} {o.recipient.name}</span>
                  <span className="font-bold">{money(o.totalMinor)}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={`/orders/${o.id}`} className={buttonVariants({ size: "sm", variant: "outline" })}>{t("বিস্তারিত ও ট্র্যাক", "Details & tracking")}</Link>
                  <Button size="sm" variant="soft" onClick={() => {
                    const items = reorderItems(db, o.id);
                    items.forEach((i) => add(i.productId, i.variantId, i.qty));
                    toast.success(items.length ? t("আবার কার্টে যোগ হয়েছে", "Added to cart again") : t("পণ্যগুলো এখন পাওয়া যাচ্ছে না", "Items currently unavailable"));
                  }}><RotateCcw /> {t("আবার অর্ডার", "Reorder")}</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Bike, KeyRound, MessageSquare, RotateCcw, Star, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { PAYMENT_LABEL, SELLER_STATUS_LABEL, useT } from "@/lib/i18n";
import { addReview, cancelOrder, reorderItems } from "@/lib/db/ops";
import { Badge, Button, buttonVariants, Card, EmptyState, Modal, Textarea, cn } from "@/components/ui";
import { OrderTimeline, StatusBadge } from "@/components/shop/order-bits";
import { TotalsBlock } from "@/components/shop/order-summary";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, money, n, pick, lang, date } = useT();
  const router = useRouter();
  const db = useStore((s) => s.db);
  const session = useStore((s) => s.session);
  const mutate = useStore((s) => s.mutate);
  const add = useStore((s) => s.addToCart);
  const actor = useActor();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const order = db.orders.find((o) => o.id === id);
  const L = lang === "bn" ? 0 : 1;

  if (!order) return <EmptyState title={t("অর্ডার পাওয়া যায়নি", "Order not found")} action={<Link href="/orders" className={buttonVariants()}>{t("আমার অর্ডার", "My orders")}</Link>} />;
  const isOwner = order.customerId === session.userId;
  if (!isOwner && !["ADMIN", "SUPER_ADMIN"].includes(session.role))
    return <EmptyState title={t("এই অর্ডার দেখার অনুমতি নেই", "You can't view this order")} body={t("ডেমো: সঠিক ভূমিকায় পরিবর্তন করুন।", "Demo: switch to the right role.")} />;

  const rider = db.riders.find((r) => r.id === order.riderId);
  const canCancel = isOwner && ["placed", "payment_confirmed", "cod_pending"].includes(order.status);
  const showOtp = isOwner && !["delivered", "cancelled", "rejected", "failed_delivery"].includes(order.status);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("অর্ডার", "Order")} {order.code}</h1>
          <p className="text-sm text-ink/60">{date(order.createdAt, true)} {order.isExpat && <Badge tone="blue" className="ml-1">{t("প্রবাসী অর্ডার", "Expat order")} · {order.buyerCountry}</Badge>}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {order.status === "delivered" && (
            <Card className="border-secondary bg-secondary/8 p-5">
              <h2 className="font-semibold text-primary">{t("ডেলিভারি সম্পন্ন হয়েছে", "Delivered")} ✓</h2>
              <p className="mt-1 text-sm text-ink/75">
                {order.recipient.name} {t("পণ্য বুঝে পেয়েছেন", "received the order")} — {order.deliveredAt && date(order.deliveredAt, true)}. {t("ওটিপি দিয়ে নিশ্চিত করা হয়েছে।", "Confirmed with OTP.")}
              </p>
            </Card>
          )}
          {showOtp && (
            <Card className="flex items-start gap-3 bg-gold/12 p-4">
              <KeyRound className="mt-0.5 h-5 w-5 text-[#6b4c10]" />
              <div className="text-sm">
                <div className="font-semibold">{t("ডেলিভারি ওটিপি", "Delivery OTP")}: <span className="tracking-widest">{n(order.deliveryOtp)}</span> <span className="font-normal">({t("ডেমো", "demo")})</span></div>
                <p className="text-ink/70">{t("শুধু পণ্য হাতে পেলে ডেলিভারি কর্মীকে কোডটি দিন।", "Share this code with the rider only when you receive the goods.")}</p>
              </div>
            </Card>
          )}
          <Card className="p-5">
            <h2 className="mb-4 font-semibold">{t("অর্ডার ট্র্যাকিং", "Order tracking")}</h2>
            <OrderTimeline order={order} />
            {rider && (
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-cream p-3 text-sm">
                <Bike className="h-5 w-5 text-secondary" />
                <span>{t("ডেলিভারি কর্মী", "Rider")}: <strong>{pick(rider)}</strong> · {n(rider.phone)} · {rider.vehicleBn}</span>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-semibold">{t("পণ্যসমূহ", "Items")}</h2>
            {order.sellerOrders.map((so) => {
              const seller = so.sellerType === "farmer" ? db.farmers.find((f) => f.id === so.sellerId) : db.merchants.find((m) => m.id === so.sellerId);
              return (
                <div key={so.id} className="mb-4 last:mb-0">
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-ink/70">{pick(seller)}</span>
                    <Badge tone={so.status === "rejected" ? "red" : "gray"}>{SELLER_STATUS_LABEL[so.status][L]}</Badge>
                  </div>
                  <ul className="divide-y divide-border rounded-xl border border-border">
                    {so.items.map((it) => (
                      <li key={it.variantId} className={cn("flex justify-between p-3 text-sm", so.status === "rejected" && "text-ink/40 line-through")}>
                        <span>{lang === "bn" ? it.nameBn : it.nameEn} <span className="text-ink/55">({it.variantLabelBn}) × {n(it.qty)}</span></span>
                        <span>{money(it.lineTotalMinor)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </Card>

          {order.status === "delivered" && isOwner && !order.reviewed && (
            <Card className="p-5">
              <h2 className="mb-2 font-semibold">{t("রিভিউ দিন", "Leave a review")}</h2>
              <div className="flex gap-1" role="radiogroup" aria-label={t("রেটিং", "Rating")}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <button key={i} role="radio" aria-checked={rating === i} aria-label={`${i}`} onClick={() => setRating(i)} className="p-1 cursor-pointer">
                    <Star className={cn("h-7 w-7", i <= rating ? "fill-gold text-gold" : "text-ink/25")} />
                  </button>
                ))}
              </div>
              <Textarea className="mt-2" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} placeholder={t("আপনার অভিজ্ঞতা লিখুন (ঐচ্ছিক)", "Share your experience (optional)")} />
              <Button className="mt-3" onClick={() => {
                mutate((d) => addReview(d, order.id, session.userId, actor.name, rating, comment.trim()));
                toast.success(t("ধন্যবাদ! রিভিউ যোগ হয়েছে", "Thanks! Review added"));
              }}>{t("জমা দিন", "Submit")}</Button>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-2 font-semibold">{t("ডেলিভারি", "Delivery")}</h2>
            <p className="text-sm"><strong>{order.recipient.name}</strong> ({order.recipient.relation}) · {n(order.recipient.phone)}</p>
            <p className="text-sm text-ink/70">{order.recipient.addressLine}</p>
            <p className="mt-1 text-sm text-ink/70">{date(order.scheduledDate)} · {order.slot}</p>
            {order.message && <p className="mt-3 rounded-xl bg-cream p-3 text-sm italic text-ink/75">“{order.message}”</p>}
          </Card>
          <Card className="p-5">
            <TotalsBlock totals={order} isExpat={order.isExpat} />
            {order.advanceDeliveryFeeMinor && order.paymentStatus === "cod_due" && !["cancelled", "rejected", "failed_delivery"].includes(order.status) ? <p className="mt-2 text-sm">{t("অগ্রিম দেওয়া (ডেমো)", "Advance paid (demo)")}: {money(order.advanceDeliveryFeeMinor)} · {t("হাতে পেলে বাকি", "Remaining on delivery")}: {money(order.totalMinor - order.advanceDeliveryFeeMinor)}</p> : null}
            <p className="mt-3 text-sm">{t("পেমেন্ট", "Payment")}: {PAYMENT_LABEL[order.paymentMethod][L]} — <Badge tone={order.paymentStatus === "failed" ? "red" : order.paymentStatus === "pending" ? "gold" : "green"}>{PAYMENT_LABEL[order.paymentStatus][L]}</Badge></p>
          </Card>
          <div className="grid gap-2">
            <Button variant="soft" onClick={() => {
              const items = reorderItems(db, order.id);
              items.forEach((i) => add(i.productId, i.variantId, i.qty));
              toast.success(t("কার্টে যোগ হয়েছে", "Added to cart"));
              router.push("/cart");
            }}><RotateCcw /> {t("আবার অর্ডার করুন", "Reorder")}</Button>
            <Link href={`/support?order=${order.code}`} className={buttonVariants({ variant: "outline" })}><MessageSquare /> {t("সমস্যা জানান", "Report a problem")}</Link>
            {canCancel && <Button variant="ghost" className="text-[#B3261E]" onClick={() => setCancelOpen(true)}><XCircle /> {t("অর্ডার বাতিল", "Cancel order")}</Button>}
          </div>
        </aside>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title={t("অর্ডার বাতিল করবেন?", "Cancel this order?")}>
        <p className="text-sm text-ink/70">{t("বিক্রেতা গ্রহণ করার আগে বাতিল করা যায়। অগ্রিম পেমেন্ট হলে রিফান্ড অনুরোধ তৈরি হবে।", "You can cancel before a seller accepts. If prepaid, a refund request will be created.")}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCancelOpen(false)}>{t("না", "No")}</Button>
          <Button variant="danger" onClick={() => {
            try { mutate((d) => cancelOrder(d, order.id, actor, t("গ্রাহক বাতিল করেছেন", "Cancelled by customer"))); toast.success(t("অর্ডার বাতিল হয়েছে", "Order cancelled")); }
            catch { toast.error(t("এখন আর বাতিল করা যাবে না", "Too late to cancel")); }
            setCancelOpen(false);
          }}>{t("বাতিল করুন", "Cancel order")}</Button>
        </div>
      </Modal>
    </div>
  );
}

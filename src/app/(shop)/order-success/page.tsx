"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, KeyRound } from "lucide-react";
import { useStore } from "@/lib/store";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, useT } from "@/lib/i18n";
import { Badge, buttonVariants, Card, EmptyState } from "@/components/ui";
import { ForeignEstimate } from "@/components/shop/foreign";

function Inner() {
  const id = useSearchParams().get("id");
  const { t, money, n, lang, date } = useT();
  const order = useStore((s) => s.db.orders.find((o) => o.id === id));
  if (!order) return <EmptyState title={t("অর্ডার পাওয়া যায়নি", "Order not found")} action={<Link href="/orders" className={buttonVariants()}>{t("আমার অর্ডার", "My orders")}</Link>} />;
  const pending = order.paymentStatus === "pending";
  const L = lang === "bn" ? 0 : 1;
  return (
    <div className="mx-auto max-w-xl text-center">
      <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-secondary/15 text-secondary">
        {pending ? <Clock className="h-10 w-10 text-gold" /> : <CheckCircle2 className="h-10 w-10" />}
      </motion.div>
      <h1 className="mt-4 text-2xl font-bold">{pending ? t("অর্ডার গ্রহণ হয়েছে — পেমেন্ট যাচাই চলছে", "Order received — payment being verified") : t("অর্ডার সফল হয়েছে!", "Order placed!")}</h1>
      <p className="mt-1 text-ink/65">{t("অর্ডার নম্বর", "Order number")}: <strong className="text-ink">{order.code}</strong></p>
      <Card className="mt-6 p-5 text-left">
        <dl className="grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-ink/60">{t("প্রাপক", "Recipient")}</dt><dd className="text-right font-medium">{order.recipient.name} ({order.recipient.relation})</dd>
          <dt className="text-ink/60">{t("ডেলিভারি", "Delivery")}</dt><dd className="text-right">{date(order.scheduledDate)} · {order.slot}</dd>
          <dt className="text-ink/60">{t("পেমেন্ট", "Payment")}</dt><dd className="text-right">{PAYMENT_LABEL[order.paymentMethod][L]} · <Badge tone={pending ? "gold" : "green"}>{PAYMENT_LABEL[order.paymentStatus][L]}</Badge></dd>
          <dt className="text-ink/60">{t("স্ট্যাটাস", "Status")}</dt><dd className="text-right">{ORDER_STATUS_LABEL[order.status][L]}</dd>
          <dt className="font-semibold">{t("সর্বমোট", "Total")}</dt><dd className="text-right"><span className="font-bold text-primary">{money(order.totalMinor)}</span><br /><ForeignEstimate minor={order.totalMinor} /></dd>
        </dl>
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-gold/15 p-3 text-sm">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[#6b4c10]" />
          <div>
            <div className="font-semibold">{t("ডেলিভারি ওটিপি", "Delivery OTP")}: <span className="tracking-widest">{n(order.deliveryOtp)}</span> <span className="text-xs font-normal">({t("ডেমো", "demo")})</span></div>
            <p className="text-ink/70">{t("ডেলিভারি কর্মীকে এই কোড দিলে ডেলিভারি সম্পন্ন হবে। প্রোডাকশনে এটি প্রাপকের মোবাইলে এসএমএস হবে।", "Give this code to the rider to complete delivery. In production it is sent to the recipient by SMS.")}</p>
          </div>
        </div>
      </Card>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href={`/orders/${order.id}`} className={buttonVariants({ size: "lg" })}>{t("অর্ডার ট্র্যাক করুন", "Track order")}</Link>
        <Link href="/products" className={buttonVariants({ size: "lg", variant: "outline" })}>{t("আরও কেনাকাটা", "Keep shopping")}</Link>
      </div>
      <p className="mt-4 text-sm text-ink/65">
        <Link href="/orders" className="font-semibold text-primary underline">{t("আমার অর্ডার", "My orders")}</Link>
        {" · "}{t("ডেমো অর্ডার এই ব্রাউজারেই সেভ হয়। ট্র্যাকিং পেজে বাতিল করার সুযোগ দেখা যাবে, যদি অর্ডারটি তখনও বাতিল করা যায়।", "Demo orders are saved in this browser. If the order can still be cancelled, the option appears on its tracking page.")}
      </p>
    </div>
  );
}

export default function OrderSuccessPage() {
  return <Suspense><Inner /></Suspense>;
}

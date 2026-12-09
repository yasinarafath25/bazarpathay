"use client";

import { Check, ChefHat, PackageCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { SELLER_STATUS_LABEL, useT } from "@/lib/i18n";
import { advanceSellerOrder, DomainError } from "@/lib/db/ops";
import { packetCode } from "@/lib/order-reference";
import type { Order, SellerOrder, SellerOrderStatus } from "@/lib/types";
import { Badge, Button, Card } from "@/components/ui";
import { StatusBadge } from "@/components/shop/order-bits";

export function SellerOrderCard({ order, so, big }: { order: Order; so: SellerOrder; big?: boolean }) {
  const { t, money, n, pick, lang, date } = useT();
  const mutate = useStore((s) => s.mutate);
  const zones = useStore((s) => s.db.zones);
  const actor = useActor();
  const L = lang === "bn" ? 0 : 1;
  const go = (to: SellerOrderStatus, msg: string) => {
    try {
      mutate((d) => advanceSellerOrder(d, order.id, so.id, to, actor));
      toast.success(msg, { description: order.code });
    } catch (e) {
      const code = e instanceof DomainError ? e.code : "error";
      toast.error(code === "payment_pending" ? t("পেমেন্ট যাচাই হয়নি — অ্যাডমিন যাচাইয়ের অপেক্ষা", "Payment not verified yet — awaiting admin") : t("এই ধাপ এখন করা যাবে না", "This step isn't allowed now"));
    }
  };
  const closed = ["cancelled", "rejected", "failed_delivery"].includes(order.status);
  const size = big ? "lg" : "md";
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold">{order.code} {order.isExpat && <Badge tone="blue">{t("প্রবাসী", "Expat")}</Badge>}</div>
        <div className="flex gap-1.5">
          <Badge tone={so.status === "pending" ? "gold" : so.status === "rejected" ? "red" : "green"}>{SELLER_STATUS_LABEL[so.status][L]}</Badge>
          <StatusBadge status={order.status} />
        </div>
      </div>
      <p className="mt-1 text-sm">{t("প্যাকেট কোড", "Packet code")}: <bdi className="font-mono font-semibold">{packetCode(order, so.id)}</bdi></p>
      <p className="mt-1 text-xs text-ink/55">
        {date(order.createdAt, true)} · {t("ডেলিভারি", "Delivery")}: {date(order.scheduledDate)} {order.slot} · {t("এলাকা", "Area")}: {pick(zones.find((z) => z.id === order.recipient.zoneId))}
      </p>
      <ul className="mt-3 divide-y divide-border rounded-xl border border-border text-sm">
        {so.items.map((it) => (
          <li key={it.variantId} className="flex justify-between p-2.5">
            <span>{lang === "bn" ? it.nameBn : it.nameEn} <span className="text-ink/55">({it.variantLabelBn}) × {n(it.qty)}</span></span>
            <span>{money(it.lineTotalMinor)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-between text-sm">
        <span className="text-ink/60">{t("কমিশন", "Commission")} ({n(so.commissionRateBp / 100)}%): -{money(so.commissionMinor)}</span>
        <span className="font-bold">{money(so.subtotalMinor)}</span>
      </div>
      {order.paymentStatus === "pending" && <p className="mt-2 text-xs text-[#6b4c10]">{t("পেমেন্ট যাচাই অপেক্ষমাণ", "Payment verification pending")}</p>}
      {!closed && (
        <div className="mt-3 flex flex-wrap gap-2">
          {so.status === "pending" && (
            <>
              <Button size={size} onClick={() => go("accepted", t("অর্ডার গ্রহণ করা হয়েছে", "Order accepted"))}><Check /> {t("গ্রহণ করুন", "Accept")}</Button>
              <Button size={size} variant="outline" className="text-[#B3261E]" onClick={() => go("rejected", t("অর্ডার প্রত্যাখ্যাত", "Order rejected"))}><X /> {t("প্রত্যাখ্যান", "Reject")}</Button>
            </>
          )}
          {so.status === "accepted" && <Button size={size} onClick={() => go("preparing", t("প্রস্তুত শুরু", "Preparing"))}><ChefHat /> {t("প্রস্তুত শুরু করুন", "Start preparing")}</Button>}
          {so.status === "preparing" && <Button size={size} variant="gold" onClick={() => go("ready", t("পিকআপের জন্য প্রস্তুত", "Ready for pickup"))}><PackageCheck /> {t("পিকআপের জন্য প্রস্তুত", "Mark ready for pickup")}</Button>}
          {so.status === "ready" && <span className="text-sm text-secondary">{t("ডেলিভারি কর্মীর অপেক্ষায়", "Waiting for rider")}</span>}
        </div>
      )}
    </Card>
  );
}

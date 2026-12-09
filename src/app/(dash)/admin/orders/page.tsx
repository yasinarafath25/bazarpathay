"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, SELLER_STATUS_LABEL, useT } from "@/lib/i18n";
import { cancelOrder } from "@/lib/db/ops";
import { normalizeOrderReference, packetCode } from "@/lib/order-reference";
import type { Order, OrderStatus } from "@/lib/types";
import { Badge, Button, Card, Input, Modal, Select } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";
import { OrderTimeline, StatusBadge } from "@/components/shop/order-bits";
import { TotalsBlock } from "@/components/shop/order-summary";

export default function AdminOrders() {
  const { t, money, lang, date, pick, n } = useT();
  const db = useStore((s) => s.db);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const L = lang === "bn" ? 0 : 1;
  const query = normalizeOrderReference(q);
  const list = db.orders.filter((o) => (!status || o.status === status) && [
    o.code, o.recipient.name, db.profiles.find((p) => p.id === o.customerId)?.name ?? "",
    ...o.sellerOrders.map((so) => packetCode(o, so.id)),
  ].some((value) => normalizeOrderReference(value).includes(query)));
  const sel: Order | undefined = db.orders.find((o) => o.id === open);
  return (
    <div>
      <PageTitle title={t("অর্ডার ব্যবস্থাপনা", "Order management")} subtitle={`${n(list.length)} ${t("টি অর্ডার", "orders")}`} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_220px]">
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" /><Input aria-label={t("খুঁজুন", "Search")} className="pl-9" placeholder={t("অর্ডার, প্যাকেট কোড বা নাম", "Order, packet code or name")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select aria-label={t("স্ট্যাটাস", "Status")} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t("সব স্ট্যাটাস", "All statuses")}</option>
          {(Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s][L]}</option>)}
        </Select>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-ink/60"><tr><th className="p-3">{t("অর্ডার", "Order")}</th><th className="p-3">{t("গ্রাহক", "Customer")}</th><th className="p-3">{t("প্রাপক", "Recipient")}</th><th className="p-3">{t("পেমেন্ট", "Payment")}</th><th className="p-3">{t("স্ট্যাটাস", "Status")}</th><th className="p-3 text-right">{t("মোট", "Total")}</th></tr></thead>
          <tbody>
            {!list.length && <tr><td colSpan={6} className="p-4 text-ink/60">{t("এই খোঁজে কোনো অর্ডার পাওয়া যায়নি। ডেমোর অর্ডার যে ব্রাউজারে দেওয়া হয়, সেখানেই থাকে।", "No matching orders. Demo orders stay in the browser where they are placed.")}</td></tr>}
            {list.map((o) => (
              <tr key={o.id} className="cursor-pointer border-t border-border hover:bg-cream" onClick={() => setOpen(o.id)}>
                <td className="p-3"><button className="font-semibold text-primary underline-offset-2 hover:underline cursor-pointer">{o.code}</button><div className="text-xs text-ink/55">{date(o.createdAt, true)}</div></td>
                <td className="p-3">{db.profiles.find((p) => p.id === o.customerId)?.name} {o.isExpat && <Badge tone="blue">{o.buyerCountry}</Badge>}</td>
                <td className="p-3">{o.recipient.name}</td>
                <td className="p-3 text-xs">{PAYMENT_LABEL[o.paymentMethod][L]}<br /><Badge tone={o.paymentStatus === "pending" ? "gold" : o.paymentStatus === "failed" ? "red" : "green"}>{PAYMENT_LABEL[o.paymentStatus][L]}</Badge></td>
                <td className="p-3"><StatusBadge status={o.status} /></td>
                <td className="p-3 text-right font-semibold">{money(o.totalMinor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Modal open={!!sel} onClose={() => setOpen(null)} title={`${t("অর্ডার", "Order")} ${sel?.code ?? ""}`}>
        {sel && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div><div className="text-ink/55">{t("গ্রাহক", "Customer")}</div>{db.profiles.find((p) => p.id === sel.customerId)?.name} ({sel.buyerCountry})</div>
              <div><div className="text-ink/55">{t("প্রাপক", "Recipient")}</div>{sel.recipient.name}, {pick(db.zones.find((z) => z.id === sel.recipient.zoneId))}</div>
              <div><div className="text-ink/55">{t("ডেলিভারি কর্মী", "Rider")}</div>{pick(db.riders.find((r) => r.id === sel.riderId)) || "—"}</div>
              <div><div className="text-ink/55">{t("পেমেন্ট রেফারেন্স", "Payment ref")}</div>{db.payments.find((p) => p.orderId === sel.id)?.providerRef}</div>
            </div>
            <div>
              {sel.sellerOrders.map((so) => (
                <div key={so.id} className="flex justify-between border-t border-border py-1.5">
                  <span>{pick(so.sellerType === "merchant" ? db.merchants.find((m) => m.id === so.sellerId) : db.farmers.find((f) => f.id === so.sellerId))} · {SELLER_STATUS_LABEL[so.status][L]}<br /><bdi className="font-mono text-xs">{packetCode(sel, so.id)}</bdi></span>
                  <span>{money(so.subtotalMinor)} <span className="text-ink/55">({t("কমিশন", "comm.")} {money(so.commissionMinor)})</span></span>
                </div>
              ))}
            </div>
            <TotalsBlock totals={sel} isExpat={sel.isExpat} />
            <OrderTimeline order={sel} />
            {!["delivered", "cancelled", "rejected", "failed_delivery"].includes(sel.status) && (
              <Button variant="danger" className="w-full" onClick={() => { mutate((d) => cancelOrder(d, sel.id, actor, t("অ্যাডমিন বাতিল করেছেন", "Cancelled by admin"))); toast.success(t("অর্ডার বাতিল হয়েছে (অডিট লগে রেকর্ড)", "Order cancelled (recorded in audit log)")); }}>
                {t("অর্ডার বাতিল (অ্যাডমিন)", "Cancel order (admin)")}
              </Button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

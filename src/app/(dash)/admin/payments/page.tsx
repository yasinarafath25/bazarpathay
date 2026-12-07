"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { PAYMENT_LABEL, useT } from "@/lib/i18n";
import { decideRefund, verifyPendingPayment } from "@/lib/db/ops";
import { Badge, Button, Card, DemoTag, Stat, Tabs } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";

export default function AdminPayments() {
  const { t, money, lang, date, n } = useT();
  const db = useStore((s) => s.db);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const [tab, setTab] = useState<"tx" | "verify" | "refunds">("tx");
  const L = lang === "bn" ? 0 : 1;
  const code = (orderId: string) => db.orders.find((o) => o.id === orderId)?.code ?? "—";
  const pending = db.orders.filter((o) => o.paymentStatus === "pending");
  const collected = db.payments.filter((p) => p.status === "succeeded" || p.status === "cod_collected").reduce((s, p) => s + p.amountMinor, 0);
  return (
    <div>
      <PageTitle title={t("পেমেন্ট ও রিফান্ড", "Payments & refunds")} subtitle={t("সব লেনদেন সিমুলেটেড — কোনো আসল অর্থ নেই", "All transactions are simulated — no real money")} action={<DemoTag />} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("সংগৃহীত", "Collected")} value={money(collected)} />
        <Stat label={t("লেনদেন", "Transactions")} value={n(db.payments.length)} />
        <Stat label={t("যাচাই অপেক্ষমাণ", "Awaiting verification")} value={n(pending.length)} />
        <Stat label={t("রিফান্ড অনুরোধ", "Refund requests")} value={n(db.refunds.filter((r) => r.status === "requested").length)} />
      </div>
      <Tabs value={tab} onChange={setTab} className="mb-4" items={[
        { value: "tx", label: t("লেনদেন", "Transactions"), count: db.payments.length },
        { value: "verify", label: t("যাচাই", "Verify"), count: pending.length },
        { value: "refunds", label: t("রিফান্ড", "Refunds"), count: db.refunds.length },
      ]} />
      {tab === "tx" && (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-ink/60"><tr><th className="p-3">{t("রেফারেন্স", "Reference")}</th><th className="p-3">{t("অর্ডার", "Order")}</th><th className="p-3">{t("পদ্ধতি", "Method")}</th><th className="p-3">{t("তারিখ", "Date")}</th><th className="p-3">{t("স্ট্যাটাস", "Status")}</th><th className="p-3 text-right">{t("পরিমাণ", "Amount")}</th></tr></thead>
            <tbody>
              {db.payments.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="p-3 font-mono text-xs">{p.providerRef}</td><td className="p-3">{code(p.orderId)}</td><td className="p-3">{PAYMENT_LABEL[p.method][L]}</td>
                  <td className="p-3 text-ink/60">{date(p.createdAt, true)}</td>
                  <td className="p-3"><Badge tone={p.status === "failed" ? "red" : p.status === "pending" || p.status === "cod_due" ? "gold" : p.status === "refunded" ? "gray" : "green"}>{PAYMENT_LABEL[p.status][L]}</Badge></td>
                  <td className="p-3 text-right font-semibold">{money(p.amountMinor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {tab === "verify" && (
        <div className="space-y-3">
          <p className="text-sm text-ink/65">{t("প্রোডাকশনে গেটওয়ের ওয়েবহুক বা সার্ভার-সাইড যাচাই এটি স্বয়ংক্রিয়ভাবে করবে; এখানে ম্যানুয়াল সিমুলেশন।", "In production, gateway webhooks / server-side verification do this automatically; manual simulation here.")}</p>
          {pending.length === 0 && <Card className="p-6 text-center text-sm text-ink/60">{t("যাচাইয়ের অপেক্ষায় কোনো পেমেন্ট নেই। চেকআউটে ‘অপেক্ষমাণ’ ফলাফল বেছে পরীক্ষা করুন।", "Nothing to verify. Choose the ‘Pending’ outcome at checkout to test.")}</Card>}
          {pending.map((o) => (
            <Card key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div><div className="font-semibold">{o.code}</div><div className="text-sm text-ink/60">{PAYMENT_LABEL[o.paymentMethod][L]} · {money(o.totalMinor)}</div></div>
              <div className="flex gap-2">
                <Button onClick={() => { mutate((d) => verifyPendingPayment(d, o.id, true, actor)); toast.success(t("পেমেন্ট নিশ্চিত", "Payment verified")); }}>{t("সফল হিসেবে নিশ্চিত", "Mark succeeded")}</Button>
                <Button variant="outline" className="text-[#B3261E]" onClick={() => { mutate((d) => verifyPendingPayment(d, o.id, false, actor)); toast(t("পেমেন্ট ব্যর্থ — অর্ডার বাতিল", "Payment failed — order cancelled")); }}>{t("ব্যর্থ", "Mark failed")}</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {tab === "refunds" && (
        <div className="space-y-3">
          {db.refunds.length === 0 && <Card className="p-6 text-center text-sm text-ink/60">{t("কোনো রিফান্ড অনুরোধ নেই।", "No refund requests.")}</Card>}
          {db.refunds.map((r) => (
            <Card key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="font-semibold">{code(r.orderId)} · {money(r.amountMinor)}</div>
                <div className="text-sm text-ink/60">{r.reason} · {date(r.createdAt)}</div>
              </div>
              {r.status === "requested" ? (
                <div className="flex gap-2">
                  <Button onClick={() => { mutate((d) => decideRefund(d, r.id, true, actor)); toast.success(t("রিফান্ড অনুমোদিত (সিমুলেটেড)", "Refund approved (simulated)")); }}>{t("অনুমোদন", "Approve")}</Button>
                  <Button variant="outline" onClick={() => { mutate((d) => decideRefund(d, r.id, false, actor)); toast(t("রিফান্ড প্রত্যাখ্যাত", "Refund rejected")); }}>{t("প্রত্যাখ্যান", "Reject")}</Button>
                </div>
              ) : <Badge tone={r.status === "approved" ? "green" : "red"}>{r.status === "approved" ? t("অনুমোদিত", "Approved") : t("প্রত্যাখ্যাত", "Rejected")}</Badge>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

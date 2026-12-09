"use client";

import Link from "next/link";
import { packetCode } from "@/lib/order-reference";
import { useState } from "react";
import { Bike, CheckCircle2, Coins, ReceiptText, KeyRound, MapPin, Navigation, PackageCheck, Phone, Store, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { confirmDelivery, DomainError, failDelivery, riderAccept, riderAdvance } from "@/lib/db/ops";
import type { Order } from "@/lib/types";
import { Badge, Button, buttonVariants, Card, DemoTag, EmptyState, Input, Modal, Select, Stat, Tabs } from "@/components/ui";
import { StatusBadge } from "@/components/shop/order-bits";

type Tab = "available" | "mine" | "done";

export default function DeliveryPage() {
  const { t, pick, money, n } = useT();
  const db = useStore((s) => s.db);
  const rid = useStore((s) => s.session.activeRiderId);
  const setSession = useStore((s) => s.setSession);
  const mutate = useStore((s) => s.mutate);
  const [tab, setTab] = useState<Tab>("available");
  const rider = db.riders.find((r) => r.id === rid)!;
  const available = db.orders.filter((o) => o.status === "ready_for_pickup" && !o.riderId);
  const mine = db.orders.filter((o) => o.riderId === rid && ["rider_assigned", "picked_up", "out_for_delivery"].includes(o.status));
  const done = db.orders.filter((o) => o.riderId === rid && ["delivered", "failed_delivery"].includes(o.status));
  const delivered = done.filter((o) => o.status === "delivered");
  const earnings = delivered.length * db.settings.riderFeeMinor;
  const list = tab === "available" ? available : tab === "mine" ? mine : done;

  return (
    <DashboardShell roles={["DELIVERY_PARTNER"]} title={t("ডেলিভারি ড্যাশবোর্ড", "Delivery dashboard")} nav={[{ href: "/delivery", label: t("আমার ডেলিভারি", "My deliveries"), icon: Bike }]}>
      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-gold bg-gold/8 p-3 text-sm">
        <DemoTag /> <label htmlFor="rider-switch">{t("যে কর্মী হিসেবে দেখছেন", "Viewing as rider")}:</label>
        <Select id="rider-switch" className="h-9 w-auto" value={rid} onChange={(e) => setSession({ activeRiderId: e.target.value })}>
          {db.riders.map((r) => <option key={r.id} value={r.id}>{pick(r)}</option>)}
        </Select>
      </div>
      <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-primary text-white"><Bike className="h-6 w-6" /></span>
          <div>
            <h1 className="text-lg font-bold">{pick(rider)}</h1>
            <p className="text-sm text-ink/60">{rider.vehicleBn} · {rider.zoneIds.map((z) => pick(db.zones.find((x) => x.id === z))).join(", ")}</p>
          </div>
        </div>
        <Button variant={rider.online ? "secondary" : "outline"} onClick={() => mutate((d) => { const r = d.riders.find((x) => x.id === rid)!; r.online = !r.online; })} aria-pressed={rider.online} disabled={rider.status !== "active"}>
          <span className={`h-2.5 w-2.5 rounded-full ${rider.online ? "bg-[#9BE3B4]" : "bg-ink/30"}`} /> {rider.online ? t("অনলাইন", "Online") : t("অফলাইন", "Offline")}
        </Button>
      </Card>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label={t("নতুন কাজ", "Available")} value={n(available.length)} icon={<PackageCheck />} />
        <Stat label={t("চলমান", "Active")} value={n(mine.length)} icon={<Navigation />} />
        <Stat label={t("আয়", "Earnings")} value={money(earnings)} hint={`${n(delivered.length)} × ${money(db.settings.riderFeeMinor)}`} icon={<Coins />} />
      </div>
      <Tabs value={tab} onChange={setTab} className="mb-4" items={[
        { value: "available", label: t("নতুন কাজ", "Available"), count: available.length },
        { value: "mine", label: t("আমার চলমান", "My active"), count: mine.length },
        { value: "done", label: t("সম্পন্ন", "Completed"), count: done.length },
      ]} />
      {!rider.online && tab === "available" && <p className="mb-3 text-sm text-[#6b4c10]">{t("নতুন কাজ নিতে অনলাইন হোন।", "Go online to accept new jobs.")}</p>}
      {list.length === 0 ? (
        <EmptyState icon={<CheckCircle2 />} title={t("এই তালিকায় কিছু নেই", "Nothing here")} body={tab === "available" ? t("দোকান অর্ডার প্রস্তুত করলে এখানে দেখা যাবে।", "Orders appear here once shops mark them ready.") : undefined} />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">{list.map((o) => <DeliveryCard key={o.id} order={o} riderId={rid} canAccept={rider.online && rider.status === "active"} onAccepted={() => setTab("mine")} />)}</div>
      )}
    </DashboardShell>
  );
}

function DeliveryCard({ order, riderId, canAccept, onAccepted }: { order: Order; riderId: string; canAccept: boolean; onAccepted: () => void }) {
  const { t, pick, money, n, date } = useT();
  const db = useStore((s) => s.db);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const [otp, setOtp] = useState("");
  const [failOpen, setFailOpen] = useState(false);
  const [reason, setReason] = useState("প্রাপককে পাওয়া যায়নি");
  const mineActive = order.riderId === riderId;
  const showAddress = mineActive; // privacy: full address only once assigned
  const zone = db.zones.find((z) => z.id === order.recipient.zoneId);
  const run = (fn: () => void, ok: string) => {
    try { fn(); toast.success(ok, { description: order.code }); }
    catch (e) {
      const code = e instanceof DomainError ? e.code : "";
      toast.error(code === "partial_requires_review" ? t("একটি দোকান পণ্য দিতে পারেনি। অ্যাডমিনের পর্যালোচনা দরকার।", "A seller rejected items. Admin must review this order.") : code === "otp_mismatch" ? t("ওটিপি মেলেনি। প্রাপকের কাছ থেকে সঠিক কোড নিন।", "OTP doesn't match. Get the correct code from the recipient.") : t("এই ধাপ এখন করা যাবে না", "This step isn't allowed now"));
    }
  };
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-lg bg-primary/8 px-2.5 py-1 font-bold tabular-nums text-primary">{order.code}</span>
        <StatusBadge status={order.status} />
      </div>
      <p className="text-xs text-ink/55">{date(order.scheduledDate)} · {order.slot} · {order.paymentMethod === "cod" ? <Badge tone="gold">{t("ক্যাশ সংগ্রহ", "Collect cash")}: {money(order.totalMinor - (order.advanceDeliveryFeeMinor ?? 0))}</Badge> : <Badge>{t("অগ্রিম পরিশোধিত", "Prepaid")}</Badge>}</p>
      <div className="mt-3 space-y-2 text-sm">
        <div className="rounded-xl bg-cream p-3">
          <div className="mb-1 flex items-center gap-1.5 font-semibold"><Store className="h-4 w-4 text-secondary" /> {t("পিকআপ", "Pickup")}</div>
          {order.sellerOrders.filter((s) => s.status !== "rejected").map((s, stopIndex) => {
            const seller = s.sellerType === "merchant" ? db.merchants.find((m) => m.id === s.sellerId) : db.farmers.find((f) => f.id === s.sellerId);
            const market = s.sellerType === "merchant" ? pick(db.markets.find((m) => m.id === db.merchants.find((x) => x.id === s.sellerId)?.marketId)) : (seller && "villageBn" in seller ? seller.villageBn : "");
            const phone = seller && "phone" in seller ? seller.phone : "";
            return (
              <div key={s.id} className="mt-2 flex items-start gap-2 rounded-lg bg-white p-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">{n(stopIndex + 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">{pick(seller)}</p>
                  {mineActive && <p className="text-xs text-ink/70">{t("প্যাকেট কোড", "Packet code")}: <bdi className="font-mono">{packetCode(order, s.id)}</bdi></p>}
                  <p className="text-xs text-ink/65">{market}{phone && <> · {n(phone)}</>}</p>
                </div>
                <span className="shrink-0 whitespace-nowrap text-xs font-medium">{n(s.items.reduce((a, i) => a + i.qty, 0))} {t("পণ্য", "items")}</span>
              </div>
            );
          })}
        </div>
        <div className="rounded-xl bg-cream p-3">
          <div className="mb-1 flex items-center gap-1.5 font-semibold"><MapPin className="h-4 w-4 text-secondary" /> {t("ডেলিভারি", "Drop-off")}</div>
          {showAddress ? (
            <>
              <div>{order.recipient.name} ({order.recipient.relation}) · <a className="text-primary underline" href={`tel:${order.recipient.phone}`}><Phone className="inline h-3.5 w-3.5" /> {n(order.recipient.phone)}</a></div>
              <div className="text-ink/75">{order.recipient.addressLine}</div>
              {order.recipient.landmark && <div className="text-ink/60">{t("নির্দেশনা", "Instructions")}: {order.recipient.landmark}</div>}
            </>
          ) : (
            <div className="text-ink/75">{pick(zone)} — {t("কাজ গ্রহণের পর পূর্ণ ঠিকানা দেখা যাবে", "full address shown after you accept")}</div>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {mineActive && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={"/delivery/receipt/" + order.id} target="_blank" rel="noopener noreferrer"><ReceiptText /> {t("অর্ডারের রশিদ খুলুন", "View order receipt")}</Link>}
        {order.status === "ready_for_pickup" && <Button size="lg" disabled={!canAccept} onClick={() => run(() => { mutate((d) => riderAccept(d, order.id, riderId, actor)); onAccepted(); }, t("কাজ গ্রহণ করা হয়েছে", "Job accepted"))}>{t("কাজ গ্রহণ করুন", "Accept job")}</Button>}
        {mineActive && order.status === "rider_assigned" && <Button size="lg" onClick={() => run(() => mutate((d) => riderAdvance(d, order.id, riderId, actor)), t("পিকআপ সম্পন্ন", "Picked up"))}><PackageCheck /> {t("পিকআপ সম্পন্ন", "Picked up")}</Button>}
        {mineActive && order.status === "picked_up" && <Button size="lg" onClick={() => run(() => mutate((d) => riderAdvance(d, order.id, riderId, actor)), t("ডেলিভারির পথে", "Out for delivery"))}><Navigation /> {t("ডেলিভারির পথে", "Out for delivery")}</Button>}
        {mineActive && order.status === "out_for_delivery" && (
          <form className="flex w-full flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(() => mutate((d) => confirmDelivery(d, order.id, riderId, otp, actor)), t("ডেলিভারি সম্পন্ন!", "Delivered!")); }}>
            <label htmlFor={`otp-${order.id}`} className="sr-only">OTP</label>
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
              <Input id={`otp-${order.id}`} inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder={t("প্রাপকের ৪ সংখ্যার ওটিপি", "Recipient's 4-digit OTP")} className="pl-9 tracking-widest" />
            </div>
            <Button type="submit" size="lg" variant="gold" disabled={otp.length !== 4}><CheckCircle2 /> {t("ডেলিভারি নিশ্চিত", "Confirm delivery")}</Button>
          </form>
        )}
        {mineActive && ["picked_up", "out_for_delivery"].includes(order.status) && (
          <Button variant="ghost" className="text-[#B3261E]" onClick={() => setFailOpen(true)}><TriangleAlert /> {t("ডেলিভারি ব্যর্থ", "Delivery failed")}</Button>
        )}
      </div>
      {mineActive && order.status === "out_for_delivery" && <p className="mt-2 text-xs text-ink/55">{t("ডেমো সহায়তা: ওটিপি গ্রাহকের অর্ডার পেজে দেখা যায়", "Demo hint: the OTP is shown on the customer's order page")}</p>}
      {order.status === "failed_delivery" && order.failureReason && <p className="mt-3 rounded-lg bg-cream p-2 text-sm">{t("ব্যর্থতার কারণ", "Failure reason")}: {order.failureReason}</p>}
      <Modal open={failOpen} onClose={() => setFailOpen(false)} title={t("ডেলিভারি ব্যর্থ হওয়ার কারণ", "Reason for failed delivery")}>
        <Select value={reason} onChange={(e) => setReason(e.target.value)} aria-label={t("কারণ", "Reason")}>
          {["প্রাপককে পাওয়া যায়নি", "ভুল ঠিকানা", "প্রাপক গ্রহণে অস্বীকার", "পণ্য ক্ষতিগ্রস্ত"].map((r) => <option key={r}>{r}</option>)}
        </Select>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setFailOpen(false)}>{t("বাতিল", "Cancel")}</Button>
          <Button variant="danger" onClick={() => { run(() => mutate((d) => failDelivery(d, order.id, riderId, reason, actor)), t("রিপোর্ট করা হয়েছে", "Reported")); setFailOpen(false); }}>{t("নিশ্চিত করুন", "Confirm")}</Button>
        </div>
      </Modal>
    </Card>
  );
}

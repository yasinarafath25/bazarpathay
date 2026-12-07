"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { AlertTriangle, CalendarDays, CreditCard, Lock, Plus, ShieldCheck, Smartphone, Truck, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { isExpatRole, useStore } from "@/lib/store";
import { PAYMENT_LABEL, useT } from "@/lib/i18n";
import { computeTotals } from "@/lib/pricing";
import { weeklyDates, WEEKLY_SLOT } from "@/lib/weekly-market";
import { placeOrder, uid } from "@/lib/db/ops";
import type { PaymentMethod } from "@/lib/types";
import { Badge, Button, buttonVariants, Card, DemoTag, EmptyState, Field, Input, Modal, Select, Textarea, cn } from "@/components/ui";
import { TotalsBlock } from "@/components/shop/order-summary";
import { FamilyOfferPanel } from "@/components/shop/family-offer";
import { RecipientFormView } from "@/components/shop/recipient-form";

const SLOTS: [string, string][] = [
  ["সকাল ৮টা – ১১টা", "8–11 AM"],
  ["দুপুর ১২টা – ৩টা", "12–3 PM"],
  ["বিকাল ৪টা – ৭টা", "4–7 PM"],
];

function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function CheckoutPage() {
  const { t, money, pick, lang, n } = useT();
  const router = useRouter();
  const db = useStore((s) => s.db);
  const session = useStore((s) => s.session);
  const mutate = useStore((s) => s.mutate);
  const clearCart = useStore((s) => s.clearCart);
  const setSession = useStore((s) => s.setSession);
  const isExpat = isExpatRole(session.role);
  const recipients = db.recipients.filter((r) => r.ownerId === session.userId);
  const [recipientId, setRecipientId] = useState<string>(() => (recipients.find((r) => r.isDefault) ?? recipients[0])?.id ?? "");
  const today = useMemo(() => new Date(), []);
  const [date, setDate] = useState(isoDate(today));
  const [weeklyChoice, setWeeklyChoice] = useState("");
  const [slot, setSlot] = useState(SLOTS[0][0]);
  const [message, setMessage] = useState("");
  const methods: PaymentMethod[] = isExpat ? ["card_intl"] : db.settings.codEnabled ? ["cod", "bkash", "nagad"] : ["bkash", "nagad"];
  const [method, setMethod] = useState<PaymentMethod>(methods[0]);
  const [outcome, setOutcome] = useState<"success" | "pending" | "failed">("success");
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idem = useRef(uid("idem"));

  const recipient = recipients.find((r) => r.id === recipientId);
  const totals = computeTotals(db, session.cart, { zoneId: recipient?.zoneId ?? session.zoneId, couponCode: session.couponCode, isExpat, customerId: session.userId });
  const advanceFee = method === "cod" && db.profiles.find((p) => p.id === session.userId)?.advanceDeliveryFee ? totals.deliveryFeeMinor : 0;
  const weeklyMode = session.weeklyMode?.customerId === session.userId ? session.weeklyMode : undefined;
  const availableWeekly = weeklyMode && recipient ? weeklyDates(db, recipient.zoneId) : [];
  const weeklyDate = availableWeekly.includes(weeklyChoice) ? weeklyChoice : undefined;
  const maxDate = isoDate(new Date(today.getTime() + 14 * 86400000));

  if (!totals.lines.length)
    return <EmptyState title={t("কার্ট খালি", "Cart is empty")} action={<Link href="/products" className={buttonVariants()}>{t("পণ্য দেখুন", "Browse products")}</Link>} />;

  const submit = async () => {
    setError(null);
    if (typeof navigator !== "undefined" && !navigator.onLine)
      return setError(t("আপনি অফলাইনে আছেন। ইন্টারনেট ছাড়া অর্ডার করা যাবে না।", "You're offline. Orders can't be placed without a connection."));
    if (!recipient) return setError(t("প্রাপক নির্বাচন করুন", "Select a recipient"));
    if (!weeklyDate && (date < isoDate(today) || date > maxDate)) return setError(t("সঠিক ডেলিভারি তারিখ দিন", "Pick a valid delivery date"));
    setPaying(true);
    await new Promise((r) => setTimeout(r, 900)); // simulated gateway round-trip
    const res = mutate((d) =>
      placeOrder(d, {
        customerId: session.userId,
        items: session.cart,
        isExpat,
        buyerCountry: isExpat ? session.expatCountry : "BD",
        recipient,
        scheduledDate: weeklyDate ?? date,
        slot: weeklyDate ? WEEKLY_SLOT : slot,
        weeklyKind: weeklyDate ? weeklyMode?.kind : undefined,
        message: message.trim() || undefined,
        couponCode: totals.coupon?.code,
        paymentMethod: method,
        simulatedOutcome: outcome,
        shownAdvanceFeeMinor: advanceFee,
        idempotencyKey: idem.current,
        actor: { role: session.role, name: session.userId },
      }),
    );
    setPaying(false);
    if (!res.ok) {
      const msg: Record<string, [string, string]> = {
        customer_blocked: ["অ্যাকাউন্টটি এখন অর্ডার দিতে পারবে না।", "This account cannot place orders."],
        zone_unavailable: ["এই জোনে এখন ডেলিভারি বন্ধ।", "Delivery is unavailable in this zone."],
        seller_unavailable: ["একটি দোকান এখন অর্ডার নিচ্ছে না। কার্ট দেখে আবার চেষ্টা করুন।", "A seller is not accepting orders. Review the cart and try again."],
        delivery_fee_changed: ["ডেলিভারি চার্জের নিয়ম বা অঙ্ক বদলেছে। নতুন হিসাব দেখে আবার নিশ্চিত করুন।", "The delivery fee rule or amount changed. Review the new total and confirm again."],
        delivery_fee_unconfirmed: ["অগ্রিম চার্জ নিশ্চিত হয়নি। আবার চেষ্টা করুন।", "The advance delivery fee was not confirmed. Try again."],
        payment_failed: ["পেমেন্ট ব্যর্থ হয়েছে (সিমুলেটেড)। আবার চেষ্টা করুন বা অন্য পদ্ধতি বেছে নিন।", "Payment failed (simulated). Try again or choose another method."],
        out_of_stock: ["কিছু পণ্যের স্টক শেষ। কার্ট দেখুন।", "Some items are out of stock. Check your cart."],
        coupon_invalid: ["কুপনটি আর বৈধ নয়।", "Coupon is no longer valid."],
        empty_cart: ["কার্ট খালি", "Cart is empty"],
        weekly_slot_invalid: ["সাপ্তাহিক স্লটটি আর পাওয়া যাচ্ছে না। অন্য দিন বেছে নিন।", "This weekly slot is no longer available. Choose another day."],
        cod_disabled: ["ক্যাশ অন ডেলিভারি বন্ধ আছে", "Cash on delivery is disabled"],
      };
      const m = msg[res.code][lang === "bn" ? 0 : 1];
      setError(m);
      toast.error(m);
      if (res.code === "payment_failed") idem.current = uid("idem");
      if (res.code === "coupon_invalid") setSession({ couponCode: undefined });
      return;
    }
    clearCart();
    router.push(`/order-success?id=${res.order.id}`);
  };

  const methodIcon = { cod: Wallet, bkash: Smartphone, nagad: Smartphone, card_intl: CreditCard } as const;

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">{t("চেকআউট", "Checkout")}</h1>
      {isExpat && (
        <p className="mb-5 text-sm text-ink/65">
          {t("প্রবাস থেকে অর্ডার", "Ordering from abroad")}: {pick(db.countries.find((c) => c.code === session.expatCountry))} ·{" "}
          <Link href="/expat" className="font-medium text-primary underline">{t("দেশ পরিবর্তন", "Change country")}</Link>
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {/* Recipient */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold"><Users className="h-5 w-5 text-secondary" /> {isExpat ? t("১. পরিবারের কোন সদস্যের কাছে যাবে?", "1. Which family member receives it?") : t("১. ডেলিভারি ঠিকানা", "1. Delivery address")}</h2>
              <Button variant="soft" size="sm" onClick={() => setAdding(true)}><Plus /> {t("নতুন", "New")}</Button>
            </div>
            {recipients.length === 0 && <p className="text-sm text-ink/65">{t("কোনো ঠিকানা নেই — নতুন যোগ করুন।", "No addresses yet — add one.")}</p>}
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("প্রাপক", "Recipient")}>
              {recipients.map((r) => (
                <label key={r.id} className={cn("flex cursor-pointer gap-3 rounded-xl border p-3", r.id === recipientId ? "border-primary bg-primary/5" : "border-border")}>
                  <input type="radio" name="recipient" className="mt-1 accent-[#174D36]" checked={r.id === recipientId} onChange={() => {setRecipientId(r.id); setWeeklyChoice("");}} />
                  <span className="text-sm">
                    <span className="font-semibold">{r.name}</span> <Badge tone="gray">{r.relation}</Badge>
                    <span className="mt-0.5 block text-ink/70">{r.addressLine}</span>
                    <span className="block text-ink/55">{n(r.phone)} · {pick(db.zones.find((z) => z.id === r.zoneId))}</span>
                  </span>
                </label>
              ))}
            </div>
          </Card>

          {/* Schedule */}
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><CalendarDays className="h-5 w-5 text-secondary" /> {t("২. ডেলিভারির সময়", "2. Delivery schedule")}</h2>
            {weeklyMode && <div className="mb-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
              <label className="font-semibold" htmlFor="weekly-date">{t("এলাকার সাপ্তাহিক ডেলিভারি", "Weekly delivery for this area")}</label>
              {availableWeekly.length ? <>
                <Select id="weekly-date" value={weeklyDate ?? ""} onChange={e=>setWeeklyChoice(e.target.value)} className="mt-1">
                  <option value="">{t("সাধারণ ডেলিভারি", "Regular delivery")}</option>
                  {availableWeekly.map(d=><option key={d} value={d}>{n(d)} · {t(WEEKLY_SLOT,"8–11 AM")}</option>)}
                </Select>
                <p className="mt-1 text-ink/70">{t("স্লটটি শুধু এই অর্ডারের জন্য। প্রতি সপ্তাহে অর্ডার আলাদা করে নিশ্চিত করতে হবে।", "This slot is for this order only. Confirm each new order yourself.")}</p>
              </> : <p className="mt-1 text-ink/70">{t("এই ঠিকানায় এখন সাপ্তাহিক স্লট নেই। সাধারণ ডেলিভারি নিতে পারবেন।", "No weekly slot at this address yet. Regular delivery is still available.")}</p>}
            </div>}
            {!weeklyDate && <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("তারিখ", "Date")} htmlFor="d-date">
                <Input id="d-date" type="date" min={isoDate(today)} max={maxDate} value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label={t("সময়", "Time slot")} htmlFor="d-slot">
                <Select id="d-slot" value={slot} onChange={(e) => setSlot(e.target.value)}>
                  {SLOTS.map(([bn, en]) => <option key={bn} value={bn}>{lang === "bn" ? bn : en}</option>)}
                </Select>
              </Field>
            </div>}
            <div className="mt-3">
              <Field label={isExpat ? t("পরিবারের জন্য বার্তা (ঐচ্ছিক)", "Message for your family (optional)") : t("ডেলিভারি নির্দেশনা (ঐচ্ছিক)", "Delivery note (optional)")} htmlFor="d-msg" hint={`${n(message.length)}/২০০`}>
                <Textarea id="d-msg" maxLength={200} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={isExpat ? t("যেমন: মা, ভালো থেকো। ঈদের বাজার পাঠালাম।", "e.g. Mum, take care. Sending the Eid shopping.") : ""} />
              </Field>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink/60"><Truck className="h-3.5 w-3.5" /> {pick(db.zones.find((z) => z.id === recipient?.zoneId))}: {lang === "bn" ? db.zones.find((z) => z.id === recipient?.zoneId)?.etaBn : db.zones.find((z) => z.id === recipient?.zoneId)?.etaEn}</p>
          </Card>

          {/* Payment */}
          <Card className="p-5">
            <h2 className="mb-1 flex items-center gap-2 font-semibold"><Lock className="h-5 w-5 text-secondary" /> {t("৩. পেমেন্ট", "3. Payment")} <DemoTag>{t("সিমুলেটেড", "Simulated")}</DemoTag></h2>
            <p className="mb-3 text-xs text-ink/60">
              {t(
                "এই ডেমো কোনো কার্ড নম্বর, পিন বা ওটিপি সংগ্রহ করে না। প্রোডাকশনে পেমেন্ট গেটওয়ের নিজস্ব নিরাপদ পেজে হবে এবং সার্ভারে যাচাই হবে।",
                "This demo collects no card numbers, PINs or OTPs. In production, payment happens on the gateway's secure page and is verified server-side.",
              )}
            </p>
            <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("পেমেন্ট পদ্ধতি", "Payment method")}>
              {methods.map((m) => {
                const Icon = methodIcon[m];
                return (
                  <label key={m} className={cn("flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-medium", method === m ? "border-primary bg-primary/5" : "border-border")}>
                    <input type="radio" name="pay" className="accent-[#174D36]" checked={method === m} onChange={() => setMethod(m)} />
                    <Icon className="h-5 w-5 text-secondary" /> {PAYMENT_LABEL[m][lang === "bn" ? 0 : 1]}
                  </label>
                );
              })}
            </div>
            {advanceFee > 0 && <p className="mt-3 rounded-lg bg-cream p-3 text-sm font-medium">{t("ডেলিভারি চার্জ এখন (ডেমো বিকাশ)", "Delivery fee now (demo bKash)")}: {money(advanceFee)} · {t("হাতে পেলে বাকি", "Remaining on delivery")}: {money(totals.totalMinor - advanceFee)}</p>}
            {(method !== "cod" || advanceFee > 0) && (
              <fieldset className="mt-4 rounded-xl border border-dashed border-gold bg-gold/8 p-3">
                <legend className="px-1 text-xs font-semibold text-[#6b4c10]">{t("ডেমো: গেটওয়ের ফলাফল বেছে নিন", "Demo: choose gateway result")}</legend>
                <div className="flex flex-wrap gap-2">
                  {(["success", "pending", "failed"] as const).map((o) => (
                    <label key={o} className={cn("flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm", outcome === o ? "border-primary bg-white" : "border-border bg-white/60")}>
                      <input type="radio" name="outcome" className="accent-[#174D36]" checked={outcome === o} onChange={() => setOutcome(o)} />
                      {o === "success" ? t("সফল", "Success") : o === "pending" ? t("অপেক্ষমাণ", "Pending") : t("ব্যর্থ", "Failed")}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-40 lg:self-start">
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">{t("অর্ডার সারাংশ", "Order summary")}</h2>
            <ul className="mb-4 max-h-56 space-y-1.5 overflow-y-auto text-sm">
              {totals.lines.map((l) => (
                <li key={`${l.variantId}:${!!l.packageOffer}`} className="flex justify-between gap-2">
                  <span className="text-ink/80">{pick(l.product)} × {n(l.qty)}</span>
                  <span>{money(l.lineTotalMinor)}</span>
                </li>
              ))}
            </ul>
            <TotalsBlock totals={totals} isExpat={isExpat} />
            {isExpat && <FamilyOfferPanel totals={totals} />}
            {totals.groups.length > 1 && (
              <p className="mt-3 text-xs text-ink/60">{t(`${n(totals.groups.length)}টি দোকান থেকে পণ্য — একসাথে ডেলিভারি হবে।`, `Items from ${totals.groups.length} sellers — delivered together.`)}</p>
            )}
            {error && (
              <p role="alert" className="mt-3 flex gap-2 rounded-xl bg-[#B3261E]/10 p-3 text-sm text-[#8C1D18]"><AlertTriangle className="h-4 w-4 shrink-0" /> {error}</p>
            )}
            <Button size="lg" className="mt-4 w-full" disabled={paying || !recipient} onClick={submit}>
              {paying ? t("প্রক্রিয়া হচ্ছে…", "Processing…") : advanceFee > 0 ? `${t("ডেমোতে অগ্রিম দিন", "Simulate advance payment")} ${money(advanceFee)}` : method === "cod" ? t("অর্ডার নিশ্চিত করুন", "Place order") : `${t("পেমেন্ট করুন", "Pay")} ${money(totals.totalMinor)}`}
            </Button>
            <p className="mt-2 flex items-center justify-center gap-1 text-xs text-ink/55"><ShieldCheck className="h-3.5 w-3.5" /> {t("ডেলিভারির সময় ওটিপি দিয়ে গ্রহণ নিশ্চিত করা হবে", "Receipt confirmed by OTP on delivery")}</p>
          </Card>
        </aside>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title={isExpat ? t("পরিবারের সদস্য যোগ করুন", "Add family member") : t("নতুন ঠিকানা", "New address")}>
        <RecipientFormView
          expat={isExpat}
          onDone={(r) => {
            setRecipientId(r.id);
            setAdding(false);
            toast.success(t("সংরক্ষণ হয়েছে", "Saved"));
          }}
        />
      </Modal>
    </div>
  );
}

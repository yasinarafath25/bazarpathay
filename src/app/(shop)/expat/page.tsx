"use client";

import Link from "next/link";
import { useState } from "react";
import { Globe2, KeyRound, Pencil, Plane, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { isExpatRole, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { deleteRecipient } from "@/lib/db/ops";
import { formatBDT } from "@/lib/money";
import type { Recipient } from "@/lib/types";
import { Badge, Button, buttonVariants, Card, DemoTag, Modal, SectionHeader, cn } from "@/components/ui";
import { ProductGrid } from "@/components/shop/product-bits";
import { PackageCard } from "@/components/shop/package-card";
import { RecipientFormView } from "@/components/shop/recipient-form";

import { FamilyOfferPanel, RebuyFamilyGroceries } from "@/components/shop/family-offer";

export default function ExpatPage() {
  const { t, pick, n, lang } = useT();
  const db = useStore((s) => s.db);
  const session = useStore((s) => s.session);
  const setSession = useStore((s) => s.setSession);
  const switchRole = useStore((s) => s.switchRole);
  const mutate = useStore((s) => s.mutate);
  const [editing, setEditing] = useState<Recipient | "new" | null>(null);
  const isExpat = isExpatRole(session.role);
  const country = db.countries.find((c) => c.code === session.expatCountry);
  const family = db.recipients.filter((r) => r.ownerId === session.userId);
  const essentials = db.products.filter((p) => p.status === "active" && ["c-rice", "c-oil", "c-egg", "c-fish", "c-meat", "c-agri"].includes(p.categoryId)).slice(0, 10);

  return (
    <div className="space-y-10">
      <section className="role-cover role-banner role-banner-shop">
        <div className="role-cover-content">
          <Badge className="bg-gold text-ink"><Plane className="h-3 w-3" /> {t("প্রবাসীদের জন্য বাজার", "Shop from abroad")}</Badge>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">প্রবাসীদের জন্য বাজার</h1>
          <p className="mt-2 max-w-2xl text-cream/85">
            {t(
              "যে দেশেই থাকুন, করিমগঞ্জে পরিবারের জন্য বাজার পাঠান। দাম টাকায়, সঙ্গে আপনার দেশের মুদ্রায় আনুমানিক হিসাব।",
              "Wherever you live, send groceries to your family in Karimganj. Prices in BDT with an estimate in your currency.",
            )}
          </p>
          {!isExpat && (
            <div className="mt-5 rounded-2xl bg-cream/10 p-4">
              <p className="text-sm">{t("আপনি এখন স্থানীয় গ্রাহক হিসেবে আছেন।", "You're browsing as a local customer.")}</p>
              <Button variant="gold" className="mt-3" onClick={() => { switchRole("EXPAT_CUSTOMER"); toast.success(t("প্রবাসী মোড চালু হয়েছে (ডেমো)", "Expat mode on (demo)")); }}>
                <Plane /> {t("প্রবাসী মোডে যান (ডেমো অ্যাকাউন্ট)", "Switch to expat mode (demo account)")}
              </Button>
            </div>
          )}
        </div>
        <div className="role-banner-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/role-headers/expat.webp" alt="" width={840} height={560} decoding="async" />
        </div>
      </section>

      <section className="space-y-3">
        <Link href="/regular-market" className={buttonVariants({variant:"outline"})}>{t("বাড়ির সাপ্তাহিক বাজার সাজান", "Set up weekly family groceries")}</Link>
        <FamilyOfferPanel />
        {isExpat && <RebuyFamilyGroceries />}
      </section>

      <section>
        <SectionHeader title={t("১. আপনি এখন কোন দেশে আছেন?", "1. Which country are you in?")} subtitle={t("মুদ্রা রূপান্তর শুধু আনুমানিক; পেমেন্ট হবে টাকায়।", "Conversion is an estimate only; you pay in BDT.")} action={<DemoTag>{t("ডেমো রেট", "Demo rates")}</DemoTag>} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" role="radiogroup" aria-label={t("দেশ", "Country")}>
          {db.countries.filter((c) => c.code !== "BD").map((c) => (
            <button
              key={c.code}
              role="radio"
              aria-checked={session.expatCountry === c.code}
              onClick={() => { setSession({ expatCountry: c.code }); toast(t("দেশ নির্বাচিত", "Country selected"), { description: pick(c) }); }}
              className={cn("flex min-h-16 flex-col items-start justify-center rounded-2xl border px-3 py-2 text-left cursor-pointer", session.expatCountry === c.code ? "border-primary bg-primary text-white" : "border-border bg-white hover:border-secondary")}
            >
              <span className="font-semibold">{pick(c)}</span>
              <span className={cn("text-xs", session.expatCountry === c.code ? "text-white/75" : "text-ink/55")}>{c.currency}</span>
            </button>
          ))}
        </div>
        {country && (
          <p className="mt-3 flex items-center gap-2 text-sm text-ink/70">
            <Globe2 className="h-4 w-4 text-secondary" /> {t("ডেমো রেট", "Demo rate")}: 1 {country.currency} ≈ {formatBDT(country.bdtPerUnitMinor, lang)} — {t("আসল রেট নয়, যাচাই করে নিন।", "not a real rate; verify before relying on it.")}
          </p>
        )}
      </section>

      <section>
        <SectionHeader
          title={t("২. পরিবারের সদস্য (প্রাপক)", "2. Family members (recipients)")}
          action={isExpat ? <Button size="sm" onClick={() => setEditing("new")}><Plus /> {t("যোগ করুন", "Add")}</Button> : undefined}
        />
        {!isExpat ? (
          <p className="text-sm text-ink/65">{t("প্রবাসী মোডে গেলে আপনার পরিবারের সদস্যদের তালিকা দেখা যাবে।", "Switch to expat mode to manage family recipients.")}</p>
        ) : family.length === 0 ? (
          <Card className="p-6 text-center text-sm text-ink/65">{t("এখনো কোনো সদস্য যোগ করা হয়নি।", "No family members yet.")}</Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {family.map((r) => (
              <Card key={r.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-secondary" /> {r.name} <Badge tone="gray">{r.relation}</Badge></div>
                    <p className="mt-1 text-sm text-ink/70">{r.addressLine}</p>
                    <p className="text-xs text-ink/55">{n(r.phone)} · {pick(db.zones.find((z) => z.id === r.zoneId))}</p>
                    {r.isDefault && <Badge className="mt-2">{t("ডিফল্ট", "Default")}</Badge>}
                  </div>
                  <div className="flex">
                    <Button variant="ghost" size="icon" aria-label={t("সম্পাদনা", "Edit")} onClick={() => setEditing(r)}><Pencil /></Button>
                    <Button variant="ghost" size="icon" aria-label={t("মুছুন", "Delete")} className="text-[#B3261E]" onClick={() => { mutate((d) => deleteRecipient(d, r.id, session.userId)); toast(t("মুছে ফেলা হয়েছে", "Deleted")); }}><Trash2 /></Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionHeader title={t("৩. প্যাকেজ বা পণ্য বেছে নিন", "3. Choose a package or products")} action={<Link href="/packages" className="text-sm font-semibold text-primary">{t("সব প্যাকেজ", "All packages")}</Link>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {db.packages.filter(p=>!p.hidden).slice(0, 3).map((p) => <PackageCard key={p.id} pkg={p} />)}
        </div>
        <h3 className="mb-3 mt-8 text-lg font-semibold">{t("প্রয়োজনীয় পণ্য", "Essentials")}</h3>
        <ProductGrid products={essentials} />
        <div className="mt-4 text-center">
          <Link href="/products" className={buttonVariants({ variant: "outline" })}>{t("সব পণ্য দেখুন", "Browse all products")}</Link>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        {[
          [ShieldCheck, t("নিরাপদ পেমেন্ট", "Secure payment"), t("প্রোডাকশনে অনুমোদিত গেটওয়ে; এই ডেমোতে পেমেন্ট সিমুলেটেড।", "Approved gateways in production; simulated in this demo.")],
          [KeyRound, t("ওটিপি দিয়ে ডেলিভারি", "OTP-confirmed delivery"), t("পরিবার কোড দিলে তবেই ডেলিভারি সম্পন্ন হয়।", "Delivery completes only when your family gives the code.")],
          [Plane, t("প্রতিটি ধাপ ট্র্যাক", "Track each step"), t("দোকান গ্রহণ থেকে দরজায় পৌঁছানো পর্যন্ত।", "From shop acceptance to the doorstep.")],
        ].map(([Icon, title, body], i) => {
          const I = Icon as typeof Plane;
          return (
            <Card key={i} className="p-5">
              <I className="h-6 w-6 text-secondary" />
              <h3 className="mt-2 font-semibold">{title as string}</h3>
              <p className="mt-1 text-sm text-ink/65">{body as string}</p>
            </Card>
          );
        })}
      </section>

      {isExpat && session.cart.length > 0 && (
        <div className="sticky bottom-20 z-30 md:bottom-4">
          <Link href="/checkout" className={buttonVariants({ size: "lg", variant: "gold", className: "w-full shadow-lg" })}>
            {t("৪. পরিবারের জন্য চেকআউট করুন", "4. Checkout for your family")}
          </Link>
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? t("পরিবারের সদস্য যোগ করুন", "Add family member") : t("তথ্য সম্পাদনা", "Edit details")}>
        <RecipientFormView expat initial={editing && editing !== "new" ? editing : undefined} onDone={() => { setEditing(null); toast.success(t("সংরক্ষণ হয়েছে", "Saved")); }} />
      </Modal>
    </div>
  );
}

"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { audit } from "@/lib/db/ops";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";

export default function MerchantSettings() {
  const mid = useStore((s) => s.session.activeMerchantId);
  return <ShopForm key={mid} mid={mid} />;
}

function ShopForm({ mid }: { mid: string }) {
    const { t, pick } = useT();
    const db = useStore((s) => s.db);
    const mutate = useStore((s) => s.mutate);
    const actor = useActor();
    const shop = db.merchants.find((m) => m.id === mid)!;
    const [f, setF] = useState({ nameBn: shop.nameBn, nameEn: shop.nameEn, hours: shop.hours, phone: shop.phone, descriptionBn: shop.descriptionBn, zoneIds: shop.zoneIds });
    return (
      <div>
        <PageTitle title={t("দোকানের তথ্য", "Shop profile")} />
        <Card className="max-w-2xl space-y-3 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("দোকানের নাম (বাংলা)", "Shop name (Bengali)")} htmlFor="s-bn"><Input id="s-bn" value={f.nameBn} onChange={(e) => setF({ ...f, nameBn: e.target.value })} /></Field>
            <Field label={t("দোকানের নাম (ইংরেজি)", "Shop name (English)")} htmlFor="s-en"><Input id="s-en" value={f.nameEn} onChange={(e) => setF({ ...f, nameEn: e.target.value })} /></Field>
            <Field label={t("খোলার সময়", "Opening hours")} htmlFor="s-h"><Input id="s-h" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></Field>
            <Field label={t("ফোন", "Phone")} htmlFor="s-p"><Input id="s-p" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          </div>
          <Field label={t("বিবরণ", "Description")} htmlFor="s-d"><Textarea id="s-d" value={f.descriptionBn} onChange={(e) => setF({ ...f, descriptionBn: e.target.value })} /></Field>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">{t("ডেলিভারি এলাকা", "Delivery coverage")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {db.zones.map((z) => (
                <label key={z.id} className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm">
                  <input type="checkbox" className="h-4 w-4 accent-[#174D36]" checked={f.zoneIds.includes(z.id)} onChange={(e) => setF({ ...f, zoneIds: e.target.checked ? [...f.zoneIds, z.id] : f.zoneIds.filter((x) => x !== z.id) })} />
                  {pick(z)}
                </label>
              ))}
            </div>
          </fieldset>
          <Button onClick={() => {
            if (f.nameBn.trim().length < 2 || !f.zoneIds.length) return toast.error(t("নাম ও অন্তত একটি এলাকা দিন", "Enter a name and at least one area"));
            mutate((d) => { const m = d.merchants.find((x) => x.id === mid)!; Object.assign(m, f); audit(d, actor, "merchant.profile_updated", "merchant", m.slug); });
            toast.success(t("সংরক্ষণ হয়েছে", "Saved"));
          }}>{t("সংরক্ষণ করুন", "Save")}</Button>
        </Card>
      </div>
    );
  }

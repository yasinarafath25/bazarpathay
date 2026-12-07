"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { ERR_BN, recipientSchema, type RecipientForm } from "@/lib/validation";
import type { Recipient } from "@/lib/types";
import { Button, Field, Input, Select } from "@/components/ui";
import { upsertRecipient, uid } from "@/lib/db/ops";

export function RecipientFormView({ initial, onDone, expat }: { initial?: Recipient; onDone: (r: Recipient) => void; expat?: boolean }) {
  const { t, pick, lang } = useT();
  const zones = useStore((s) => s.db.zones).filter((z) => z.active);
  const userId = useStore((s) => s.session.userId);
  const mutate = useStore((s) => s.mutate);
  const { register, handleSubmit, formState } = useForm<RecipientForm>({
    resolver: zodResolver(recipientSchema),
    defaultValues: initial ?? { name: "", relation: expat ? "মা" : "নিজে", phone: "", addressLine: "", zoneId: zones[0]?.id, landmark: "" },
  });
  const err = (k: keyof RecipientForm) => {
    const m = formState.errors[k]?.message;
    return m ? (ERR_BN[m]?.[lang === "bn" ? 0 : 1] ?? m) : undefined;
  };
  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) => {
        const r: Recipient = { ...(initial ?? { id: uid("rcp"), ownerId: userId }), ...v };
        mutate((db) => upsertRecipient(db, r));
        onDone(r);
      })}
      className="space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={expat ? t("পরিবারের সদস্যের নাম", "Family member's name") : t("প্রাপকের নাম", "Recipient name")} htmlFor="r-name" error={err("name")}>
          <Input id="r-name" autoComplete="name" {...register("name")} aria-invalid={!!formState.errors.name} />
        </Field>
        <Field label={t("সম্পর্ক", "Relation")} htmlFor="r-rel" error={err("relation")}>
          <Input id="r-rel" list="relations" {...register("relation")} />
          <datalist id="relations">
            {["নিজে", "মা", "বাবা", "স্ত্রী", "স্বামী", "ভাই", "বোন", "ছেলে", "মেয়ে"].map((x) => <option key={x} value={x} />)}
          </datalist>
        </Field>
      </div>
      <Field label={t("মোবাইল নম্বর (বাংলাদেশ)", "Mobile number (Bangladesh)")} htmlFor="r-phone" error={err("phone")} hint={t("ডেলিভারি ওটিপি এই নম্বরে যাবে (প্রোডাকশনে)", "Delivery OTP goes to this number (in production)")}>
        <Input id="r-phone" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" {...register("phone")} aria-invalid={!!formState.errors.phone} />
      </Field>
      <Field label={t("এলাকা", "Area")} htmlFor="r-zone" error={err("zoneId")}>
        <Select id="r-zone" {...register("zoneId")}>
          {zones.map((z) => <option key={z.id} value={z.id}>{pick(z)}</option>)}
        </Select>
      </Field>
      <Field label={t("পূর্ণ ঠিকানা", "Full address")} htmlFor="r-addr" error={err("addressLine")}>
        <Input id="r-addr" autoComplete="street-address" placeholder={t("বাড়ি/রাস্তা, গ্রাম, ইউনিয়ন", "House/road, village, union")} {...register("addressLine")} aria-invalid={!!formState.errors.addressLine} />
      </Field>
      <Field label={t("পরিচিত স্থান (ঐচ্ছিক)", "Landmark (optional)")} htmlFor="r-land">
        <Input id="r-land" {...register("landmark")} />
      </Field>
      <Button type="submit" className="w-full" size="lg">{t("সংরক্ষণ করুন", "Save")}</Button>
    </form>
  );
}

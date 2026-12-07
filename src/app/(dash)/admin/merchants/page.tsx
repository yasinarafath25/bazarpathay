"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { DomainError, saveManagedSeller, setManagedSellerStatus } from "@/lib/db/ops";
import { Badge, Button, Card, Input, Select, Tabs } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";
import { ShopLogo } from "@/components/shop/product-bits";

type S = "pending" | "approved" | "suspended";

const empty = {id:undefined as string|undefined,accountId:"",nameBn:"",nameEn:"",place:"",detail:"",phone:"",zoneIds:[] as string[]};

export default function AdminMerchants() {
  const { t, pick, n, lang } = useT();
  const db = useStore((s) => s.db);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const [tab, setTab] = useState<"merchants" | "farmers">("merchants");
  const [draft,setDraft] = useState(empty);
  const label = (s: S) => (s === "approved" ? t("অনুমোদিত", "Approved") : s === "pending" ? t("অপেক্ষমাণ", "Pending") : t("স্থগিত", "Suspended"));
  const setStatus = (kind: "merchants" | "farmers", id: string, status: "approved" | "suspended") => {
    try { mutate(d => setManagedSellerStatus(d,kind,id,status,actor)); } catch { toast.error(t("পরিবর্তন করা যায়নি","Unable to change status")); return; }
    toast.success(t("আপডেট হয়েছে", "Updated"));
  };
  const actions = (kind: "merchants" | "farmers", id: string, status: S) => actor.role === "SUPER_ADMIN" && (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={()=>{const s=db[kind].find(x=>x.id===id);if(!s)return;setDraft({...empty,id:s.id,nameBn:s.nameBn,nameEn:s.nameEn,...("marketId" in s ? {place:s.marketId,detail:s.typeBn,phone:s.phone,zoneIds:s.zoneIds} : {place:s.villageBn,detail:s.cropsBn})});}}>{t("সম্পাদনা","Edit")}</Button>
      {status !== "approved" && <Button size="sm" onClick={() => setStatus(kind, id, "approved")}>{t("অনুমোদন", "Approve")}</Button>}
      {status === "approved" && <Button size="sm" variant="outline" onClick={() => setStatus(kind, id, "suspended")}>{t("স্থগিত", "Suspend")}</Button>}
    </div>
  );
  return (
    <div>
      <PageTitle title={t("বিক্রেতা ও কৃষক", "Merchants & farmers")} />
      <Tabs value={tab} onChange={(value)=>{setTab(value);setDraft(empty);}} className="mb-4" items={[
        { value: "merchants", label: t("বিক্রেতা", "Merchants"), count: db.merchants.length },
        { value: "farmers", label: t("কৃষক", "Farmers"), count: db.farmers.length },
      ]} />
      {actor.role === "SUPER_ADMIN" && <Card className="mb-4 p-4">
        <form className="space-y-3" onSubmit={e=>{e.preventDefault();try{mutate(d=>saveManagedSeller(d,tab,draft,actor));setDraft(empty);toast.success(t("তথ্য রাখা হয়েছে", "Seller saved"));}catch(error){toast.error(error instanceof DomainError && error.code==="farmer_exists" ? t("এই ইউজারের কৃষক প্রোফাইল আগে থেকেই আছে","This user already has a farmer profile") : t("ইউজার ও ফর্মের তথ্য মিলিয়ে দেখুন","Check account and form details"));}}}>
          <h2 className="font-semibold">{draft.id ? t("তথ্য সম্পাদনা", "Edit seller") : tab==="merchants" ? t("নতুন দোকান যোগ করুন", "Add a shop") : t("নতুন কৃষক যোগ করুন", "Add a farmer")}</h2>
          {!draft.id && <label className="block text-sm">{t("বিদ্যমান ইউজার", "Existing user")}<Select required value={draft.accountId} onChange={e=>setDraft({...draft,accountId:e.target.value})}><option value="">{t("ইউজার বাছুন", "Select a user")}</option>{db.profiles.filter(p=>p.status==="active" && !p.roles.includes("SUPER_ADMIN") && !p.roles.includes("ADMIN")).map(p=><option key={p.id} value={p.id}>{p.name} · {n(p.phone)}</option>)}</Select></label>}
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-sm">{t("বাংলা নাম", "Bengali name")}<Input required maxLength={80} minLength={2} value={draft.nameBn} onChange={e=>setDraft({...draft,nameBn:e.target.value})}/></label>
            <label className="text-sm">{t("ইংরেজি নাম (ঐচ্ছিক)", "English name (optional)")}<Input maxLength={80} value={draft.nameEn} onChange={e=>setDraft({...draft,nameEn:e.target.value})}/></label>
            {tab==="merchants" ? <><label className="text-sm">{t("বাজার", "Market")}<Select required value={draft.place} onChange={e=>setDraft({...draft,place:e.target.value})}><option value="">{t("বাজার বাছুন","Select a market")}</option>{db.markets.map(m=><option key={m.id} value={m.id}>{pick(m)}</option>)}</Select></label><label className="text-sm">{t("ফোন", "Phone")}<Input type="tel" required value={draft.phone} onChange={e=>setDraft({...draft,phone:e.target.value})}/></label></> : <label className="text-sm">{t("গ্রাম", "Village")}<Input required maxLength={80} value={draft.place} onChange={e=>setDraft({...draft,place:e.target.value})}/></label>}
            <label className="text-sm">{tab==="merchants" ? t("দোকানের ধরন","Shop type") : t("উৎপাদিত ফসল","Crops")}<Input required maxLength={160} value={draft.detail} onChange={e=>setDraft({...draft,detail:e.target.value})}/></label>
          </div>
          {tab==="merchants" && <fieldset><legend className="text-sm font-medium">{t("ডেলিভারি জোন","Delivery zones")}</legend><div className="flex flex-wrap gap-3">{db.zones.map(z=><label key={z.id} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={draft.zoneIds.includes(z.id)} onChange={e=>setDraft({...draft,zoneIds:e.target.checked?[...draft.zoneIds,z.id]:draft.zoneIds.filter(x=>x!==z.id)})}/>{pick(z)}</label>)}</div></fieldset>}
          <div className="flex gap-2"><Button type="submit" disabled={tab==="merchants"&&!draft.zoneIds.length}>{draft.id ? t("পরিবর্তন রাখুন","Save changes") : t("যোগ করুন","Add")}</Button>{draft.id && <Button type="button" variant="outline" onClick={()=>setDraft(empty)}>{t("বাতিল","Cancel")}</Button>}</div>
        </form>
      </Card>}
      <div className="grid gap-3 md:grid-cols-2">
        {tab === "merchants" && db.merchants.map((m) => (
          <Card key={m.id} className="flex items-center gap-3 p-4">
            <ShopLogo name={m.nameBn} color={m.logoColor} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{pick(m)} <Badge tone={m.status === "approved" ? "green" : m.status === "pending" ? "gold" : "red"}>{label(m.status)}</Badge></div>
              <div className="text-xs text-ink/60">{lang === "bn" ? m.typeBn : m.typeEn} · {n(db.products.filter((p) => p.sellerId === m.id).length)} {t("পণ্য", "products")} · {n(m.phone)}</div>
            </div>
            {actions("merchants", m.id, m.status)}
          </Card>
        ))}
        {tab === "farmers" && db.farmers.map((f) => (
          <Card key={f.id} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{pick(f)} <Badge tone={f.status === "approved" ? "green" : f.status === "pending" ? "gold" : "red"}>{label(f.status)}</Badge></div>
              <div className="text-xs text-ink/60">{lang === "bn" ? f.villageBn : f.villageEn} · {f.cropsBn}</div>
            </div>
            {actions("farmers", f.id, f.status)}
          </Card>
        ))}
      </div>
      <p className="mt-4 text-xs text-ink/55">{t("ফার্মেসি আবেদন অনুমোদন করলেও প্রেসক্রিপশন ওষুধ বিক্রি চালু হবে না — এটি ভবিষ্যতের নিয়ন্ত্রিত ক্যাটাগরি।", "Approving the pharmacy applicant does not enable prescription sales — that is a future regulated category.")}</p>
    </div>
  );
}

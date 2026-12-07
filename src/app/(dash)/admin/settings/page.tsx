"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { audit, saveAdminCoupon, setAdminCouponActive, saveAdminBanner, setAdminBannerActive } from "@/lib/db/ops";
import type { PlatformSettings } from "@/lib/types";
import { Badge, Button, Card, DemoTag, Field, Input, Select, SectionHeader, Tabs } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";

import { AdminFamilyPromo } from "@/components/dashboard/admin-family-promo";
import { AdminPackages } from "@/components/dashboard/admin-packages";

type Tab = "fees" | "coupons" | "banners" | "rates" | "packages";

export default function AdminSettings() {
  const { t } = useT();
  const [tab, setTab] = useState<Tab>("fees");
  return (
    <div>
      <PageTitle title={t("প্ল্যাটফর্ম সেটিংস", "Platform settings")} subtitle={t("পরিবর্তন শুধু নতুন অর্ডারে প্রযোজ্য; সব পরিবর্তন অডিট লগে যায়", "Changes apply to new orders only; all changes are audited")} />
      <Tabs value={tab} onChange={setTab} className="mb-5" items={[
        { value: "fees", label: t("কমিশন ও ফি", "Commission & fees") },
        { value: "coupons", label: t("কুপন", "Coupons") },
        { value: "banners", label: t("ব্যানার", "Banners") },
        { value: "packages", label: t("প্যাকেজ", "Packages") },
        { value: "rates", label: t("মুদ্রা রেট", "Exchange rates") },
      ]} />
      {tab === "fees" && <Fees />}
      {tab === "coupons" && <Coupons />}
      {tab === "banners" && <Banners />}
      {tab === "packages" && <AdminPackages />}
      {tab === "rates" && <Rates />}
    </div>
  );
}

function Fees() {
  const { t } = useT();
  const settings = useStore((s) => s.db.settings);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const [f, setF] = useState({
    commission: String(settings.commissionRateBp / 100),
    expat: String(settings.expatServiceFeeBp / 100),
    rider: String(settings.riderFeeMinor / 100),
    free: String(settings.freeDeliveryThresholdMinor / 100),
    sub: String(settings.merchantSubscriptionMinor / 100),
    featured: String(settings.featuredListingMinor / 100),
    sponsored: String(settings.sponsoredListingMinor / 100),
    cod: settings.codEnabled,
    phone: settings.supportPhone,
  });
  const pct = (s: string) => Math.round(Number(s) * 100); // percent → basis points (integer)
  const tk = (s: string) => Math.round(Number(s) * 100); // taka → poisha (integer)
  const save = () => {
    const next: PlatformSettings = {
      commissionRateBp: pct(f.commission), expatServiceFeeBp: pct(f.expat), riderFeeMinor: tk(f.rider), freeDeliveryThresholdMinor: tk(f.free),
      merchantSubscriptionMinor: tk(f.sub), featuredListingMinor: tk(f.featured), sponsoredListingMinor: tk(f.sponsored), codEnabled: f.cod, supportPhone: f.phone,
    };
    const bad = Object.entries(next).some(([, v]) => typeof v === "number" && (!Number.isFinite(v) || v < 0)) || next.commissionRateBp > 5000 || next.expatServiceFeeBp > 5000;
    if (bad) return toast.error(t("সঠিক মান দিন (শতাংশ ০–৫০)", "Enter valid values (percent 0–50)"));
    mutate((d) => { d.settings = next; audit(d, actor, "settings.updated", "platform_settings", "fees"); });
    toast.success(t("সেটিংস সংরক্ষণ হয়েছে", "Settings saved"));
  };
  const num = (k: keyof typeof f, label: string, suffix: string) => (
    <Field label={`${label} (${suffix})`} htmlFor={`f-${k}`}>
      <Input id={`f-${k}`} inputMode="decimal" value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/[^\d.]/g, "") })} />
    </Field>
  );
  return (
    <Card className="max-w-3xl space-y-5 p-5">
      <div>
        <SectionHeader title={t("রাজস্ব মডেল", "Revenue model")} action={<DemoTag>{t("ডেমো মান", "Demo values")}</DemoTag>} />
        <div className="grid gap-3 sm:grid-cols-2">
          {num("commission", t("বিক্রেতা কমিশন", "Seller commission"), "%")}
          {num("expat", t("প্রবাসী সার্ভিস ফি", "Expat service fee"), "%")}
          {num("rider", t("ডেলিভারি কর্মীর পারিশ্রমিক/ডেলিভারি", "Rider pay per delivery"), "৳")}
          {num("free", t("ফ্রি ডেলিভারির ন্যূনতম অর্ডার", "Free delivery threshold"), "৳")}
          {num("sub", t("বিক্রেতা সাবস্ক্রিপশন/মাস", "Merchant subscription / month"), "৳")}
          {num("featured", t("ফিচার্ড পণ্য/সপ্তাহ", "Featured product / week"), "৳")}
          {num("sponsored", t("স্পনসরড বিক্রেতা/মাস", "Sponsored merchant / month"), "৳")}
          <Field label={t("সাপোর্ট ফোন", "Support phone")} htmlFor="f-phone"><Input id="f-phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        </div>
      </div>
      <label className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-[#174D36]" checked={f.cod} onChange={(e) => setF({ ...f, cod: e.target.checked })} /> {t("ক্যাশ অন ডেলিভারি চালু", "Cash on delivery enabled")}
      </label>
      <p className="text-xs text-ink/55">{t("ডেলিভারি চার্জ জোন অনুযায়ী — ‘ডেলিভারি ও জোন’ পেজে বদলান।", "Delivery fees are per zone — change them on the Delivery & zones page.")}</p>
      <Button onClick={save}>{t("সংরক্ষণ করুন", "Save")}</Button>
    </Card>
  );
}

function Coupons() {
  const { t, money, n, date } = useT();
  const coupons=useStore(s=>s.db.coupons), mutate=useStore(s=>s.mutate),actor=useActor();
  const empty={original:"",code:"",kind:"percent" as "percent"|"flat",value:"",min:"",expires:"2027-06-30"};
  const [f,setF]=useState(empty);
  const owner=actor.role==="SUPER_ADMIN";
  return <div className="space-y-3">
    {coupons.map(c=><Card key={c.code} className="flex flex-wrap items-center gap-2 p-4 text-sm">
      <strong>{c.code}</strong><span>{c.kind==="percent"?n(c.value)+"%":money(c.value)}</span><span>{t("ন্যূনতম","Min")} {money(c.minOrderMinor)} · {n(c.used)}/{n(c.usageLimit)} · {date(c.expiresAt)}</span>
      <Badge tone={c.active?"green":"gray"}>{c.active?t("চালু","Active"):t("বন্ধ","Off")}</Badge>
      {owner && <><Button size="sm" variant="outline" onClick={()=>setF({original:c.code,code:c.code,kind:c.kind,value:String(c.kind==="flat"?c.value/100:c.value),min:String(c.minOrderMinor/100),expires:c.expiresAt.slice(0,10)})}>{t("সম্পাদনা","Edit")}</Button><Button size="sm" variant="outline" onClick={()=>mutate(d=>setAdminCouponActive(d,c.code,!c.active,actor))}>{c.active?t("বন্ধ করুন","Disable"):t("চালু করুন","Enable")}</Button></>}
    </Card>)}
    {owner&&<Card className="p-4"><form className="space-y-3" onSubmit={e=>{e.preventDefault();try{mutate(d=>saveAdminCoupon(d,{code:f.code,kind:f.kind,value:f.kind==="flat"?Math.round(Number(f.value)*100):Number(f.value),minOrderMinor:Math.round(Number(f.min||0)*100),expiresAt:f.expires+"T23:59:59Z"},actor,f.original));setF(empty);toast.success(t("কুপন রাখা হয়েছে","Coupon saved"));}catch{toast.error(t("কোড, ছাড় ও তারিখ মিলিয়ে দেখুন","Check the code, discount and date"));}}}>
      <h3 className="font-semibold">{f.original?t("কুপন সম্পাদনা","Edit coupon"):t("কুপন যোগ করুন","Add coupon")}</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-sm">{t("কোড","Code")}<Input required readOnly={Boolean(f.original)} value={f.code} onChange={e=>setF({...f,code:e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,16)})}/></label>
        <label className="text-sm">{t("ধরন","Type")}<Select value={f.kind} onChange={e=>setF({...f,kind:e.target.value==="flat"?"flat":"percent"})}><option value="percent">%</option><option value="flat">৳</option></Select></label>
        <label className="text-sm">{t("ছাড়","Discount")}<Input required type="number" min="0.01" step="0.01" value={f.value} onChange={e=>setF({...f,value:e.target.value})}/></label>
        <label className="text-sm">{t("ন্যূনতম অর্ডার (টাকা)","Minimum order (BDT)")}<Input type="number" min="0" step="0.01" value={f.min} onChange={e=>setF({...f,min:e.target.value})}/></label>
        <label className="text-sm">{t("মেয়াদ","Expires")}<Input required type="date" value={f.expires} onChange={e=>setF({...f,expires:e.target.value})}/></label>
      </div><Button type="submit">{t("রাখুন","Save")}</Button> {f.original&&<Button type="button" variant="outline" onClick={()=>setF(empty)}>{t("বাতিল","Cancel")}</Button>}
    </form></Card>}
    <AdminFamilyPromo />
  </div>;
}

function Banners() {
 const {t,pick}=useT();
 const banners=useStore(s=>s.db.banners),mutate=useStore(s=>s.mutate),actor=useActor();
 const empty={id:undefined as string|undefined,titleBn:"",titleEn:"",subtitleBn:"",href:"/products"};
 const [f,setF]=useState(empty);
 const owner=actor.role==="SUPER_ADMIN";
 return <div className="space-y-3">
  {banners.map(b=><Card key={b.id} className="flex flex-wrap items-center gap-2 p-4 text-sm"><strong>{pick({nameBn:b.titleBn,nameEn:b.titleEn})}</strong> <span>{b.href}</span><Badge tone={b.active?"green":"gray"}>{b.active?t("দৃশ্যমান","Shown"):t("লুকানো","Hidden")}</Badge>
   {owner&&<><Button size="sm" variant="outline" onClick={()=>setF(b)}>{t("সম্পাদনা","Edit")}</Button><Button size="sm" variant="outline" onClick={()=>mutate(d=>setAdminBannerActive(d,b.id,!b.active,actor))}>{b.active?t("লুকান","Hide"):t("দেখান","Show")}</Button></>}
  </Card>)}
  {owner&&<Card className="p-4"><form className="space-y-3" onSubmit={e=>{e.preventDefault();try{mutate(d=>saveAdminBanner(d,f,actor));setF(empty);toast.success(t("ব্যানার রাখা হয়েছে","Banner saved"));}catch{toast.error(t("শিরোনাম আর সাইটের নিজস্ব লিংক মিলিয়ে দেখুন","Check the titles and internal link"));}}}>
    <h3 className="font-semibold">{f.id?t("ব্যানার সম্পাদনা","Edit banner"):t("ব্যানার যোগ করুন","Add banner")}</h3>
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="text-sm">{t("বাংলা শিরোনাম","Bengali title")}<Input required value={f.titleBn} onChange={e=>setF({...f,titleBn:e.target.value})}/></label>
      <label className="text-sm">{t("ইংরেজি শিরোনাম","English title")}<Input required value={f.titleEn} onChange={e=>setF({...f,titleEn:e.target.value})}/></label>
      <label className="text-sm">{t("ছোট বিবরণ","Subtitle")}<Input value={f.subtitleBn} onChange={e=>setF({...f,subtitleBn:e.target.value})}/></label>
      <label className="text-sm">{t("অ্যাপের ভেতরের লিংক","Internal link")}<Input required value={f.href} onChange={e=>setF({...f,href:e.target.value})}/></label>
    </div><Button type="submit">{t("রাখুন","Save")}</Button> {f.id&&<Button type="button" variant="outline" onClick={()=>setF(empty)}>{t("বাতিল","Cancel")}</Button>}
  </form></Card>}
 </div>;
}

function Rates() {
  const { t, pick } = useT();
  const countries = useStore((s) => s.db.countries);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  return (
    <Card className="max-w-2xl p-4">
      <p className="mb-3 text-sm text-ink/65">{t("শুধু প্রদর্শনের আনুমানিক রেট — ১ বিদেশি মুদ্রা = কত টাকা। এগুলো আসল রেট নয়; প্রোডাকশনে বিশ্বস্ত উৎস থেকে নিয়মিত আপডেট করতে হবে।", "Display-only estimates — BDT per 1 unit of foreign currency. Not real rates; production must update these from a trusted source.")}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {countries.filter((c) => c.code !== "BD").map((c) => (
          <label key={c.code} className="flex items-center justify-between gap-2 text-sm">
            <span>{pick(c)} ({c.currency})</span>
            <span className="flex items-center gap-1">৳<Input className="h-9 w-24" inputMode="decimal" defaultValue={c.bdtPerUnitMinor / 100} onBlur={(e) => {
              const v = Math.round(Number(e.target.value) * 100);
              if (Number.isFinite(v) && v > 0 && v !== c.bdtPerUnitMinor) { mutate((d) => { d.countries.find((x) => x.code === c.code)!.bdtPerUnitMinor = v; audit(d, actor, "fx.updated", "country", c.code); }); toast.success(t("রেট আপডেট", "Rate updated")); }
            }} /></span>
          </label>
        ))}
      </div>
    </Card>
  );
}

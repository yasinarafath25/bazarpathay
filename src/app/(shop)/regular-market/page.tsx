"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Coffee, House, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, Input, Select, cn } from "@/components/ui";
import { ProductImage } from "@/components/shop/product-bits";
import { useT } from "@/lib/i18n";
import { isCustomerRole, useStore } from "@/lib/store";
import { mergeWeeklyBasket, starterList, type WeeklyKind } from "@/lib/weekly-market";

function Basket({kind}: {kind:WeeklyKind}) {
  const {t,money,pick,lang}=useT();
  const router=useRouter();
  const db=useStore(s=>s.db), userId=useStore(s=>s.session.userId);
  const [list,setList]=useState(()=>useStore.getState().session.weeklyLists?.[userId]?.[kind] ?? starterList(db,kind));
  const [variant,setVariant]=useState("");
  const moving=useRef(false);
  const rows=list.map(item=>{
    const p=db.products.find(p=>p.id===item.productId);
    return {item,p,v:p?.variants.find(v=>v.id===item.variantId)};
  });
  const total=rows.reduce((sum,{item,p,v})=>sum+(v&&p?.status==="active"?v.priceMinor*item.qty:0),0);
  const save=()=>{
    const state=useStore.getState();
    const lists=state.session.weeklyLists ?? {};
    state.setSession({weeklyLists:{...lists,[userId]:{...lists[userId],[kind]:list.filter(x=>x.qty>0)}}});
  };
  return <Card className="space-y-4 p-4 sm:p-6">
    <header>
      <h2 className="text-xl font-bold">{kind==="family"?t("পরিবারের সাপ্তাহিক তালিকা","Weekly family list"):t("চায়ের দোকান ও হোটেলের তালিকা","Tea shops and restaurant supplies")}</h2>
      <p className="mt-1 text-sm text-ink/70">{t("পণ্য আর পরিমাণ বদলে তালিকা রাখুন। কার্টে নেওয়ার সময় স্টক মিলিয়ে দেখা হবে।","Edit and save the list. Stock is checked when adding it to the cart.")}</p>
    </header>
    <ul className="divide-y divide-border">
      {rows.map(({item,p,v})=><li key={item.variantId} className="flex flex-wrap items-center gap-2 py-2">
        <div className="w-11 shrink-0" aria-hidden="true">{p&&<ProductImage product={p} className="rounded-md"/>}</div>
        <div className="min-w-28 flex-1"><div className="font-medium">{p?pick(p):t("পণ্য আর নেই","Product unavailable")}</div>
          <div className="text-xs text-ink/70">{v&&(lang==="bn"?v.labelBn:v.labelEn)} · {p?.status==="active"&&v?.stock?money(v.priceMinor):t("স্টক নেই","Out of stock")}</div></div>
        <Input type="number" min={0} max={99} className="w-16" value={item.qty} aria-label={t("পরিমাণ: ","Quantity: ")+(p?pick(p):"")} onChange={e=>{
          const qty=Math.max(0,Math.min(99,Math.trunc(Number(e.target.value)||0)));
          setList(x=>x.map(l=>l.variantId===item.variantId?{...l,qty}:l));
        }}/>
        <Button variant="ghost" size="sm" onClick={()=>setList(a=>a.filter(x=>x.variantId!==item.variantId))}>{t("সরান","Remove")}</Button>
      </li>)}
    </ul>
    <label className="block text-sm font-semibold">
      {t("আরও পণ্য যোগ করুন","Add another product")}
      <Select value={variant} onChange={e=>setVariant(e.target.value)} className="mt-1">
        <option value="">{t("পণ্য বাছুন","Select a product")}</option>
        {db.products.filter(p=>p.status==="active").flatMap(p=>p.variants.filter(v=>v.stock>0&&!list.some(x=>x.variantId===v.id)).map(v=><option key={v.id} value={v.id}>{pick(p)} · {lang==="bn"?v.labelBn:v.labelEn}</option>))}
      </Select>
    </label>
    <Button variant="outline" size="sm" disabled={!variant} onClick={()=>{
      const p=db.products.find(p=>p.variants.some(v=>v.id===variant));
      if(p)setList(a=>[...a,{productId:p.id,variantId:variant,qty:1}]);
      setVariant("");
    }}>{t("তালিকায় যোগ করুন","Add to list")}</Button>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <p className="font-bold">{t("পণ্যের আনুমানিক মোট","Estimated items total")}: {money(total)}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={()=>{save();toast.success(t("তালিকা রাখা হয়েছে","List saved"));}}>{t("তালিকা রাখুন","Save list")}</Button>
        <Button disabled={!list.some(x=>x.qty>0)} onClick={()=>{
          if(moving.current)return;
          const state=useStore.getState();
          const next=mergeWeeklyBasket(state.db,state.session.cart,list);
          if(!next.added){toast.error(t("যোগ করার মতো স্টক নেই","No available stock to add"));return;}
          moving.current=true;
          save();
          state.setSession({cart:next.cart,weeklyMode:{customerId:userId,kind}});
          toast.success(next.added===list.reduce((s,l)=>s+l.qty,0)?t("তালিকা কার্টে যোগ হয়েছে","List added to cart"):t("স্টক অনুযায়ী কিছু পণ্য যোগ হয়েছে","Available quantities added to the cart"));
          router.push("/cart");
        }}><ShoppingCart aria-hidden="true"/>{t("কার্টে নিন","Add to cart")}</Button>
      </div>
    </div>
  </Card>;
}

export default function RegularMarket(){
  const {t}=useT();
  const {role,userId}=useStore(s=>s.session);
  const [kind,setKind]=useState<WeeklyKind>("family");
  const modes=[{id:"family",Icon:House,label:t("বাড়ির সাপ্তাহিক বাজার","Weekly family groceries")},{id:"business",Icon:Coffee,label:t("দোকান ও হোটেলের বাজার","Shop and restaurant supplies")}] as const;
  return <div className="space-y-4">
    <section className="rounded-3xl bg-primary p-5 text-white sm:p-8">
      <div className="flex items-center gap-2 text-sm font-medium"><CalendarDays className="h-4 w-4"/>{t("নির্ধারিত দিনে বাজার","Groceries on a scheduled day")}</div>
      <h1 className="mt-2 text-3xl font-bold">{t("নিয়মিত বাজার","Regular groceries")}</h1>
      <p className="mt-2 max-w-xl text-sm text-white/90">{t("পরিবার বা ব্যবসার তালিকা একবার সাজিয়ে রাখুন। পরেরবার কার্টে নিন আর নিজের মতো বদলান। নিজে নিশ্চিত না করলে অর্ডার হবে না।","Save a home or business list, then reuse and edit it when you need it. No automatic orders or payments.")}</p>
    </section>
    <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={t("বাজারের ধরন","Basket type")}>
      {modes.map(({id,Icon,label})=><button key={id} type="button" aria-pressed={kind===id} onClick={()=>setKind(id)} className={cn("flex min-h-12 items-center gap-3 rounded-xl border bg-white px-4 py-2 text-left font-semibold",kind===id?"border-primary text-primary":"border-border")}><Icon className="h-5 w-5" aria-hidden="true"/>{label}</button>)}
    </div>
    {isCustomerRole(role)?<Basket key={userId+kind} kind={kind}/>:<Card className="p-4">{t("ওপরের ডেমো ভূমিকা থেকে গ্রাহক বা প্রবাসী গ্রাহক বেছে নিন।","Choose the customer or expat demo role at the top.")}</Card>}
    <p className="text-xs text-ink/70">{t("নমুনা সাপ্তাহিক স্লট ঠিকানা অনুযায়ী চেকআউটে দেখা যাবে। পাইকারি দর বা কোনো নতুন ফি এই তালিকার অংশ নয়।","Sample weekly slots depend on the checkout address. No wholesale pricing or new fee is included.")}</p>
  </div>;
}

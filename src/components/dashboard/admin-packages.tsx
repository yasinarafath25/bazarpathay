"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n";
import { useActor,useStore } from "@/lib/store";
import { saveAdminPackage,setAdminPackageHidden } from "@/lib/db/ops";
import type {PackageItem} from "@/lib/types";
import {Badge,Button,Card,Input,Select} from "@/components/ui";

const empty={id:undefined as string|undefined,nameBn:"",nameEn:"",descriptionBn:"",descriptionEn:"",items:[] as PackageItem[]};
export function AdminPackages(){
 const {t,pick,n}=useT();
 const db=useStore(s=>s.db), mutate=useStore(s=>s.mutate),actor=useActor();
 const [d,setD]=useState(empty),[key,setKey]=useState("");
 const options=db.products.filter(p=>p.status==="active").flatMap(p=>p.variants.map(v=>({product:p,variant:v})));
 const canEdit=actor.role==="SUPER_ADMIN";
 const failure=()=>toast.error(t("প্যাকেজের নাম, পরিমাণ ও পণ্যের অবস্থা মিলিয়ে দেখুন","Check package names, quantities and product status"));
 return <div className="space-y-3">
  {db.packages.map(p=><Card key={p.id} className="flex flex-wrap items-center gap-2 p-3 text-sm"><strong>{pick(p)}</strong><Badge tone={p.hidden?"gray":"green"}>{p.hidden?t("লুকানো","Hidden"):t("দৃশ্যমান","Shown")}</Badge><span>{n(p.items.length)} {t("পণ্য","items")}</span>
    {canEdit && <><Button variant="outline" size="sm" onClick={()=>{setKey("");setD(p);}}>{t("সম্পাদনা","Edit")}</Button><Button variant="outline" size="sm" onClick={()=>{try{mutate(db=>setAdminPackageHidden(db,p.id,!p.hidden,actor));}catch{failure();}}}>{p.hidden?t("দেখান","Show"):t("লুকান","Hide")}</Button></>}
  </Card>)}
  {canEdit&&<Card className="p-4"><form className="space-y-3" onSubmit={e=>{e.preventDefault();try{mutate(db=>saveAdminPackage(db,d,actor));setD(empty);setKey("");toast.success(t("প্যাকেজ রাখা হয়েছে","Package saved"));}catch{failure();}}}>
   <h3 className="font-semibold">{d.id?t("প্যাকেজ সম্পাদনা","Edit package"):t("নতুন প্যাকেজ যোগ করুন","Add a grocery package")}</h3>
   <div className="grid gap-2 sm:grid-cols-2">
    <label>{t("বাংলা নাম","Bengali name")}<Input required maxLength={80} value={d.nameBn} onChange={e=>setD({...d,nameBn:e.target.value})}/></label>
    <label>{t("ইংরেজি নাম","English name")}<Input required maxLength={80} value={d.nameEn} onChange={e=>setD({...d,nameEn:e.target.value})}/></label>
    <label>{t("বাংলা বিবরণ","Bengali description")}<Input maxLength={240} value={d.descriptionBn} onChange={e=>setD({...d,descriptionBn:e.target.value})}/></label>
    <label>{t("ইংরেজি বিবরণ","English description")}<Input maxLength={240} value={d.descriptionEn} onChange={e=>setD({...d,descriptionEn:e.target.value})}/></label>
   </div>
   {d.items.map(x=>{const p=db.products.find(p=>p.id===x.productId);return <div key={x.variantId} className="flex flex-wrap items-center gap-2 text-sm"><span className="flex-1">{pick(p)||x.variantId} · {p?.variants.find(v=>v.id===x.variantId)?.labelBn}</span><Input className="w-20" aria-label={t("পরিমাণ","Quantity")} required type="number" min="1" max="20" value={x.qty||""} onChange={e=>setD({...d,items:d.items.map(y=>y.variantId===x.variantId?{...y,qty:Number(e.target.value)}:y)})}/><Button type="button" size="sm" variant="outline" onClick={()=>setD({...d,items:d.items.filter(y=>y.variantId!==x.variantId)})}>{t("সরান","Remove")}</Button></div>;})}
   <div className="flex gap-2"><Select value={key} onChange={e=>setKey(e.target.value)} aria-label={t("পণ্য বাছুন","Choose product")}><option value="">{t("পণ্য বাছুন","Choose product")}</option>{options.filter(o=>!d.items.some(i=>i.variantId===o.variant.id)).map(o=><option key={o.variant.id} value={o.variant.id}>{pick(o.product)} · {o.variant.labelBn}</option>)}</Select><Button type="button" variant="outline" disabled={!key||d.items.length>=30} onClick={()=>{const o=options.find(o=>o.variant.id===key);if(!o)return;setD({...d,items:[...d.items,{productId:o.product.id,variantId:o.variant.id,qty:1}]});setKey("");}}>{t("পণ্য যোগ","Add item")}</Button></div>
   <Button type="submit" disabled={!d.items.length}>{t("রাখুন","Save")}</Button> {d.id&&<Button type="button" variant="outline" onClick={()=>{setD(empty);setKey("");}}>{t("বাতিল","Cancel")}</Button>}
  </form></Card>}
 </div>;
}

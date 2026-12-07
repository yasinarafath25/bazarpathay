"use client";
import {useState} from "react";
import {toast} from "sonner";
import {Button,Card,Input} from "@/components/ui";
import {useActor,useStore} from "@/lib/store";
import {useT} from "@/lib/i18n";
import {getFamilyPromo} from "@/lib/pricing";
import {saveAdminFamilyPromo} from "@/lib/db/ops";

export function AdminFamilyPromo(){
 const actor=useActor(),mutate=useStore(s=>s.mutate),cfg=useStore(s=>getFamilyPromo(s.db));
 const {t}=useT();
 const [enabled,setEnabled]=useState(cfg.enabled),[couponEnabled,setCouponEnabled]=useState(cfg.couponEnabled);
 const [values,setValues]=useState([...cfg.minimums.map(n=>String(n/100)),String(cfg.step2Minor/100),String(cfg.step3Minor/100),String(cfg.couponPercent),String(cfg.couponCapMinor/100)]);
 const labels=[t("প্রথম অর্ডার ন্যূনতম (৳)","Order 1 minimum (BDT)"),t("দ্বিতীয় অর্ডার ন্যূনতম (৳)","Order 2 minimum (BDT)"),t("তৃতীয় অর্ডার ন্যূনতম (৳)","Order 3 minimum (BDT)"),t("দ্বিতীয় অর্ডারের ছাড় (৳)","Order 2 discount (BDT)"),t("তৃতীয় অর্ডারের ছাড় (৳)","Order 3 discount (BDT)"),t("প্রবাসী কুপন (%)","Expat coupon (%)"),t("কুপনের সর্বোচ্চ ছাড় (৳)","Coupon cap (BDT)")];
 if(actor.role!=="SUPER_ADMIN") return null;
 return <Card className="p-4"><form className="space-y-3" onSubmit={e=>{e.preventDefault(); const p=(i:number)=>Math.round(Number(values[i])*100);try{mutate(d=>saveAdminFamilyPromo(d,{enabled,couponEnabled,minimums:[p(0),p(1),p(2)],step2Minor:p(3),step3Minor:p(4),couponPercent:Number(values[5]),couponCapMinor:p(6)},actor));toast.success(t("নতুন অর্ডারের অফার রাখা হয়েছে","Offer saved for new orders"));}catch{toast.error(t("সীমা ও ছাড়ের অঙ্ক মিলিয়ে দেখুন","Check the thresholds and discounts"));}}}>
  <h3 className="font-semibold">{t("প্রবাসী পরিবারের বিশেষ অফার","Expat family offer")}</h3>
  <p className="text-sm">{t("প্রথম ধাপে প্রবাসী সার্ভিস ফি মাফ। বদল শুধু নতুন অর্ডারে।","The first step waives the service fee. Changes affect new orders only.")}</p>
  <div className="flex flex-wrap gap-3 text-sm"><label><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> {t("পরিবারের অফার চালু","Family offer enabled")}</label><label><input type="checkbox" checked={couponEnabled} onChange={e=>setCouponEnabled(e.target.checked)}/> {t("প্রবাসী কুপন চালু","Expat coupon enabled")}</label></div>
  <div className="grid gap-2 sm:grid-cols-2">{labels.map((label,i)=><label className="text-sm" key={i}>{label}<Input required type="number" min={i===5?"1":"0.01"} max={i===5?"90":undefined} step={i===5?"1":"0.01"} value={values[i]} onChange={e=>setValues(values.map((v,j)=>i===j?e.target.value:v))}/></label>)}</div>
  <Button type="submit">{t("রাখুন","Save")}</Button>
 </form></Card>;
}

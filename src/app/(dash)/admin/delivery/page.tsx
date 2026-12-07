"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { DomainError, saveDeliveryPartner, setDeliveryPartnerSuspended, saveAdminZone, setAdminZoneActive } from "@/lib/db/ops";
import { weeklyGroups } from "@/lib/weekly-market";
import { Badge, Button, Card, Input, SectionHeader } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";

const emptyZone={id:'',bn:'',en:'',fee:''};
const emptyWorker = { id: undefined as string | undefined, nameBn: "", nameEn: "", phone: "", vehicleBn: "", zoneIds: [] as string[] };

export default function AdminDelivery() {
  const { t, pick, money, n } = useT();
  const db = useStore((s) => s.db);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const batches = weeklyGroups(db.orders);
  const failures = db.orders.filter((o) => o.status === "failed_delivery");
  const [worker, setWorker] = useState(emptyWorker);
  const [z, setZ] = useState(emptyZone);
  return (
    <div className="space-y-8">
      <PageTitle title={t("ডেলিভারি ও জোন", "Delivery & zones")} subtitle={t("জোনের নাম নমুনা; প্রোডাকশনে সরকারি অবস্থান ডেটা ব্যবহার হবে", "Zone names are samples; production uses official location data")} />
      <section>
        <SectionHeader title={t("সাপ্তাহিক রুটের অর্ডার", "Weekly route orders")} subtitle={t("এলাকা ও তারিখ অনুযায়ী একসাথে দেখুন। রাইডার নিয়োগ নিজে করুন।","Grouped by zone and date. Assign riders separately.")} />
        {batches.length ? <div className="grid gap-2 md:grid-cols-2">{batches.map(b=><Card key={b.key} className="p-4 text-sm">
          <h3 className="font-semibold">{pick(db.zones.find(z=>z.id===b.zoneId))} · {n(b.date)} · {n(b.orders.length)} {t("অর্ডার","orders")}</h3>
          <ul className="mt-2 space-y-1">{b.orders.map(o=><li key={o.id}>{o.code} · {o.weeklyKind==="business" ? t("ব্যবসা","Business") : t("পরিবার","Family")}</li>)}</ul>
        </Card>)}</div> : <Card className="p-4 text-sm text-ink/70">{t("এখনও কোনো সাপ্তাহিক স্লটের অর্ডার নেই।","No orders in a weekly slot yet.")}</Card>}
      </section>
      <section>
        <SectionHeader title={t("ব্যর্থ ডেলিভারি", "Failed deliveries")} subtitle={t("রাইডারের দেওয়া কারণ। এই তালিকা থেকে গ্রাহকের ওপর কোনো চার্জ বসে না।", "Reasons reported by riders. This list does not charge customers.")} />
        {failures.length ? <ul className="grid gap-2 md:grid-cols-2">{failures.map((order) => <li key={order.id}><Card className="p-4 text-sm">
          <h3 className="font-semibold"><bdi>{order.code}</bdi></h3>
          <p>{t("কারণ", "Reason")}: {order.failureReason || t("লেখা হয়নি", "Not recorded")}</p>
          <p className="text-ink/65">{t("রাইডার", "Rider")}: {pick(db.riders.find((r) => r.id === order.riderId)) || t("নির্ধারিত নয়", "Not assigned")}</p>
        </Card></li>)}</ul> : <Card className="p-4 text-sm text-ink/70">{t("এখনো কোনো ব্যর্থ ডেলিভারি নেই।", "No failed deliveries yet.")}</Card>}
      </section>
      <section>
        <SectionHeader title={t("ডেলিভারি জোন", "Delivery zones")} />
        <div className="space-y-2">
          {db.zones.map(zone=><Card key={zone.id} className="flex flex-wrap items-center gap-2 p-3 text-sm">
            <span className="flex-1">{pick(zone)} · {money(zone.feeMinor)}</span><Badge tone={zone.active?"green":"gray"}>{zone.active?t("চালু","Active"):t("বন্ধ","Off")}</Badge>
            {actor.role==="SUPER_ADMIN"&&<><Button size="sm" variant="outline" onClick={()=>setZ({id:zone.id,bn:zone.nameBn,en:zone.nameEn,fee:String(zone.feeMinor/100)})}>{t("সম্পাদনা","Edit")}</Button><Button size="sm" variant="outline" onClick={()=>mutate(d=>setAdminZoneActive(d,zone.id,!zone.active,actor))}>{zone.active?t("বন্ধ করুন","Disable"):t("চালু করুন","Enable")}</Button></>}
          </Card>)}
          {actor.role==="SUPER_ADMIN"&&<Card className="p-4"><form className="space-y-3" onSubmit={e=>{e.preventDefault();try{mutate(d=>saveAdminZone(d,{id:z.id||undefined,nameBn:z.bn,nameEn:z.en,feeMinor:Math.round(Number(z.fee)*100)},actor));setZ(emptyZone);toast.success(t("জোন রাখা হয়েছে","Zone saved"));}catch{toast.error(t("নাম ও চার্জ মিলিয়ে দেখুন","Check the names and fee"));}}}>
            <h3 className="font-medium">{z.id?t("জোন সম্পাদনা","Edit zone"):t("নতুন জোন যোগ করুন","Add a delivery zone")}</h3>
            <div className="grid gap-2 sm:grid-cols-3"><label className="text-sm">{t("বাংলা নাম","Bengali name")}<Input required value={z.bn} onChange={e=>setZ({...z,bn:e.target.value})}/></label><label className="text-sm">{t("ইংরেজি নাম","English name")}<Input required value={z.en} onChange={e=>setZ({...z,en:e.target.value})}/></label><label className="text-sm">{t("চার্জ (৳)","Fee (BDT)")}<Input required type="number" min="0" step="0.01" value={z.fee} onChange={e=>setZ({...z,fee:e.target.value})}/></label></div>
            <Button type="submit">{t("রাখুন","Save")}</Button> {z.id&&<Button type="button" variant="outline" onClick={()=>setZ(emptyZone)}>{t("বাতিল","Cancel")}</Button>}
          </form></Card>}
        </div>
      </section>
      <section>
        <SectionHeader title={t("ডেলিভারি কর্মী", "Delivery partners")} subtitle={`${t("প্রতি ডেলিভারি পারিশ্রমিক", "Pay per delivery")}: ${money(db.settings.riderFeeMinor)}`} />
        {actor.role === "SUPER_ADMIN" && <Card className="mb-4 p-4">
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault();
            try { mutate(d => saveDeliveryPartner(d, worker, actor)); setWorker(emptyWorker); toast.success(t("ডেলিভারি কর্মী সংরক্ষিত", "Delivery worker saved")); }
            catch (err) { toast.error(err instanceof DomainError && err.code === "duplicate_rider_phone" ? t("এই নম্বরটি আগে থেকেই ব্যবহার হচ্ছে", "This phone is already in use") : t("নাম, বাংলাদেশি মোবাইল নম্বর, যানবাহন ও জোন মিলিয়ে দেখুন", "Check the name, Bangladesh mobile number, vehicle and zones")); }
          }}>
            <h3 className="font-semibold">{worker.id ? t("কর্মীর তথ্য পরিবর্তন", "Edit delivery worker") : t("ডেলিভারি কর্মী যোগ করুন", "Add delivery worker")}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-sm">{t("নাম", "Name")}<Input required minLength={2} maxLength={80} value={worker.nameBn} onChange={e => setWorker({...worker,nameBn:e.target.value})} /></label>
              <label className="text-sm">{t("ইংরেজি নাম (ঐচ্ছিক)", "English name (optional)")}<Input maxLength={80} value={worker.nameEn} onChange={e => setWorker({...worker,nameEn:e.target.value})} /></label>
              <label className="text-sm">{t("মোবাইল নম্বর", "Mobile number")}<Input required type="tel" maxLength={20} value={worker.phone} onChange={e => setWorker({...worker,phone:e.target.value})} /></label>
              <label className="text-sm">{t("যানবাহন", "Vehicle")}<Input required maxLength={60} value={worker.vehicleBn} onChange={e => setWorker({...worker,vehicleBn:e.target.value})} /></label>
            </div>
            <fieldset><legend className="mb-1 text-sm font-medium">{t("ডেলিভারি জোন", "Delivery zones")}</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">{db.zones.filter(z => z.active || worker.zoneIds.includes(z.id)).map(z => <label key={z.id} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={worker.zoneIds.includes(z.id)} onChange={e => setWorker({...worker,zoneIds:e.target.checked ? [...worker.zoneIds,z.id] : worker.zoneIds.filter(id => id !== z.id)})} />{pick(z)}</label>)}</div>
            </fieldset>
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={!worker.zoneIds.length}><Plus />{worker.id ? t("পরিবর্তন রাখুন", "Save changes") : t("কর্মী যোগ করুন", "Add worker")}</Button>{worker.id && <Button type="button" variant="outline" onClick={() => setWorker(emptyWorker)}>{t("বাতিল", "Cancel")}</Button>}</div>
          </form>
        </Card>}
        <div className="grid gap-3 md:grid-cols-2">
          {db.riders.map((r) => {
            const done = db.orders.filter((o) => o.riderId === r.id && o.status === "delivered").length;
            const active = db.orders.filter((o) => o.riderId === r.id && ["rider_assigned", "picked_up", "out_for_delivery"].includes(o.status)).length;
            return (
              <Card key={r.id} className="flex items-center gap-3 p-4 text-sm">
                <div className="flex-1">
                  <div className="font-semibold">{pick(r)} <Badge tone={r.online ? "green" : "gray"}>{r.online ? t("অনলাইন", "Online") : t("অফলাইন", "Offline")}</Badge> {r.status === "suspended" && <Badge tone="red">{t("স্থগিত", "Suspended")}</Badge>}</div>
                  <div className="text-xs text-ink/60">{r.vehicleBn} · {n(r.phone)} · {t("সম্পন্ন", "Done")} {n(done)} · {t("চলমান", "Active")} {n(active)}</div>
                </div>
                {actor.role === "SUPER_ADMIN" && <div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" onClick={() => setWorker({id:r.id,nameBn:r.nameBn,nameEn:r.nameEn,phone:r.phone,vehicleBn:r.vehicleBn,zoneIds:r.zoneIds})}>{t("সম্পাদনা", "Edit")}</Button>
                <Button size="sm" variant="outline" onClick={() => mutate(d => setDeliveryPartnerSuspended(d, r.id, r.status === "active", actor))}>
                  {r.status === "active" ? t("স্থগিত", "Suspend") : t("সক্রিয়", "Activate")}
                </Button></div>}
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}

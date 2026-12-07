"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { ROLE_LABEL, useT } from "@/lib/i18n";
import { saveAdminUser, setAdminUserBlocked, setAdvanceDeliveryFee } from "@/lib/db/ops";
import { Badge, Button, Card, Input, Select } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";

const emptyUser={id:"",name:"",phone:""};

export default function AdminUsers() {
  const { t, lang, n, date, pick } = useT();
  const db = useStore((s) => s.db);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const [draft,setDraft]=useState(emptyUser);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const L = lang === "bn" ? 0 : 1;
  const list = db.profiles.filter((p) => (!role || p.roles.includes(role as never)) && `${p.name} ${p.phone}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageTitle title={t("ব্যবহারকারী ব্যবস্থাপনা", "User management")} subtitle={`${n(list.length)} ${t("জন", "users")} · ${t("ডেমো প্রোফাইল", "demo profiles")}`} />
      {actor.role==="SUPER_ADMIN" && <Card className="mb-4 p-4"><form className="space-y-3" onSubmit={e=>{e.preventDefault();try{mutate(d=>saveAdminUser(d,draft,actor));setDraft(emptyUser);toast.success(t("ইউজার সংরক্ষিত","User saved"));}catch{toast.error(t("নাম ও ফোন মিলিয়ে দেখুন; একই ফোন দুবার চলবে না","Check name and phone; duplicate numbers are not allowed"));}}}>
        <h2 className="font-medium">{draft.id?t("গ্রাহকের তথ্য বদলান","Edit customer"):t("ডেমো গ্রাহক যোগ করুন","Add demo customer")}</h2>
        <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">{t("নাম","Name")}<Input required value={draft.name} maxLength={80} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label className="text-sm">{t("মোবাইল নম্বর","Mobile number")}<Input required type="tel" value={draft.phone} maxLength={24} onChange={e=>setDraft({...draft,phone:e.target.value})}/></label></div>
        <Button type="submit">{t("রাখুন","Save")}</Button> {draft.id&&<Button type="button" variant="outline" onClick={()=>setDraft(emptyUser)}>{t("বাতিল","Cancel")}</Button>}
      </form></Card>}
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_220px]">
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" /><Input aria-label={t("খুঁজুন", "Search")} className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("নাম বা ফোন", "Name or phone")} /></div>
        <Select aria-label={t("ভূমিকা", "Role")} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">{t("সব ভূমিকা", "All roles")}</option>
          {Object.keys(ROLE_LABEL).filter((r) => r !== "SYSTEM").map((r) => <option key={r} value={r}>{ROLE_LABEL[r][L]}</option>)}
        </Select>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-ink/60"><tr><th className="p-3">{t("নাম", "Name")}</th><th className="p-3">{t("ফোন", "Phone")}</th><th className="p-3">{t("ভূমিকা", "Roles")}</th><th className="p-3">{t("দেশ", "Country")}</th><th className="p-3">{t("যোগদান", "Joined")}</th><th className="p-3"></th></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="p-3 font-medium">{p.name}</td><td className="p-3">{n(p.phone)}</td>
                <td className="p-3">{p.roles.map((r) => <Badge key={r} tone="gray" className="mr-1">{ROLE_LABEL[r][L]}</Badge>)}</td>
                <td className="p-3">{pick(db.countries.find((c) => c.code === p.countryCode))}</td>
                <td className="p-3 text-ink/60">{date(p.createdAt)}</td>
                <td className="space-y-2 p-3 text-right">
                  {actor.role === "SUPER_ADMIN" && <label className="flex flex-col gap-1 text-left text-xs">
                    {t("ডেলিভারি চার্জের নিয়ম", "Delivery fee rule")}
                    <Select aria-label={`${t("ডেলিভারি চার্জের নিয়ম", "Delivery fee rule")}: ${p.name}`} value={p.advanceDeliveryFee ? "advance" : "normal"} onChange={(e) => { const required = e.target.value === "advance"; try { mutate((d) => setAdvanceDeliveryFee(d, p.id, required, actor)); toast.success(t("নতুন অর্ডারের নিয়ম বদলেছে", "Rule updated for new orders")); } catch { toast.error(t("পরিবর্তনের অনুমতি নেই", "Change not permitted")); } }}>
                      <option value="normal">{t("স্বাভাবিক (COD-তে হাতে পেয়ে)", "Normal (pay on delivery for COD)")}</option>
                      <option value="advance">{t("COD-তে ডেলিভারি চার্জ আগে", "Advance delivery fee for COD")}</option>
                    </Select>
                  </label>}
                  {actor.role==="SUPER_ADMIN" && p.roles.every(r=>r==="CUSTOMER"||r==="EXPAT_CUSTOMER") && <Button className="mr-1" size="sm" variant="outline" onClick={()=>setDraft({id:p.id,name:p.name,phone:p.phone})}>{t("সম্পাদনা","Edit")}</Button>}
                  {actor.role!=="SUPER_ADMIN" || p.roles.includes("SUPER_ADMIN") ? null : (
                    <Button size="sm" variant={p.status === "active" ? "outline" : "secondary"} onClick={() => { mutate(d=>setAdminUserBlocked(d,p.id,p.status==="active",actor)); toast.success(t("আপডেট হয়েছে", "Updated")); }}>
                      {p.status === "active" ? t("ব্লক", "Block") : t("আনব্লক", "Unblock")}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { saveAdminProduct, saveAdminCategory, removeAdminCategory } from "@/lib/db/ops";
import type { Product } from "@/lib/types";
import { Badge, Button, Card, Input, Modal, Select, Tabs } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";
import { CategoryIcon, ProductImage, useSellerName } from "@/components/shop/product-bits";

import { ProductEditor } from "@/components/dashboard/product-editor";

type Tab = "pending" | "active" | "hidden" | "categories";

export default function AdminProducts() {
  const { t, pick, money, n } = useT();
  const db = useStore((s) => s.db);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const sellerName = useSellerName();
  const [tab, setTab] = useState<Tab>("pending");
  const [cat, setCat] = useState({ id:"", bn: "", en: "" });
  const [editing,setEditing]=useState<Product|"new"|null>(null);
  const [owner,setOwner]=useState("");
  const [removing,setRemoving]=useState<string|null>(null);
  const owners=[...db.merchants.filter(m=>m.status==="approved").map(m=>({ type:"merchant" as const, ...m })),...db.farmers.filter(f=>f.status==="approved").map(f=>({ type:"farmer" as const,...f }))];
  const chosen=owners.find(s=>s.id===owner);
  const set = (p: Product, status: Product["status"]) => { try { mutate((d) => saveAdminProduct(d, { ...p, status }, actor)); } catch { toast.error(t("বিক্রেতা অনুমোদিত কি না দেখুন","Check that the seller is approved")); return; } toast.success(t("আপডেট হয়েছে", "Updated")); };
  const list = tab === "categories" ? [] : db.products.filter((p) => p.status === tab);
  return (
    <div>
      <PageTitle title={t("পণ্য অনুমোদন ও ক্যাটাগরি", "Product approvals & categories")} />
      {actor.role==="SUPER_ADMIN" && <Button className="mb-4" onClick={()=>{setOwner("");setEditing("new");}}><Plus /> {t("পণ্য যোগ করুন","Add product")}</Button>}
      <Tabs value={tab} onChange={setTab} className="mb-4" items={[
        { value: "pending", label: t("অনুমোদন অপেক্ষমাণ", "Pending"), count: db.products.filter((p) => p.status === "pending").length },
        { value: "active", label: t("সক্রিয়", "Active"), count: db.products.filter((p) => p.status === "active").length },
        { value: "hidden", label: t("লুকানো", "Hidden"), count: db.products.filter((p) => p.status === "hidden").length },
        { value: "categories", label: t("ক্যাটাগরি", "Categories"), count: db.categories.length },
      ]} />
      <Modal open={editing!==null} onClose={()=>setEditing(null)} title={editing==="new"?t("পণ্য যোগ করুন","Add product"):t("পণ্য সম্পাদনা","Edit product")}>
        {editing==="new" && <label className="mb-3 block text-sm">{t("বিক্রেতা বাছুন","Select seller")}<Select value={owner} onChange={e=>setOwner(e.target.value)}><option value="">{t("বাছুন","Choose")}</option>{owners.map(s=><option value={s.id} key={s.id}>{pick(s)}</option>)}</Select></label>}
        {editing==="new" && chosen && <ProductEditor key={chosen.id} sellerType={chosen.type} sellerId={chosen.id} asSuperAdmin onDone={()=>{setEditing(null);setTab("pending");}}/>}
        {editing && editing!=="new" && <ProductEditor key={editing.id} initial={editing} sellerType={editing.sellerType} sellerId={editing.sellerId} asSuperAdmin onDone={()=>setEditing(null)}/>}
      </Modal>
      <Modal open={Boolean(removing)} onClose={()=>setRemoving(null)} title={t("খালি ক্যাটাগরি সরাবেন?","Remove empty category?")}>
        <p className="mb-3 text-sm">{t("এতে কোনো পণ্য বা অর্ডার সরবে না।","No products or orders will be removed.")}</p>
        <Button variant="danger" onClick={()=>{if(!removing)return;try{mutate(d=>removeAdminCategory(d,removing,actor));setRemoving(null);}catch{toast.error(t("সরানো যায়নি","Could not remove category"));}}}>{t("সরান","Remove")}</Button>
      </Modal>
      {tab !== "categories" && (
        <div className="grid gap-3 md:grid-cols-2">
          {list.length === 0 && <Card className="p-6 text-center text-sm text-ink/60 md:col-span-2">{tab === "pending" ? t("কোনো পণ্য অনুমোদনের অপেক্ষায় নেই। বিক্রেতা ড্যাশবোর্ড থেকে নতুন পণ্য যোগ করে পরীক্ষা করুন।", "Nothing pending. Add a product from the merchant dashboard to test.") : t("কিছু নেই", "Nothing here")}</Card>}
          {list.map((p) => (
            <Card key={p.id} className="flex items-center gap-3 p-3">
              <div className="w-14 shrink-0"><ProductImage product={p} /></div>
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-semibold">{pick(p)}</div>
                <div className="text-xs text-ink/60">{sellerName(p)} · {pick(db.categories.find((c) => c.id === p.categoryId))} · {money(p.variants[0].priceMinor)}</div>
              </div>
              {actor.role==="SUPER_ADMIN" && <Button size="sm" variant="outline" onClick={()=>setEditing(p)}>{t("সম্পাদনা","Edit")}</Button>}
              {actor.role==="SUPER_ADMIN" && p.status === "pending" && <><Button size="sm" onClick={() => set(p, "active")}>{t("অনুমোদন", "Approve")}</Button><Button size="sm" variant="outline" onClick={() => set(p, "hidden")}>{t("প্রত্যাখ্যান", "Reject")}</Button></>}
              {actor.role==="SUPER_ADMIN" && p.status === "active" && <Button size="sm" variant="outline" onClick={() => set(p, "hidden")}>{t("লুকান", "Hide")}</Button>}
              {actor.role==="SUPER_ADMIN" && p.status === "hidden" && <Button size="sm" onClick={() => set(p, "active")}>{t("সক্রিয় করুন", "Activate")}</Button>}
            </Card>
          ))}
        </div>
      )}
      {tab === "categories" && (
        <div className="space-y-4">
          <Card className="grid gap-2 p-4 sm:grid-cols-[1fr_1fr_auto]">
            <Input aria-label={t("নাম (বাংলা)", "Name (Bengali)")} placeholder={t("নাম (বাংলা)", "Name (Bengali)")} value={cat.bn} onChange={(e) => setCat({ ...cat, bn: e.target.value })} />
            <Input aria-label={t("নাম (ইংরেজি)", "Name (English)")} placeholder={t("নাম (ইংরেজি)", "Name (English)")} value={cat.en} onChange={(e) => setCat({ ...cat, en: e.target.value })} />
            <Button disabled={actor.role!=="SUPER_ADMIN" || cat.bn.trim().length < 2 || cat.en.trim().length < 2} onClick={() => {
              const slug = cat.en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
              if (!cat.id && db.categories.some((c) => c.slug === slug)) return toast.error(t("এই ক্যাটাগরি আছে", "Category exists"));
              try { mutate(d=>saveAdminCategory(d,cat.id,cat.bn,cat.en,actor)); } catch { toast.error(t("ক্যাটাগরি রাখা যায়নি","Could not save category"));return;}
              setCat({ id:"", bn: "", en: "" }); toast.success(t("ক্যাটাগরি যোগ হয়েছে", "Category added"));
            }}><Plus /> {t("যোগ", "Add")}</Button>
          </Card>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {db.categories.map((c) => (
              <Card key={c.id} className="flex items-center gap-3 p-3 text-sm">
                <CategoryIcon category={c} className="h-5 w-5 text-secondary" />
                <span className="flex-1">{pick(c)}</span>
                {actor.role==="SUPER_ADMIN" && <Button size="sm" variant="outline" onClick={()=>setCat({id:c.id,bn:c.nameBn,en:c.nameEn})}>{t("সম্পাদনা","Edit")}</Button>}
                {actor.role==="SUPER_ADMIN" && c.id.startsWith("cat_") && !db.products.some(p=>p.categoryId===c.id) && <Button size="sm" variant="outline" onClick={()=>setRemoving(c.id)}>{t("সরান","Remove")}</Button>}
                <span className="text-ink/55">{n(db.products.filter((p) => p.categoryId === c.id).length)}</span>
                {c.regulated && <Badge tone="gold">{t("নিয়ন্ত্রিত", "Regulated")}</Badge>}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

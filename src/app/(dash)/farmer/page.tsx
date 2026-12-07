"use client";

import { useState } from "react";
import { CalendarDays, ClipboardList, Coins, Pencil, Plus, Sprout, User } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { sellerOrdersFor, upsertProduct } from "@/lib/db/ops";
import type { Product } from "@/lib/types";
import { Badge, Button, Card, DemoTag, EmptyState, Modal, Select, Stat, Tabs } from "@/components/ui";
import { ProductEditor } from "@/components/dashboard/product-editor";
import { ProductImage } from "@/components/shop/product-bits";
import { SellerOrdersView } from "@/components/dashboard/seller-orders-view";

type Tab = "products" | "orders" | "earnings";

export default function FarmerPage() {
  const { t, pick, money, n, lang, date } = useT();
  const db = useStore((s) => s.db);
  const fid = useStore((s) => s.session.activeFarmerId);
  const setSession = useStore((s) => s.setSession);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const [tab, setTab] = useState<Tab>("products");
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const farmer = db.farmers.find((f) => f.id === fid);
  const products = db.products.filter((p) => p.sellerType === "farmer" && p.sellerId === fid);
  const rows = sellerOrdersFor(db, "farmer", fid);
  const done = rows.filter((r) => r.order.status === "delivered" && r.so.status !== "rejected");
  const gross = done.reduce((s, r) => s + r.so.subtotalMinor, 0);
  const comm = done.reduce((s, r) => s + r.so.commissionMinor, 0);
  const newCount = rows.filter((r) => r.so.status === "pending" && !["cancelled", "rejected"].includes(r.order.status)).length;

  return (
    <DashboardShell roles={["FARMER"]} title={t("কৃষক ড্যাশবোর্ড", "Farmer dashboard")} nav={[{ href: "/farmer", label: t("আমার খামার", "My farm"), icon: Sprout }]}>
      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-gold bg-gold/8 p-3 text-sm">
        <DemoTag /> <label htmlFor="farmer-switch">{t("যে কৃষক হিসেবে দেখছেন", "Viewing as farmer")}:</label>
        <Select id="farmer-switch" className="h-9 w-auto" value={fid} onChange={(e) => setSession({ activeFarmerId: e.target.value })}>
          {db.farmers.filter((f) => f.status === "approved").map((f) => <option key={f.id} value={f.id}>{pick(f)}</option>)}
        </Select>
      </div>

      <Card className="mb-5 flex items-center gap-4 p-5">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-secondary/15 text-primary"><User className="h-7 w-7" /></span>
        <div>
          <h1 className="text-xl font-bold">{pick(farmer)}</h1>
          <p className="text-sm text-ink/65">{lang === "bn" ? farmer?.villageBn : farmer?.villageEn} · {farmer?.cropsBn}</p>
        </div>
      </Card>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label={t("নতুন অর্ডার", "New orders")} value={n(newCount)} icon={<ClipboardList />} />
        <Stat label={t("মোট বিক্রি", "Sales")} value={money(gross)} icon={<Coins />} />
        <Stat label={t("আমার আয়", "My earnings")} value={money(gross - comm)} />
      </div>

      <Tabs value={tab} onChange={setTab} className="mb-4" items={[
        { value: "products", label: t("আমার পণ্য", "My products"), count: products.length },
        { value: "orders", label: t("অর্ডার", "Orders"), count: newCount },
        { value: "earnings", label: t("আয়ের হিসাব", "Earnings") },
      ]} />

      {tab === "products" && (
        <div className="space-y-3">
          <Button size="lg" className="w-full sm:w-auto" onClick={() => setEditing("new")}><Plus /> {t("নতুন ফসল যোগ করুন", "Add new produce")}</Button>
          {products.length === 0 && <EmptyState icon={<Sprout />} title={t("এখনো কোনো পণ্য নেই", "No produce listed yet")} />}
          {products.map((p) => {
            const v = p.variants[0];
            const available = p.status === "active" && v.stock > 0;
            return (
              <Card key={p.id} className="p-3 sm:p-4">
                <div className="flex items-start gap-3">
                  <div className="w-14 shrink-0 sm:w-20" aria-hidden="true"><ProductImage product={p} className="rounded-lg" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="text-lg font-semibold">{pick(p)}</div>
                    <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-ink/75">
                      <span>{t("দাম", "Price")}: <strong>{money(v.priceMinor)}</strong> / {lang === "bn" ? v.labelBn : v.labelEn}</span>
                      <span>{t("পরিমাণ", "Quantity")}: <strong>{n(v.stock)}</strong></span>
                      {p.harvestDate && <span className="col-span-2 flex items-center gap-1"><CalendarDays className="h-4 w-4" /> {t("সংগ্রহ", "Harvest")}: {date(p.harvestDate)}</span>}
                    </div>
                    <Badge className="mt-2" tone={p.status === "pending" ? "gold" : available ? "green" : "gray"}>
                      {p.status === "pending" ? t("অনুমোদন অপেক্ষমাণ", "Awaiting approval") : available ? t("বিক্রি চলছে", "Available") : t("বন্ধ", "Unavailable")}
                    </Badge>
                  </div>
                  <Button variant="outline" size="icon" aria-label={t("সম্পাদনা", "Edit")} onClick={() => setEditing(p)}><Pencil /></Button>
                </div>
                {p.status !== "pending" && (
                  <Button
                    size="lg"
                    variant={p.status === "active" ? "outline" : "primary"}
                    className="mt-3 w-full"
                    onClick={() => { mutate((d) => upsertProduct(d, { ...p, status: p.status === "active" ? "hidden" : "active" }, actor)); toast.success(t("আপডেট হয়েছে", "Updated")); }}
                  >
                    {p.status === "active" ? t("বিক্রি বন্ধ করুন", "Stop selling") : t("বিক্রি চালু করুন", "Start selling")}
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === "orders" && <SellerOrdersView sellerType="farmer" sellerId={fid} big />}

      {tab === "earnings" && (
        <Card className="p-4">
          <p className="mb-3 text-sm text-ink/65">{t("ডেলিভারি সম্পন্ন অর্ডার থেকে প্ল্যাটফর্ম কমিশন বাদে আয়।", "Earnings from delivered orders after platform commission.")}</p>
          {done.length ? (
            <ul className="divide-y divide-border text-sm">
              {done.map((r) => (
                <li key={r.so.id} className="flex justify-between py-2.5">
                  <span>{r.order.code} · {date(r.order.createdAt)}</span>
                  <span className="font-semibold">{money(r.so.subtotalMinor - r.so.commissionMinor)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink/60">{t("এখনো কোনো সম্পন্ন বিক্রি নেই।", "No completed sales yet.")}</p>}
        </Card>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? t("নতুন ফসল", "New produce") : t("পণ্য সম্পাদনা", "Edit produce")}>
        <ProductEditor farmer sellerType="farmer" sellerId={fid} initial={editing && editing !== "new" ? editing : undefined} onDone={() => setEditing(null)} />
      </Modal>
    </DashboardShell>
  );
}

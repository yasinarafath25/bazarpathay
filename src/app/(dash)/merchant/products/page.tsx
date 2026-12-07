"use client";

import { useState } from "react";
import { Eye, EyeOff, Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { deleteProduct, upsertProduct } from "@/lib/db/ops";
import type { Product } from "@/lib/types";
import { Badge, Button, Card, EmptyState, Input, Modal } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";
import { ProductEditor } from "@/components/dashboard/product-editor";
import { ProductImage } from "@/components/shop/product-bits";

export default function MerchantProducts() {
  const { t, pick, money, n, lang } = useT();
  const db = useStore((s) => s.db);
  const mid = useStore((s) => s.session.activeMerchantId);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const list = db.products.filter((p) => p.sellerType === "merchant" && p.sellerId === mid && `${p.nameBn} ${p.nameEn}`.toLowerCase().includes(q.toLowerCase()));

  const patchVariant = (p: Product, vid: string, patch: { priceMinor?: number; stock?: number }) => {
    const next: Product = { ...p, variants: p.variants.map((v) => (v.id === vid ? { ...v, ...patch } : v)) };
    mutate((d) => upsertProduct(d, next, actor));
  };

  return (
    <div>
      <PageTitle title={t("পণ্য ব্যবস্থাপনা", "Product management")} subtitle={`${n(list.length)} ${t("টি পণ্য", "products")}`} action={<Button onClick={() => setEditing("new")}><Plus /> {t("নতুন পণ্য", "Add product")}</Button>} />
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
        <Input aria-label={t("খুঁজুন", "Search")} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("পণ্য খুঁজুন…", "Search products…")} className="pl-9" />
      </div>
      {list.length === 0 ? (
        <EmptyState icon={<Package />} title={t("কোনো পণ্য নেই", "No products")} action={<Button onClick={() => setEditing("new")}><Plus /> {t("প্রথম পণ্য যোগ করুন", "Add your first product")}</Button>} />
      ) : (
        <div className="space-y-3">
          {list.map((p) => (
            <Card key={p.id} className="p-3 sm:p-4">
              <div className="flex gap-3">
                <div className="w-16 shrink-0"><ProductImage product={p} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{pick(p)}</span>
                    <Badge tone={p.status === "active" ? "green" : p.status === "pending" ? "gold" : "gray"}>
                      {p.status === "active" ? t("সক্রিয়", "Active") : p.status === "pending" ? t("অনুমোদন অপেক্ষমাণ", "Pending approval") : t("লুকানো", "Hidden")}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink/55">{pick(db.categories.find((c) => c.id === p.categoryId))}</p>
                  <div className="mt-2 space-y-2">
                    {p.variants.map((v) => (
                      <div key={v.id} className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="w-28 text-ink/70">{lang === "bn" ? v.labelBn : v.labelEn}</span>
                        <label className="flex items-center gap-1">
                          <span className="sr-only">{t("দাম", "Price")}</span>৳
                          <Input
                            key={`p-${v.priceMinor}`}
                            className="h-9 w-24"
                            inputMode="decimal"
                            defaultValue={v.priceMinor / 100}
                            aria-label={`${t("দাম", "Price")} ${pick(p)}`}
                            onBlur={(e) => {
                              const val = Math.round(Number(e.target.value) * 100);
                              if (Number.isFinite(val) && val > 0 && val !== v.priceMinor) { patchVariant(p, v.id, { priceMinor: val }); toast.success(t("দাম আপডেট", "Price updated")); }
                            }}
                          />
                        </label>
                        <label className="flex items-center gap-1">
                          <span className="text-ink/60">{t("স্টক", "Stock")}</span>
                          <Input
                            key={`s-${v.stock}`}
                            className="h-9 w-20"
                            inputMode="numeric"
                            defaultValue={v.stock}
                            aria-label={`${t("স্টক", "Stock")} ${pick(p)}`}
                            onBlur={(e) => {
                              const val = Math.trunc(Number(e.target.value));
                              if (Number.isFinite(val) && val >= 0 && val !== v.stock) { patchVariant(p, v.id, { stock: val }); toast.success(t("স্টক আপডেট", "Stock updated")); }
                            }}
                          />
                        </label>
                        <span className="text-xs text-ink/50">{money(v.priceMinor)}</span>
                        {v.stock < 10 && <Badge tone="red">{t("স্টক কম", "Low")}</Badge>}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row">
                  <Button variant="ghost" size="icon" aria-label={t("সম্পাদনা", "Edit")} onClick={() => setEditing(p)}><Pencil /></Button>
                  {p.status !== "pending" && (
                    <Button variant="ghost" size="icon" aria-label={p.status === "active" ? t("লুকান", "Hide") : t("দেখান", "Show")} onClick={() => { mutate((d) => upsertProduct(d, { ...p, status: p.status === "active" ? "hidden" : "active" }, actor)); }}>
                      {p.status === "active" ? <EyeOff /> : <Eye />}
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="text-[#B3261E]" aria-label={t("মুছুন", "Delete")} onClick={() => setDeleting(p)}><Trash2 /></Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? t("নতুন পণ্য", "New product") : t("পণ্য সম্পাদনা", "Edit product")}>
        <ProductEditor sellerType="merchant" sellerId={mid} initial={editing && editing !== "new" ? editing : undefined} onDone={() => setEditing(null)} />
      </Modal>
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={t("পণ্য মুছবেন?", "Delete product?")}>
        <p className="text-sm text-ink/70">{deleting && pick(deleting)} — {t("এটি আর মার্কেটপ্লেসে দেখা যাবে না। পুরনো অর্ডারের তথ্য অক্ষত থাকবে।", "It will no longer show in the marketplace. Past orders keep their snapshot.")}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>{t("না", "Cancel")}</Button>
          <Button variant="danger" onClick={() => { mutate((d) => deleteProduct(d, deleting!.id, actor)); setDeleting(null); toast.success(t("মুছে ফেলা হয়েছে", "Deleted")); }}>{t("মুছুন", "Delete")}</Button>
        </div>
      </Modal>
    </div>
  );
}

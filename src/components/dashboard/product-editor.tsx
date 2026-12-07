"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { ERR_BN, productSchema, type ProductForm } from "@/lib/validation";
import { nowIso, uid, upsertProduct, saveAdminProduct } from "@/lib/db/ops";
import type { Product, SellerType } from "@/lib/types";
import { Button, Field, Input, Select } from "@/components/ui";

/**
 * Create / edit a product (first variant). New products are created as "pending" and need
 * admin approval before appearing in the marketplace.
 */
export function ProductEditor({ initial, sellerType, sellerId, onDone, farmer, asSuperAdmin }: { initial?: Product; sellerType: SellerType; sellerId: string; onDone: () => void; farmer?: boolean; asSuperAdmin?: boolean }) {
  const { t, pick, lang } = useT();
  const categories = useStore((s) => s.db.categories);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const v0 = initial?.variants[0];
  const { register, handleSubmit, formState } = useForm<ProductForm>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      nameBn: initial?.nameBn ?? "",
      nameEn: initial?.nameEn ?? "",
      categoryId: initial?.categoryId ?? (farmer ? "c-agri" : ""),
      labelBn: v0?.labelBn ?? "১ কেজি",
      price: v0 ? v0.priceMinor / 100 : ("" as unknown as number),
      stock: v0?.stock ?? 0,
      image: initial?.image ?? "",
      harvestDate: initial?.harvestDate ?? "",
    },
  });
  const err = (k: keyof ProductForm) => {
    const m = formState.errors[k]?.message as string | undefined;
    return m ? (ERR_BN[m]?.[lang === "bn" ? 0 : 1] ?? m) : undefined;
  };
  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={handleSubmit((v) => {
        const priceMinor = Math.round(Number(v.price) * 100); // convert once at the boundary; integers afterwards
        const id = initial?.id ?? uid("prd");
        const slugBase = v.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "item";
        const product: Product = {
          ...(initial ?? {
            id,
            slug: `${slugBase}-${id.slice(-4)}`,
            descriptionBn: `${v.nameBn} — বিক্রেতার যোগ করা পণ্য (ডেমো)।`,
            sellerType,
            sellerId,
            status: "pending",
            rating: 0,
            ratingCount: 0,
            createdAt: nowIso(),
          }),
          nameBn: v.nameBn,
          nameEn: v.nameEn,
          categoryId: v.categoryId,
          image: v.image || undefined,
          harvestDate: v.harvestDate || undefined,
          variants: [
            { id: v0?.id ?? `${id}v1`, labelBn: v.labelBn, labelEn: v0?.labelEn ?? v.labelBn, priceMinor, compareAtMinor: v0?.compareAtMinor, stock: Number(v.stock) },
            ...(initial?.variants.slice(1) ?? []),
          ],
        } as Product;
        try { mutate((d) => asSuperAdmin ? saveAdminProduct(d, product, actor) : upsertProduct(d, product, actor)); } catch { toast.error(t("বিক্রেতা আর ক্যাটাগরি মিলিয়ে দেখুন","Check the seller and category")); return; }
        toast.success(initial ? t("পণ্য আপডেট হয়েছে", "Product updated") : t("পণ্য যোগ হয়েছে — অ্যাডমিন অনুমোদনের অপেক্ষায়", "Product added — awaiting admin approval"));
        onDone();
      })}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("পণ্যের নাম (বাংলা)", "Name (Bengali)")} htmlFor="p-bn" error={err("nameBn")}><Input id="p-bn" {...register("nameBn")} /></Field>
        <Field label={t("পণ্যের নাম (ইংরেজি)", "Name (English)")} htmlFor="p-en" error={err("nameEn")}><Input id="p-en" {...register("nameEn")} /></Field>
      </div>
      {!farmer && (
        <Field label={t("ক্যাটাগরি", "Category")} htmlFor="p-cat" error={err("categoryId")}>
          <Select id="p-cat" {...register("categoryId")}>
            <option value="">{t("বেছে নিন", "Choose")}</option>
            {categories.filter((c) => !c.regulated).map((c) => <option key={c.id} value={c.id}>{pick(c)}</option>)}
          </Select>
        </Field>
      )}
      <div className="grid grid-cols-3 gap-3">
        <Field label={t("ইউনিট", "Unit")} htmlFor="p-unit" error={err("labelBn")}><Input id="p-unit" {...register("labelBn")} /></Field>
        <Field label={t("দাম (৳)", "Price (৳)")} htmlFor="p-price" error={err("price")}><Input id="p-price" inputMode="decimal" {...register("price")} /></Field>
        <Field label={farmer ? t("পরিমাণ", "Quantity") : t("স্টক", "Stock")} htmlFor="p-stock" error={err("stock")}><Input id="p-stock" inputMode="numeric" {...register("stock")} /></Field>
      </div>
      {farmer && <Field label={t("সংগ্রহের তারিখ", "Harvest date")} htmlFor="p-h"><Input id="p-h" type="date" {...register("harvestDate")} /></Field>}
      <Field label={t("ছবির লিংক (ঐচ্ছিক)", "Image URL (optional)")} htmlFor="p-img" error={err("image")} hint={t("যেমন /products/rice.jpg — প্রোডাকশনে ছবি আপলোড হবে", "e.g. /products/rice.jpg — uploads in production")}>
        <Input id="p-img" {...register("image")} />
      </Field>
      <Button type="submit" size="lg" className="w-full">{t("সংরক্ষণ করুন", "Save")}</Button>
    </form>
  );
}

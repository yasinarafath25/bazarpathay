"use client";

import { useStore } from "./store";
import { formatBDT, num } from "./money";
import type { Minor, OrderStatus, SellerOrderStatus } from "./types";

export function useT() {
  const lang = useStore((s) => s.session.lang);
  const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
  const money = (m: Minor) => formatBDT(m, lang);
  const n = (x: number | string) => num(x, lang);
  const pick = <T extends { nameBn: string; nameEn: string }>(o: T | undefined) => (o ? (lang === "bn" ? o.nameBn : o.nameEn) : "");
  const date = (iso: string, withTime = false) => {
    const d = new Date(iso);
    const opts: Intl.DateTimeFormatOptions = withTime
      ? { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }
      : { day: "numeric", month: "short", year: "numeric" };
    return d.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", opts);
  };
  return { t, lang, money, n, pick, date };
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, [string, string]> = {
  placed: ["অর্ডার করা হয়েছে", "Order placed"],
  payment_confirmed: ["পেমেন্ট নিশ্চিত", "Payment confirmed"],
  cod_pending: ["ক্যাশ অন ডেলিভারি", "Cash on delivery"],
  merchant_accepted: ["বিক্রেতা গ্রহণ করেছেন", "Merchant accepted"],
  preparing: ["প্রস্তুত হচ্ছে", "Preparing"],
  ready_for_pickup: ["পিকআপের জন্য প্রস্তুত", "Ready for pickup"],
  rider_assigned: ["ডেলিভারি কর্মী নির্ধারিত", "Rider assigned"],
  picked_up: ["পিকআপ হয়েছে", "Picked up"],
  out_for_delivery: ["ডেলিভারির পথে", "Out for delivery"],
  delivered: ["ডেলিভারি সম্পন্ন", "Delivered"],
  cancelled: ["বাতিল", "Cancelled"],
  rejected: ["প্রত্যাখ্যাত", "Rejected"],
  failed_delivery: ["ডেলিভারি ব্যর্থ", "Delivery failed"],
};

export const SELLER_STATUS_LABEL: Record<SellerOrderStatus, [string, string]> = {
  pending: ["নতুন", "New"],
  accepted: ["গৃহীত", "Accepted"],
  preparing: ["প্রস্তুত হচ্ছে", "Preparing"],
  ready: ["প্রস্তুত", "Ready"],
  rejected: ["প্রত্যাখ্যাত", "Rejected"],
  handed_over: ["হস্তান্তরিত", "Handed over"],
};

export const PAYMENT_LABEL: Record<string, [string, string]> = {
  cod: ["ক্যাশ অন ডেলিভারি", "Cash on delivery"],
  bkash: ["বিকাশ (সিমুলেটেড)", "bKash (simulated)"],
  nagad: ["নগদ (সিমুলেটেড)", "Nagad (simulated)"],
  card_intl: ["আন্তর্জাতিক কার্ড (সিমুলেটেড)", "International card (simulated)"],
  pending: ["অপেক্ষমাণ", "Pending"],
  succeeded: ["সফল", "Paid"],
  failed: ["ব্যর্থ", "Failed"],
  refunded: ["ফেরত", "Refunded"],
  cod_due: ["ডেলিভারিতে পরিশোধ", "Due on delivery"],
  cod_collected: ["নগদ সংগ্রহ হয়েছে", "Cash collected"],
};

export const ROLE_LABEL: Record<string, [string, string]> = {
  CUSTOMER: ["গ্রাহক", "Customer"],
  EXPAT_CUSTOMER: ["প্রবাসী গ্রাহক", "Expat customer"],
  MERCHANT: ["বিক্রেতা", "Merchant"],
  FARMER: ["কৃষক", "Farmer"],
  DELIVERY_PARTNER: ["ডেলিভারি কর্মী", "Delivery partner"],
  ADMIN: ["অ্যাডমিন", "Admin"],
  SUPER_ADMIN: ["সুপার অ্যাডমিন", "Super admin"],
  SYSTEM: ["সিস্টেম", "System"],
};

export const COUPON_ERR: Record<string, [string, string]> = {
  expat_only: ["এই কোড শুধু প্রবাসী গ্রাহকের জন্য", "This code is for expat customers only"],
  not_found: ["কুপন পাওয়া যায়নি", "Coupon not found"],
  inactive: ["কুপনটি বন্ধ আছে", "Coupon is inactive"],
  expired: ["কুপনের মেয়াদ শেষ", "Coupon expired"],
  min_order: ["ন্যূনতম অর্ডার পূরণ হয়নি", "Minimum order not met"],
  limit: ["কুপনের ব্যবহার সীমা শেষ", "Coupon usage limit reached"],
};

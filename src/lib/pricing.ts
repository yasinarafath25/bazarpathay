import { applyBp } from "./money";
import type { CartItem, Coupon, DB, Minor, OrderItem, Product, SellerType, Variant } from "./types";

export interface PricedLine extends CartItem {
  product: Product;
  variant: Variant;
  lineTotalMinor: Minor;
  regularPriceMinor: Minor;
}

export interface SellerGroup {
  sellerType: SellerType;
  sellerId: string;
  lines: PricedLine[];
  subtotalMinor: Minor;
}

export const EXPAT_COUPON = "প্রবাসী";
export type FamilyStep = 1 | 2 | 3;
export const DEFAULT_FAMILY_PROMO: NonNullable<DB["settings"]["familyPromo"]> = {enabled:true,couponEnabled:true,minimums:[100000,150000,500000],step2Minor:5000,step3Minor:20000,couponPercent:2,couponCapMinor:10000};
export function getFamilyPromo(db:Pick<DB,"settings">) { return db.settings.familyPromo ?? DEFAULT_FAMILY_PROMO; }

export function familyOfferProgress(db: DB, customerId: string, subtotal: Minor) {
  const promo=getFamilyPromo(db);
  if(!promo.enabled) return undefined;
  const orders = db.orders.filter(o => o.customerId === customerId && o.isExpat && o.paymentStatus !== "refunded" && o.paymentStatus !== "failed");
  const completed = orders.filter(o => o.status === "delivered").length;
  if (completed >= 3) return undefined;
  const step = (completed + 1) as FamilyStep;
  const minimum = promo.minimums[step - 1];
  const pending = orders.some(o => o.familyOfferStep === step && !["delivered", "cancelled", "rejected", "failed_delivery"].includes(o.status));
  return { step, minimum, remaining: Math.max(0, minimum - subtotal), pending };
}

export interface CartTotals {
  lines: PricedLine[];
  groups: SellerGroup[];
  subtotalMinor: Minor;
  discountMinor: Minor;
  deliveryFeeMinor: Minor;
  serviceFeeMinor: Minor;
  totalMinor: Minor;
  coupon?: Coupon;
  couponApplied?: boolean;
  familyOffer?: ReturnType<typeof familyOfferProgress>;
  familyOfferStep?: FamilyStep;
  serviceFeeWaiverMinor?: Minor;
  couponError?: "not_found" | "inactive" | "expired" | "min_order" | "limit" | "expat_only";
  itemCount: number;
}

const PACKAGE_DISCOUNT_BP: Readonly<Record<string, number>> = {
  "c-rice": 1000, "c-oil": 1000, "c-fish": 1200, "c-meat": 1200,
  "c-fruit": 1800, "c-veg": 1800, "c-agri": 1500, "c-drink": 1700,
};

export function packagePrice(product: Product, variant: Variant): Minor {
  const regular = variant.priceMinor;
  if (regular <= 1) return regular;
  if (product.slug === "pound-cake" && regular === 15000) return 10000;
  const bp = PACKAGE_DISCOUNT_BP[product.categoryId] ?? 1500;
  return Math.max(1, regular - Math.max(1, applyBp(regular, bp)));
}

export function sellerCanSell(db: Pick<DB, "merchants" | "farmers">, product: Pick<Product, "sellerType" | "sellerId">): boolean {
  return (product.sellerType === "merchant" ? db.merchants : db.farmers).find(s => s.id === product.sellerId)?.status === "approved";
}

export function resolveLines(db: DB, items: CartItem[]): PricedLine[] {
  const out: PricedLine[] = [];
  for (const it of items) {
    const product = db.products.find((p) => p.id === it.productId);
    const variant = product?.variants.find((v) => v.id === it.variantId);
    if (!product || !variant || product.status !== "active" || !sellerCanSell(db, product)) continue;
    const qty = Math.max(1, Math.min(99, Math.trunc(it.qty)));
    const unit = it.packageOffer ? packagePrice(product, variant) : variant.priceMinor;
    out.push({
      ...it, qty, product, variant: { ...variant, priceMinor: unit },
      regularPriceMinor: variant.priceMinor, lineTotalMinor: unit * qty,
    });
  }
  return out;
}

export function validateCoupon(
  db: DB,
  code: string | undefined,
  subtotalMinor: Minor,
  now = new Date(),
  isExpat = false,
): { coupon?: Coupon; error?: CartTotals["couponError"] } {
  if (!code) return {};
  const key = code.trim().normalize("NFC").toUpperCase();
  if (key === EXPAT_COUPON) {
    if (!isExpat) return { error: "expat_only" };
    const promo=getFamilyPromo(db);
    if(!promo.couponEnabled) return {error:"inactive"};
    return { coupon: { code: EXPAT_COUPON, kind: "percent", value: promo.couponPercent, maxDiscountMinor: promo.couponCapMinor, minOrderMinor: 0, expiresAt: "9999-12-31", active: true, usageLimit: Number.MAX_SAFE_INTEGER, used: 0 } };
  }
  if (key === "PROBASHI10") return { error: "inactive" };
  const coupon = db.coupons.find((c) => c.code === key);
  if (!coupon) return { error: "not_found" };
  if (!coupon.active) return { error: "inactive" };
  if (new Date(coupon.expiresAt) < now) return { error: "expired" };
  if (coupon.used >= coupon.usageLimit) return { error: "limit" };
  if (subtotalMinor < coupon.minOrderMinor) return { error: "min_order" };
  return { coupon };
}

export function couponDiscount(coupon: Coupon, subtotalMinor: Minor): Minor {
  let d = coupon.kind === "percent" ? applyBp(subtotalMinor, coupon.value * 100) : coupon.value;
  if (coupon.maxDiscountMinor !== undefined) d = Math.min(d, coupon.maxDiscountMinor);
  return Math.min(d, subtotalMinor);
}

export function computeTotals(
  db: DB,
  items: CartItem[],
  opts: { zoneId?: string; couponCode?: string; isExpat?: boolean; customerId?: string; now?: Date },
): CartTotals {
  const lines = resolveLines(db, items);
  const subtotalMinor = lines.reduce((s, l) => s + l.lineTotalMinor, 0);
  const groupsMap = new Map<string, SellerGroup>();
  for (const l of lines) {
    const key = `${l.product.sellerType}:${l.product.sellerId}`;
    const g = groupsMap.get(key) ?? {
      sellerType: l.product.sellerType,
      sellerId: l.product.sellerId,
      lines: [],
      subtotalMinor: 0,
    };
    g.lines.push(l);
    g.subtotalMinor += l.lineTotalMinor;
    groupsMap.set(key, g);
  }
  const { coupon, error } = validateCoupon(db, opts.couponCode, subtotalMinor, opts.now, opts.isExpat);
  const couponSaving = coupon ? couponDiscount(coupon, subtotalMinor) : 0;
  const zone = db.zones.find((z) => z.id === opts.zoneId) ?? db.zones[0];
  const deliveryFeeMinor =
    lines.length === 0 || subtotalMinor >= db.settings.freeDeliveryThresholdMinor ? 0 : zone.feeMinor;
  const baseFee = opts.isExpat ? applyBp(subtotalMinor, db.settings.expatServiceFeeBp) : 0;
  const familyOffer = opts.isExpat && opts.customerId ? familyOfferProgress(db, opts.customerId, subtotalMinor) : undefined;
  const familySaving = familyOffer && !familyOffer.pending && familyOffer.remaining === 0
    ? familyOffer.step === 1 ? baseFee : Math.min(subtotalMinor, familyOffer.step === 2 ? getFamilyPromo(db).step2Minor : getFamilyPromo(db).step3Minor) : 0;
  const familyOfferStep = familySaving > 0 && familySaving >= couponSaving ? familyOffer?.step : undefined;
  const couponApplied = !!coupon && !familyOfferStep && couponSaving > 0;
  const serviceFeeWaiverMinor = familyOfferStep === 1 ? familySaving : 0;
  const serviceFeeMinor = baseFee - serviceFeeWaiverMinor;
  const discountMinor = couponApplied ? couponSaving : (familyOfferStep && familyOfferStep !== 1 ? familySaving : 0);
  const totalMinor = subtotalMinor - discountMinor + deliveryFeeMinor + serviceFeeMinor;
  return {
    lines,
    groups: [...groupsMap.values()],
    subtotalMinor,
    discountMinor,
    deliveryFeeMinor,
    serviceFeeMinor,
    totalMinor,
    coupon,
    couponApplied,
    familyOffer,
    familyOfferStep,
    serviceFeeWaiverMinor,
    couponError: error,
    itemCount: lines.reduce((s, l) => s + l.qty, 0),
  };
}

export function toOrderItems(lines: PricedLine[]): OrderItem[] {
  return lines.map((l) => ({
    productId: l.productId,
    variantId: l.variantId,
    nameBn: l.product.nameBn,
    nameEn: l.product.nameEn,
    variantLabelBn: l.variant.labelBn,
    unitPriceMinor: l.variant.priceMinor,
    qty: l.qty,
    lineTotalMinor: l.lineTotalMinor,
  }));
}

export function commissionFor(subtotalMinor: Minor, bp: number): Minor {
  return applyBp(subtotalMinor, bp);
}

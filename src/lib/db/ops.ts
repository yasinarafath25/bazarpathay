import { weeklyDates, WEEKLY_SLOT, type WeeklyKind } from "../weekly-market";
/**
 * Data access layer — mock implementation.
 *
 * Every function takes a *draft* DB (already cloned by the caller) and mutates it.
 * In production each function becomes a Server Action / Postgres function with the
 * same name and arguments (see docs/04_DATABASE_API.md). UI code only calls these.
 */
import { sellerCanSell, commissionFor, computeTotals, toOrderItems } from "../pricing";
import type {
  CartItem,
  DB,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  Recipient,
  Role,
  SellerOrder,
  SellerOrderStatus,
} from "../types";

let counter = 0;
export function uid(prefix: string): string {
  counter = (counter + 1) % 1_000_000;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1296)
    .toString(36)
    .padStart(2, "0")}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export class DomainError extends Error {
  constructor(
    public code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}

export interface Actor {
  role: Role | "SYSTEM";
  name: string;
  userId?: string;
}

export function audit(db: DB, actor: Actor, action: string, entity: string, entityId: string, at = nowIso()) {
  db.audit.unshift({ id: uid("aud"), actorRole: actor.role, actorName: actor.name, action, entity, entityId, at });
  if (db.audit.length > 500) db.audit.length = 500;
}

function notify(db: DB, userId: string, title: string, body: string, link?: string, at = nowIso()) {
  db.notifications.unshift({ id: uid("ntf"), userId, title, body, link, read: false, at });
}

function pushStatus(order: Order, status: OrderStatus, byRole: Role | "SYSTEM", note?: string, at = nowIso()) {
  order.status = status;
  order.history.push({ status, at, byRole, note });
}

export function setAdvanceDeliveryFee(db: DB, userId: string, required: boolean, actor: Actor) {
  if (actor.role !== "SUPER_ADMIN" || !db.profiles.some((p) => p.id === actor.userId && p.status === "active" && p.roles.includes("SUPER_ADMIN")))
    throw new DomainError("forbidden");
  const profile = db.profiles.find((p) => p.id === userId);
  if (!profile) throw new DomainError("not_found");
  if (Boolean(profile.advanceDeliveryFee) === required) return;
  profile.advanceDeliveryFee = required;
  audit(db, actor, required ? "user.delivery_fee_advance_enabled" : "user.delivery_fee_advance_disabled", "profile", profile.id);
}

// ---------------------------------------------------------------- Orders

export interface PlaceOrderInput {
  customerId: string;
  items: CartItem[];
  isExpat: boolean;
  buyerCountry: string;
  recipient: Recipient;
  scheduledDate: string;
  slot: string;
  message?: string;
  couponCode?: string;
  weeklyKind?: WeeklyKind;
  paymentMethod: PaymentMethod;
  /** Demo-only switch to simulate gateway responses. */
  simulatedOutcome?: "success" | "pending" | "failed";
  shownAdvanceFeeMinor?: number;
  idempotencyKey: string;
  at?: string;
  actor?: Actor;
}

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | { ok: false; code: "payment_failed" | "empty_cart" | "out_of_stock" | "coupon_invalid" | "cod_disabled" | "weekly_slot_invalid" | "delivery_fee_unconfirmed" | "delivery_fee_changed" | "seller_unavailable" | "customer_blocked" | "zone_unavailable" };

function makeCode(db: DB): string {
  const n = 10001 + db.orders.length;
  return `KB-${n}`;
}

function makeOtp(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

export function placeOrder(db: DB, input: PlaceOrderInput): PlaceOrderResult {
  // Idempotency: same key returns the existing order (no double charge / double order)
  const existing = db.orders.find((o) => o.idempotencyKey === input.idempotencyKey);
  if (existing) return { ok: true, order: existing };

  const at = input.at ?? nowIso();
  if (input.weeklyKind && (input.recipient.ownerId !== input.customerId || input.slot !== WEEKLY_SLOT || !weeklyDates(db, input.recipient.zoneId, new Date(at)).includes(input.scheduledDate))) {
    return { ok: false, code: "weekly_slot_invalid" };
  }
  if (input.items.some(i => { const p=db.products.find(x=>x.id===i.productId); return p && !sellerCanSell(db,p); })) return { ok:false, code:"seller_unavailable" };
  if(db.profiles.some(p=>p.id===input.customerId && p.status==="blocked")) return {ok:false,code:"customer_blocked"};
  if(!db.zones.some(z=>z.id===input.recipient.zoneId && z.active)) return {ok:false,code:"zone_unavailable"};
  const totals = computeTotals(db, input.items, {
    zoneId: input.recipient.zoneId,
    couponCode: input.couponCode,
    isExpat: input.isExpat,
    customerId: input.customerId,
    now: new Date(at),
  });
  if (totals.lines.length === 0) return { ok: false, code: "empty_cart" };
  if (input.couponCode && !totals.coupon) return { ok: false, code: "coupon_invalid" };
  if (input.paymentMethod === "cod" && !db.settings.codEnabled) return { ok: false, code: "cod_disabled" };
  const demand = new Map<string, number>();
  for (const l of totals.lines) {
    const key = JSON.stringify([l.productId, l.variantId]);
    const qty = (demand.get(key) ?? 0) + l.qty;
    if (l.variant.stock < qty) return { ok: false, code: "out_of_stock" };
    demand.set(key, qty);
  }

  const advanceFee = input.paymentMethod === "cod" && db.profiles.find((p) => p.id === input.customerId)?.advanceDeliveryFee
    ? totals.deliveryFeeMinor : 0;
  if (input.shownAdvanceFeeMinor !== undefined && input.shownAdvanceFeeMinor !== advanceFee) return { ok: false, code: "delivery_fee_changed" };
  if (advanceFee > 0 && input.simulatedOutcome !== "success") return { ok: false, code: "delivery_fee_unconfirmed" };
  const outcome = input.paymentMethod === "cod" ? "success" : (input.simulatedOutcome ?? "success");
  if (outcome === "failed") {
    db.payments.unshift({
      id: uid("pay"),
      orderId: "-",
      method: input.paymentMethod,
      amountMinor: totals.totalMinor,
      currency: "BDT",
      status: "failed",
      providerRef: `SIM-FAIL-${Date.now().toString(36).toUpperCase()}`,
      createdAt: at,
    });
    return { ok: false, code: "payment_failed" };
  }

  const sellerOrders: SellerOrder[] = totals.groups.map((g) => {
    const bp = db.settings.commissionRateBp; // snapshot: later setting changes affect new orders only
    return {
      id: uid("so"),
      sellerType: g.sellerType,
      sellerId: g.sellerId,
      status: "pending",
      items: toOrderItems(g.lines),
      subtotalMinor: g.subtotalMinor,
      commissionRateBp: bp,
      commissionMinor: commissionFor(g.subtotalMinor, bp),
    };
  });

  const paymentStatus: PaymentStatus =
    input.paymentMethod === "cod" ? "cod_due" : outcome === "pending" ? "pending" : "succeeded";

  const { ownerId: _o, ...recipient } = input.recipient;
  void _o;
  const order: Order = {
    id: uid("ord"),
    code: makeCode(db),
    customerId: input.customerId,
    isExpat: input.isExpat,
    buyerCountry: input.buyerCountry,
    recipient,
    scheduledDate: input.scheduledDate,
    weeklyKind: input.weeklyKind,
    slot: input.slot,
    message: input.message?.slice(0, 200),
    sellerOrders,
    subtotalMinor: totals.subtotalMinor,
    discountMinor: totals.discountMinor,
    deliveryFeeMinor: totals.deliveryFeeMinor,
    serviceFeeMinor: totals.serviceFeeMinor,
    totalMinor: totals.totalMinor,
    couponCode: totals.couponApplied ? totals.coupon?.code : undefined,
    familyOfferStep: totals.familyOfferStep,
    serviceFeeWaiverMinor: totals.serviceFeeWaiverMinor,
    paymentMethod: input.paymentMethod,
    paymentStatus,
    status: "placed",
    history: [],
    advanceDeliveryFeeMinor: advanceFee || undefined,
    deliveryOtp: makeOtp(),
    createdAt: at,
    idempotencyKey: input.idempotencyKey,
  };
  pushStatus(order, "placed", "SYSTEM", undefined, at);
  if (paymentStatus === "succeeded") pushStatus(order, "payment_confirmed", "SYSTEM", "simulated", at);
  if (paymentStatus === "cod_due") pushStatus(order, "cod_pending", "SYSTEM", undefined, at);

  // Reserve stock
  for (const l of totals.lines) {
    const p = db.products.find((x) => x.id === l.productId)!;
    const v = p.variants.find((x) => x.id === l.variantId)!;
    v.stock -= l.qty;
  }
  if (totals.couponApplied && totals.coupon) {
    const c = db.coupons.find((x) => x.code === totals.coupon?.code);
    if (c) c.used += 1;
  }

  db.orders.unshift(order);
  db.payments.unshift({
    id: uid("pay"),
    orderId: order.id,
    method: input.paymentMethod,
    amountMinor: order.totalMinor - advanceFee,
    currency: "BDT",
    status: paymentStatus,
    providerRef:
      input.paymentMethod === "cod" ? "COD" : `SIM-${input.paymentMethod.toUpperCase()}-${order.code}`,
    createdAt: at,
  });
  if (advanceFee > 0) db.payments.unshift({
    id: uid("pay"), orderId: order.id, method: "bkash", amountMinor: advanceFee,
    currency: "BDT", status: "succeeded", providerRef: `SIM-DELIVERY-FEE-${order.code}`, createdAt: at,
  });
  notify(db, input.customerId, "অর্ডার গ্রহণ করা হয়েছে", `${order.code} — আপনার অর্ডার সফলভাবে করা হয়েছে।`, `/orders/${order.id}`, at);
  audit(db, input.actor ?? { role: "SYSTEM", name: "system" }, "order.placed", "order", order.code, at);
  return { ok: true, order };
}

const SELLER_TRANSITIONS: Record<SellerOrderStatus, SellerOrderStatus[]> = {
  pending: ["accepted", "rejected"],
  accepted: ["preparing", "rejected"],
  preparing: ["ready"],
  ready: ["handed_over"],
  rejected: [],
  handed_over: [],
};

const CLOSED: OrderStatus[] = ["delivered", "cancelled", "rejected", "failed_delivery"];
const RIDER_PHASE: OrderStatus[] = ["rider_assigned", "picked_up", "out_for_delivery", ...CLOSED];

/** Derive the parent order status from its seller sub-orders (pre-pickup phase). */
export function deriveFromSellers(order: Order): OrderStatus | null {
  const active = order.sellerOrders.filter((s) => s.status !== "rejected");
  if (active.length === 0) return "rejected";
  if (active.every((s) => s.status === "ready" || s.status === "handed_over")) return "ready_for_pickup";
  if (active.some((s) => s.status === "preparing" || s.status === "ready")) return "preparing";
  if (active.some((s) => s.status === "accepted")) return "merchant_accepted";
  return null;
}

export function advanceSellerOrder(
  db: DB,
  orderId: string,
  sellerOrderId: string,
  to: SellerOrderStatus,
  actor: Actor,
  at = nowIso(),
) {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new DomainError("not_found");
  if (CLOSED.includes(order.status)) throw new DomainError("order_closed");
  const so = order.sellerOrders.find((s) => s.id === sellerOrderId);
  if (!so) throw new DomainError("not_found");
  if (!SELLER_TRANSITIONS[so.status].includes(to)) throw new DomainError("bad_transition", `${so.status} → ${to}`);
  if (order.paymentStatus === "pending" && to !== "rejected")
    throw new DomainError("payment_pending", "Payment not yet verified");
  so.status = to;
  if (to === "rejected") {
    // return stock
    for (const it of so.items) {
      const v = db.products.find((p) => p.id === it.productId)?.variants.find((x) => x.id === it.variantId);
      if (v) v.stock += it.qty;
    }
  }
  if (!RIDER_PHASE.includes(order.status)) {
    const next = deriveFromSellers(order);
    if (next && next !== order.status) {
      pushStatus(order, next, actor.role, undefined, at);
      if (next === "rejected") refundIfPaid(db, order, "All sellers rejected", at);
      notify(db, order.customerId, "অর্ডার আপডেট", `${order.code}: ${next}`, `/orders/${order.id}`, at);
    }
  }
  audit(db, actor, `seller_order.${to}`, "order", order.code, at);
}

function refundIfPaid(db: DB, order: Order, reason: string, at = nowIso()) {
  const pay = db.payments.find((p) => p.orderId === order.id && p.status === "succeeded");
  if (pay && !db.refunds.some((r) => r.orderId === order.id)) {
    db.refunds.unshift({
      id: uid("ref"),
      paymentId: pay.id,
      orderId: order.id,
      amountMinor: pay.amountMinor,
      reason,
      status: "requested",
      createdAt: at,
    });
  }
}

type ManagedSeller = "merchants" | "farmers";
type SellerDraft = { id?: string; accountId: string; nameBn: string; nameEn: string; place: string; detail: string; phone: string; zoneIds: string[] };
export function requireSellerAdmin(db: DB, actor: Actor) {
  if (actor.role !== "SUPER_ADMIN" || !db.profiles.some(p => p.id === actor.userId && p.status === "active" && p.roles.includes("SUPER_ADMIN"))) throw new DomainError("forbidden");
}
export function saveManagedSeller(db: DB, kind: ManagedSeller, draft: SellerDraft, actor: Actor) {
  requireSellerAdmin(db, actor);
  const bn = draft.nameBn.trim(), en = draft.nameEn.trim() || bn, place = draft.place.trim(), detail = draft.detail.trim();
  if (bn.length < 2 || bn.length > 80 || en.length > 80 || !place || !detail || detail.length > 160) throw new DomainError("invalid_seller");
  const old = draft.id ? db[kind].find(s => s.id === draft.id) : undefined;
  if (draft.id && !old) throw new DomainError("not_found");
  const accountId = old ? ("ownerId" in old ? old.ownerId : old.userId) : draft.accountId;
  const account = db.profiles.find(p => p.id === accountId && p.status === "active");
  if (!account) throw new DomainError("invalid_account");
  const id = old?.id ?? uid(kind === "merchants" ? "shop" : "farm");
  const common = {nameBn:bn,nameEn:en};
  if (kind === "merchants") {
    const phone = draft.phone.trim().replace(/[০-৯]/g,d=>String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[\s()-]/g,"").replace(/^(?:\+?88)(?=01)/,"");
    const zoneIds = [...new Set(draft.zoneIds)];
    if (!db.markets.some(m=>m.id===place) || !/^01[3-9]\d{8}$/.test(phone) || !zoneIds.length || zoneIds.some(id => !db.zones.some(z=>z.id===id))) throw new DomainError("invalid_seller");
    const details={...common,marketId:place,zoneIds,phone,typeBn:detail,typeEn:detail};
    const row=db.merchants.find(m=>m.id===id);
    if (row) Object.assign(row,details);
    else db.merchants.push({id,slug:id,...details,hours:"",rating:0,ratingCount:0,descriptionBn:"",status:"pending",ownerId:accountId,logoColor:"#24583e"});
  } else {
    if (place.length > 80) throw new DomainError("invalid_seller");
    if (!old && db.farmers.some(f=>f.userId===accountId)) throw new DomainError("farmer_exists");
    const details={...common,villageBn:place,villageEn:place,cropsBn:detail};
    const row=db.farmers.find(f=>f.id===id);
    if (row) Object.assign(row,details);
    else db.farmers.push({id,slug:id,...details,userId:accountId,status:"pending"});
  }
  audit(db,actor,old ? "seller.updated" : "seller.created",kind,id);
  return id;
}
export function setManagedSellerStatus(db: DB, kind: ManagedSeller, id: string, status: "approved" | "suspended", actor: Actor) {
  requireSellerAdmin(db,actor);
  const seller=db[kind].find(m=>m.id===id);
  if (!seller) throw new DomainError("not_found");
  const account=db.profiles.find(p=>p.id===("ownerId" in seller?seller.ownerId:seller.userId));
  if (status==="approved") {
    if (!account || account.status!=="active") throw new DomainError("invalid_account");
    const role=kind==="merchants"?"MERCHANT":"FARMER";
    if (!account.roles.includes(role)) account.roles.push(role);
  }
  seller.status=status;
  audit(db,actor,`seller.${status}`,kind,id);
}
export function saveDeliveryPartner(db: DB, input: { id?: string; nameBn: string; nameEn?: string; phone: string; vehicleBn: string; zoneIds: string[] }, actor: Actor, at = nowIso()) {
  if (actor.role !== "SUPER_ADMIN" || !db.profiles.some((p) => p.id === actor.userId && p.status === "active" && p.roles.includes("SUPER_ADMIN"))) throw new DomainError("forbidden");
  const existing = input.id ? db.riders.find(r => r.id === input.id) : undefined;
  if (input.id && !existing) throw new DomainError("not_found");
  const nameBn = input.nameBn.trim(), nameEn = input.nameEn?.trim() || nameBn, vehicleBn = input.vehicleBn.trim();
  const normalize = (s: string) => s.replace(/[০-৯]/g, d => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[\s()-]/g, "").replace(/^(?:\+?88)(?=01)/, "");
  const phone = normalize(input.phone);
  const zoneIds = [...new Set(input.zoneIds)];
  if (nameBn.length < 2 || nameBn.length > 80 || nameEn.length > 80 || !vehicleBn || vehicleBn.length > 60 || !/^01[3-9]\d{8}$/.test(phone) || !zoneIds.length || zoneIds.some(id => !db.zones.some(z => z.id === id && (z.active || existing?.zoneIds.includes(id))))) throw new DomainError("invalid_rider");
  if (db.riders.some(r => r.id !== existing?.id && normalize(r.phone) === phone) || db.profiles.some(p => p.id !== existing?.userId && normalize(p.phone) === phone)) throw new DomainError("duplicate_rider_phone");
  const rider = { id: existing?.id ?? uid("rider"), userId: existing?.userId ?? uid("user"), nameBn, nameEn, vehicleBn, phone, zoneIds, online: existing?.online ?? false, status: existing?.status ?? ("active" as const) };
  if (existing) Object.assign(existing, rider);
  else db.riders.push(rider);
  const profile = db.profiles.find(p => p.id === rider.userId);
  if (profile) Object.assign(profile, { name: nameBn, phone });
  else db.profiles.push({id: rider.userId, name: nameBn, phone, roles:["DELIVERY_PARTNER"], countryCode:"BD", status:"active", createdAt:at});
  audit(db, actor, existing ? "rider.updated" : "rider.created", "rider", rider.id, at);
  return rider;
}

export function setDeliveryPartnerSuspended(db: DB, riderId: string, suspended: boolean, actor: Actor) {
  if (actor.role !== "SUPER_ADMIN" || !db.profiles.some((p) => p.id === actor.userId && p.status === "active" && p.roles.includes("SUPER_ADMIN"))) throw new DomainError("forbidden");
  const rider = db.riders.find(r => r.id === riderId);
  if (!rider) throw new DomainError("not_found");
  rider.status = suspended ? "suspended" : "active";
  if (suspended) rider.online = false;
  audit(db, actor, suspended ? "rider.suspended" : "rider.active", "rider", rider.id);
}

export function riderAccept(db: DB, orderId: string, riderId: string, actor: Actor, at = nowIso()) {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new DomainError("not_found");
  if (order.status !== "ready_for_pickup") throw new DomainError("not_ready");
  if (order.riderId) throw new DomainError("already_assigned");
  if (!db.riders.some(r => r.id === riderId && r.status === "active")) throw new DomainError("rider_unavailable");
  if (order.advanceDeliveryFeeMinor && order.sellerOrders.some((s) => s.status === "rejected")) throw new DomainError("partial_requires_review");
  order.riderId = riderId;
  pushStatus(order, "rider_assigned", actor.role, undefined, at);
  audit(db, actor, "delivery.accepted", "order", order.code, at);
}

const RIDER_NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  rider_assigned: "picked_up",
  picked_up: "out_for_delivery",
};

export function riderAdvance(db: DB, orderId: string, riderId: string, actor: Actor, at = nowIso()) {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new DomainError("not_found");
  if (order.riderId !== riderId) throw new DomainError("forbidden");
  const next = RIDER_NEXT[order.status];
  if (!next) throw new DomainError("bad_transition");
  if (next === "picked_up") order.sellerOrders.forEach((s) => s.status === "ready" && (s.status = "handed_over"));
  pushStatus(order, next, actor.role, undefined, at);
  notify(db, order.customerId, "ডেলিভারি আপডেট", `${order.code}: ${next}`, `/orders/${order.id}`, at);
  audit(db, actor, `delivery.${next}`, "order", order.code, at);
}

export function confirmDelivery(db: DB, orderId: string, riderId: string, otp: string, actor: Actor, at = nowIso()) {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new DomainError("not_found");
  if (order.riderId !== riderId) throw new DomainError("forbidden");
  if (order.status !== "out_for_delivery") throw new DomainError("bad_transition");
  if (otp.trim() !== order.deliveryOtp) throw new DomainError("otp_mismatch");
  order.deliveredAt = at;
  pushStatus(order, "delivered", actor.role, "OTP verified", at);
  if (order.paymentMethod === "cod") {
    order.paymentStatus = "cod_collected";
    const pay = db.payments.find((p) => p.orderId === order.id && p.method === "cod");
    if (pay) pay.status = "cod_collected";
  }
  notify(db, order.customerId, "ডেলিভারি সম্পন্ন", `${order.code} পৌঁছে গেছে।`, `/orders/${order.id}`, at);
  audit(db, actor, "delivery.delivered", "order", order.code, at);
}

export function failDelivery(db: DB, orderId: string, riderId: string, reason: string, actor: Actor) {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new DomainError("not_found");
  if (order.riderId !== riderId) throw new DomainError("forbidden");
  if (!["picked_up", "out_for_delivery"].includes(order.status)) throw new DomainError("bad_transition");
  order.failureReason = reason;
  pushStatus(order, "failed_delivery", actor.role, reason);
  refundIfPaid(db, order, `Failed delivery: ${reason}`);
  audit(db, actor, "delivery.failed", "order", order.code);
}

export function cancelOrder(db: DB, orderId: string, actor: Actor, reason = "") {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new DomainError("not_found");
  const cancellableByCustomer: OrderStatus[] = ["placed", "payment_confirmed", "cod_pending"];
  const isAdmin = actor.role === "ADMIN" || actor.role === "SUPER_ADMIN";
  if (CLOSED.includes(order.status)) throw new DomainError("order_closed");
  if (!isAdmin && !cancellableByCustomer.includes(order.status)) throw new DomainError("too_late");
  for (const so of order.sellerOrders)
    if (so.status !== "rejected")
      for (const it of so.items) {
        const v = db.products.find((p) => p.id === it.productId)?.variants.find((x) => x.id === it.variantId);
        if (v) v.stock += it.qty;
      }
  pushStatus(order, "cancelled", actor.role, reason);
  refundIfPaid(db, order, reason || "Cancelled");
  audit(db, actor, "order.cancelled", "order", order.code);
}

export function verifyPendingPayment(db: DB, orderId: string, success: boolean, actor: Actor) {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order || order.paymentStatus !== "pending") throw new DomainError("bad_state");
  const pay = db.payments.find((p) => p.orderId === orderId);
  order.paymentStatus = success ? "succeeded" : "failed";
  if (pay) pay.status = order.paymentStatus;
  if (success) pushStatus(order, "payment_confirmed", actor.role, "verified");
  else pushStatus(order, "cancelled", actor.role, "payment failed");
  audit(db, actor, success ? "payment.verified" : "payment.failed", "order", order.code);
}

export function decideRefund(db: DB, refundId: string, approve: boolean, actor: Actor) {
  const r = db.refunds.find((x) => x.id === refundId);
  if (!r || r.status !== "requested") throw new DomainError("bad_state");
  r.status = approve ? "approved" : "rejected";
  if (approve) {
    const pay = db.payments.find((p) => p.id === r.paymentId);
    if (pay) pay.status = "refunded";
    const order = db.orders.find((o) => o.id === r.orderId);
    if (order) order.paymentStatus = "refunded";
  }
  audit(db, actor, approve ? "refund.approved" : "refund.rejected", "refund", r.id);
}

export function reorderItems(db: DB, orderId: string): CartItem[] {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return [];
  const items: CartItem[] = [];
  for (const so of order.sellerOrders)
    for (const it of so.items) {
      const p = db.products.find((x) => x.id === it.productId && x.status === "active");
      const v = p?.variants.find((x) => x.id === it.variantId && x.stock > 0);
      if (p && v) items.push({ productId: p.id, variantId: v.id, qty: Math.min(it.qty, v.stock) });
    }
  return items;
}

export function addReview(db: DB, orderId: string, userId: string, userName: string, rating: number, comment: string) {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order || order.status !== "delivered" || order.customerId !== userId) throw new DomainError("forbidden");
  const r = Math.max(1, Math.min(5, Math.round(rating)));
  const productIds = new Set(order.sellerOrders.flatMap((s) => s.items.map((i) => i.productId)));
  for (const pid of productIds) {
    db.reviews.unshift({ id: uid("rev"), productId: pid, userId, userName, rating: r, comment: comment.slice(0, 500), createdAt: nowIso() });
    const p = db.products.find((x) => x.id === pid);
    if (p) {
      // rating is display-only (not money), stored with 1 decimal
      p.rating = Math.round(((p.rating * p.ratingCount + r) / (p.ratingCount + 1)) * 10) / 10;
      p.ratingCount += 1;
    }
  }
  order.reviewed = true;
}

// ---------------------------------------------------------------- Catalog

export function saveAdminUser(db: DB, input: {id?:string;name:string;phone:string}, actor: Actor) {
 requireSellerAdmin(db,actor);
 const old=input.id?db.profiles.find(p=>p.id===input.id):undefined;
 if(input.id&&(!old||old.roles.some(r=>r!=="CUSTOMER"&&r!=="EXPAT_CUSTOMER"))) throw new DomainError("forbidden");
 const phoneNorm=(s:string)=>s.replace(/[০-৯]/g,d=>String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[\s()-]/g,"").replace(/^(?:\+?88)(?=01)/,"");
 const name=input.name.trim(),phone=phoneNorm(input.phone);
 if(name.length<2||name.length>80||(!/^01[3-9]\d{8}$/.test(phone)&&!(old?.roles.includes("EXPAT_CUSTOMER")&&/^\+\d{8,15}$/.test(phone)))) throw new DomainError("invalid_user");
 if(db.profiles.some(p=>p.id!==old?.id&&phoneNorm(p.phone)===phone)) throw new DomainError("duplicate_user_phone");
 const id=old?.id??uid("user");
 if(old) Object.assign(old,{name,phone});
 else db.profiles.push({id,name,phone,roles:["CUSTOMER"],countryCode:"BD",status:"active",createdAt:nowIso()});
 audit(db,actor,old?"user.updated":"user.created","profile",id);
}
export function setAdminUserBlocked(db: DB,id:string,blocked:boolean,actor:Actor) {
 requireSellerAdmin(db,actor);
 const p=db.profiles.find(x=>x.id===id);
 if(!p||p.roles.includes("SUPER_ADMIN")) throw new DomainError("forbidden");
 p.status=blocked?"blocked":"active";
 audit(db,actor,`user.${p.status}`,"profile",id);
}
export function saveAdminZone(db:DB,input:{id?:string;nameBn:string;nameEn:string;feeMinor:number},actor:Actor) {
 requireSellerAdmin(db,actor);
 const old=input.id?db.zones.find(x=>x.id===input.id):undefined;
 if(input.id&&!old) throw new DomainError("not_found");
 const nameBn=input.nameBn.trim(),nameEn=input.nameEn.trim(),feeMinor=input.feeMinor;
 if(nameBn.length<2||nameEn.length<2||nameBn.length>80||nameEn.length>80||!Number.isSafeInteger(feeMinor)||feeMinor<0) throw new DomainError("invalid_zone");
 const id=old?.id??uid("zone");
 if(old) Object.assign(old,{nameBn,nameEn,feeMinor});else db.zones.push({id,nameBn,nameEn,feeMinor,etaBn:"একই দিনে",etaEn:"Same day",active:true});
 audit(db,actor,old?"zone.updated":"zone.created","zone",id);
}
export function setAdminZoneActive(db:DB,id:string,active:boolean,actor:Actor) {
 requireSellerAdmin(db,actor);
 const z=db.zones.find(x=>x.id===id);
 if(!z) throw new DomainError("not_found");
 z.active=active;audit(db,actor,active?"zone.enabled":"zone.disabled","zone",id);
}
export function saveAdminFamilyPromo(db:DB,promo:NonNullable<DB["settings"]["familyPromo"]>,actor:Actor) {
 requireSellerAdmin(db,actor);
 const [a,b,c]=promo.minimums;
 if(![a,b,c,promo.step2Minor,promo.step3Minor,promo.couponPercent,promo.couponCapMinor].every(n=>Number.isSafeInteger(n)&&n>0)||a>b||b>c||promo.step2Minor>b||promo.step3Minor>c||promo.couponPercent>90) throw new DomainError("invalid_family_promo");
 db.settings.familyPromo={...promo,minimums:[a,b,c]};
 audit(db,actor,"family_offer.updated","settings","familyPromo");
}
export function saveAdminPackage(db: DB, input: {id?:string;nameBn:string;nameEn:string;descriptionBn:string;descriptionEn:string;items:import("../types").PackageItem[]}, actor:Actor) {
 requireSellerAdmin(db,actor);
 const old=input.id?db.packages.find(p=>p.id===input.id):undefined;
 if(input.id&&!old) throw new DomainError("not_found");
 const nameBn=input.nameBn.trim(),nameEn=input.nameEn.trim(),descriptionBn=input.descriptionBn.trim(),descriptionEn=input.descriptionEn.trim();
 if(nameBn.length<2||nameEn.length<2||nameBn.length>80||nameEn.length>80||descriptionBn.length>240||descriptionEn.length>240||!input.items.length||input.items.length>30) throw new DomainError("invalid_package");
 const seen=new Set<string>();
 for(const item of input.items) {
   const p=db.products.find(x=>x.id===item.productId);
   if(!p||!p.variants.some(v=>v.id===item.variantId)||!Number.isInteger(item.qty)||item.qty<1||item.qty>20||seen.has(item.variantId)) throw new DomainError("invalid_package_item");
   seen.add(item.variantId);
 }
 const id=old?.id??uid("pkg"), value={nameBn,nameEn,descriptionBn,descriptionEn,items:input.items.map(i=>({...i}))};
 if(old) Object.assign(old,value);else db.packages.push({id,slug:id,...value,customizable:true,hidden:true});
 audit(db,actor,old?"package.updated":"package.created","package",id);
}
export function setAdminPackageHidden(db:DB,id:string,hidden:boolean,actor:Actor) {
 requireSellerAdmin(db,actor);
 const p=db.packages.find(x=>x.id===id);
 if(!p) throw new DomainError("not_found");
 if(!hidden && p.items.some(i=>{const item=db.products.find(x=>x.id===i.productId);return !item||item.status!=="active"||!sellerCanSell(db,item)||!item.variants.some(v=>v.id===i.variantId);} )) throw new DomainError("invalid_package_item");
 p.hidden=hidden;audit(db,actor,hidden?"package.hidden":"package.shown","package",id);
}
export function saveAdminCoupon(db: DB, input: {code:string;kind:"percent"|"flat";value:number;minOrderMinor:number;expiresAt:string}, actor: Actor, original = "") {
 requireSellerAdmin(db,actor);
 const code=input.code.trim().toUpperCase();
 const old=original ? db.coupons.find(c=>c.code===original) : undefined;
 if(original && (!old || original!==code)) throw new DomainError("not_found");
 if(!/^[A-Z0-9]{3,16}$/.test(code) || code==="PROBASHI10" || !Number.isSafeInteger(input.value) || input.value<1 || (input.kind==="percent" && input.value>90) || !Number.isSafeInteger(input.minOrderMinor) || input.minOrderMinor<0 || !/^\d{4}-\d{2}-\d{2}T23:59:59Z$/.test(input.expiresAt) || !Number.isFinite(Date.parse(input.expiresAt))) throw new DomainError("invalid_coupon");
 if(old) Object.assign(old,{kind:input.kind,value:input.value,minOrderMinor:input.minOrderMinor,expiresAt:input.expiresAt});
 else { if(db.coupons.some(c=>c.code===code)) throw new DomainError("duplicate_coupon"); db.coupons.push({...input,code,active:true,usageLimit:1000,used:0}); }
 audit(db,actor,old?"coupon.updated":"coupon.created","coupon",code);
}
export function setAdminCouponActive(db: DB, code: string, active: boolean, actor: Actor) {
 requireSellerAdmin(db,actor);
 const coupon=db.coupons.find(c=>c.code===code);
 if(!coupon) throw new DomainError("not_found");
 coupon.active=active; audit(db,actor,active?"coupon.enabled":"coupon.disabled","coupon",code);
}
export function saveAdminBanner(db: DB, input: {id?:string;titleBn:string;titleEn:string;subtitleBn:string;href:string}, actor: Actor) {
 requireSellerAdmin(db,actor);
 const row=input.id ? db.banners.find(b=>b.id===input.id) : undefined;
 if(input.id&&!row) throw new DomainError("not_found");
 const titleBn=input.titleBn.trim(),titleEn=input.titleEn.trim(),subtitleBn=input.subtitleBn.trim(),href=input.href.trim();
 if(titleBn.length<3||titleEn.length<3||titleBn.length>100||titleEn.length>100||subtitleBn.length>200||!/^\/(?!\/)[a-z0-9/?&=#_%.-]*$/i.test(href)||/%(?:2f|5c|0a|0d)/i.test(href)) throw new DomainError("invalid_banner");
 const id=row?.id??uid("banner");
 if(row) Object.assign(row,{titleBn,titleEn,subtitleBn,href});
 else db.banners.push({id,titleBn,titleEn,subtitleBn,href,active:false});
 audit(db,actor,row?"banner.updated":"banner.created","banner",id);
}
export function setAdminBannerActive(db: DB, id: string, active: boolean, actor: Actor) {
 requireSellerAdmin(db,actor);
 const row=db.banners.find(b=>b.id===id);
 if(!row) throw new DomainError("not_found");
 row.active=active; audit(db,actor,active?"banner.shown":"banner.hidden","banner",id);
}
export function saveAdminProduct(db: DB, product: Product, actor: Actor) {
  requireSellerAdmin(db,actor);
  if (!db.categories.some(c=>c.id===product.categoryId && !c.regulated) || (product.status==="active" && !sellerCanSell(db,product))) throw new DomainError("invalid_catalog");
  upsertProduct(db,product,actor);
}
export function saveAdminCategory(db: DB, id: string, nameBn: string, nameEn: string, actor: Actor) {
  requireSellerAdmin(db,actor);
  const bn=nameBn.trim(), en=nameEn.trim(), slug=en.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  if(bn.length<2 || en.length<2 || bn.length>80 || en.length>80 || !slug) throw new DomainError("invalid_category");
  const old=id ? db.categories.find(c=>c.id===id) : undefined;
  if(id&&!old) throw new DomainError("not_found");
  if(old){old.nameBn=bn;old.nameEn=en;}
  else {
    if(db.categories.some(c=>c.slug===slug)) throw new DomainError("duplicate_category");
    id=uid("cat"); db.categories.push({id,slug,nameBn:bn,nameEn:en,icon:"shopping-basket"});
  }
  audit(db,actor,old?"category.updated":"category.created","category",id);
}
export function removeAdminCategory(db: DB, id: string, actor: Actor) {
  requireSellerAdmin(db,actor);
  const category=db.categories.find(c=>c.id===id);
  if(!category || category.regulated || !id.startsWith("cat_") || db.products.some(p=>p.categoryId===id)) throw new DomainError("category_in_use");
  db.categories=db.categories.filter(c=>c.id!==id);
  audit(db,actor,"category.removed","category",id);
}
export function upsertProduct(db: DB, product: Product, actor: Actor) {
  const i = db.products.findIndex((p) => p.id === product.id);
  if (i >= 0) db.products[i] = product;
  else db.products.unshift(product);
  audit(db, actor, i >= 0 ? "product.updated" : "product.created", "product", product.slug);
}

export function deleteProduct(db: DB, productId: string, actor: Actor) {
  const p = db.products.find((x) => x.id === productId);
  db.products = db.products.filter((x) => x.id !== productId);
  audit(db, actor, "product.deleted", "product", p?.slug ?? productId);
}

export function upsertRecipient(db: DB, r: Recipient) {
  const i = db.recipients.findIndex((x) => x.id === r.id);
  if (r.isDefault) db.recipients.forEach((x) => x.ownerId === r.ownerId && (x.isDefault = false));
  if (i >= 0) db.recipients[i] = r;
  else db.recipients.push(r);
}

export function deleteRecipient(db: DB, id: string, ownerId: string) {
  db.recipients = db.recipients.filter((r) => !(r.id === id && r.ownerId === ownerId));
}

// ---------------------------------------------------------------- Reporting helpers

export function sellerOrdersFor(db: DB, sellerType: "merchant" | "farmer", sellerId: string) {
  return db.orders.flatMap((o) =>
    o.sellerOrders.filter((s) => s.sellerType === sellerType && s.sellerId === sellerId).map((so) => ({ order: o, so })),
  );
}

export function platformRevenue(db: DB) {
  const delivered = db.orders.filter((o) => o.status === "delivered");
  const commission = delivered.reduce(
    (s, o) => s + o.sellerOrders.filter((x) => x.status !== "rejected").reduce((a, x) => a + x.commissionMinor, 0),
    0,
  );
  const serviceFees = delivered.reduce((s, o) => s + o.serviceFeeMinor, 0);
  const deliveryMargin = delivered.reduce((s, o) => s + Math.max(0, o.deliveryFeeMinor - db.settings.riderFeeMinor), 0);
  const gmv = db.orders
    .filter((o) => !["cancelled", "rejected"].includes(o.status))
    .reduce((s, o) => s + o.subtotalMinor, 0);
  return { commission, serviceFees, deliveryMargin, total: commission + serviceFees + deliveryMargin, gmv };
}

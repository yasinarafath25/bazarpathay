
import { describe, expect, it } from "vitest";
import { createSeed } from "@/lib/seed";
import { computeTotals, EXPAT_COUPON } from "@/lib/pricing";
import { placeOrder } from "@/lib/db/ops";
import type { Order } from "@/lib/types";

function fixture() {
  const db = createSeed();
  db.orders = [];
  const p = db.products.find(p => p.id === "p1")!;
  const v = p.variants.find(v => v.id === "p1v1")!;
  const recipient = db.recipients.find(r => r.ownerId === "u-x1")!;
  const items = [{productId:p.id, variantId:v.id, qty:1}];
  const opts = { customerId: recipient.ownerId, isExpat: true };
  const total = (value: number, couponCode?: string) => {
    v.priceMinor = value;
    return computeTotals(db, items, { ...opts, couponCode });
  };
  const submit = (key: string, couponCode?: string, simulatedOutcome: "success" | "failed" = "success") => {
    return placeOrder(db, { ...opts, items, recipient, buyerCountry:"IQ", scheduledDate:"2026-12-05", slot:"", paymentMethod:"card_intl", idempotencyKey:key, couponCode, simulatedOutcome });
  };
  const mark = (status: Order["status"], paymentStatus: Order["paymentStatus"] = "succeeded") => {
    db.orders.push({ customerId:opts.customerId, isExpat:true, status, paymentStatus } as Order);
  };
  return { db, total, submit, mark, opts, items };
}

describe("family grocery rewards", () => {
  it("shows the shortfall and waives 3% at exactly Tk 1,000", () => {
    const x = fixture();
    expect(x.total(99999).familyOffer?.remaining).toBe(1);
    expect(x.total(100000, EXPAT_COUPON)).toMatchObject({ serviceFeeMinor:0, serviceFeeWaiverMinor:3000, discountMinor:0, couponApplied:false, familyOfferStep:1 });
  });
  it("moves through successful delivery stages, choosing the greatest saving", () => {
    const x = fixture();
    x.mark("cancelled");
    x.mark("delivered","refunded");
    expect(x.total(100000).familyOfferStep).toBe(1);
    x.mark("delivered");
    expect(x.total(135000).familyOffer?.remaining).toBe(15000);
    expect(x.total(150000,EXPAT_COUPON)).toMatchObject({ discountMinor:5000, familyOfferStep:2, couponApplied:false });
    expect(x.total(400000,EXPAT_COUPON)).toMatchObject({discountMinor:8000,couponApplied:true});
    expect(x.total(400000,EXPAT_COUPON).familyOfferStep).toBeUndefined();
    x.mark("delivered");
    expect(x.total(499999).familyOffer?.remaining).toBe(1);
    expect(x.total(500000,EXPAT_COUPON)).toMatchObject({ discountMinor:20000, familyOfferStep:3, couponApplied:false });
    x.mark("delivered");
    expect(x.total(600000, " "+EXPAT_COUPON+" ")).toMatchObject({discountMinor:10000,couponApplied:true});
    expect(x.total(600000).familyOffer).toBeUndefined();
  });
  it("reserves a reward on the open order without reusing it, and releases on cancellation", () => {
    const x = fixture();
    x.total(100000);
    expect(x.submit("failure", undefined, "failed").ok).toBe(false);
    expect(x.total(100000).familyOfferStep).toBe(1);
    const order = x.submit("first",EXPAT_COUPON);
    expect(order.ok && order.order).toMatchObject({familyOfferStep:1,serviceFeeWaiverMinor:3000,serviceFeeMinor:0});
    expect(order.ok && order.order.couponCode).toBeUndefined();
    expect(x.submit("first",EXPAT_COUPON)).toEqual(order);
    expect(x.total(100000,EXPAT_COUPON)).toMatchObject({familyOffer:{pending:true},couponApplied:true,discountMinor:2000});
    x.db.orders[0].status = "cancelled";
    expect(x.total(100000).familyOfferStep).toBe(1);
  });
  it("keeps the new coupon expat-only and retires the old demo code", () => {
    const x = fixture();
    x.total(500000);
    expect(computeTotals(x.db,x.items,{couponCode:EXPAT_COUPON}).couponError).toBe("expat_only");
    expect(x.total(500000,"PROBASHI10").couponError).toBe("inactive");
    expect(x.submit("coupon",EXPAT_COUPON).ok).toBe(true);
  });
});

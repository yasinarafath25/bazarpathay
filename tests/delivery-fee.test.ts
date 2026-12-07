import { describe, expect, it } from "vitest";
import { createSeed } from "@/lib/seed";
import { confirmDelivery, failDelivery, placeOrder, setAdvanceDeliveryFee } from "@/lib/db/ops";
describe("per-customer delivery fee rules", () => {
  function setup() {
    const db = createSeed();
    const userId = "u-c1";
    const recipient = db.recipients.find(r => r.ownerId === userId)!;
    const product = db.products.find(p => p.variants.some(v => v.stock > 0))!;
    const variant = product.variants.find(v => v.stock > 0)!;
    const superId = db.profiles.find(p => p.roles.includes("SUPER_ADMIN"))!.id;
    const boss = {role: "SUPER_ADMIN" as const, name: "boss", userId: superId};
    const rider = {role: "DELIVERY_PARTNER" as const, name: "rider"};
    const input = { customerId: userId, items: [{productId: product.id, variantId: variant.id, qty: 1}], isExpat:false, buyerCountry:"BD", recipient, scheduledDate:"2026-12-05", slot:"morning", paymentMethod:"cod" as const, idempotencyKey:"advance-demo" };
    return {db, boss, rider, input, userId, variant};
  }
  it("restricts writes to a valid super admin and audits changes", () => {
    const {db, boss, userId} = setup();
    expect(() => setAdvanceDeliveryFee(db,userId,true,{...boss, role:"ADMIN"})).toThrow();
    expect(() => setAdvanceDeliveryFee(db,userId,true,{...boss, userId})).toThrow();
    setAdvanceDeliveryFee(db,userId,true,boss);
    expect(db.profiles.find(p=>p.id===userId)?.advanceDeliveryFee).toBe(true);
    expect(db.audit.some(a=>a.action==="user.delivery_fee_advance_enabled")).toBe(true);
  });
  it("blocks pending/failed deposits without reserving stock and records a successful split once", () => {
    const {db,boss,rider,input,userId,variant}=setup();
    setAdvanceDeliveryFee(db,userId,true,boss);
    const initial=variant.stock;
    expect(placeOrder(db,{...input,simulatedOutcome:"pending"})).toEqual({ok:false,code:"delivery_fee_unconfirmed"});
    expect(placeOrder(db,{...input,simulatedOutcome:"failed"})).toEqual({ok:false,code:"delivery_fee_unconfirmed"});
    expect(variant.stock).toBe(initial);
    const r=placeOrder(db,{...input,simulatedOutcome:"success"});
    if(!r.ok) throw new Error(r.code);
    const o=r.order;
    expect(o.advanceDeliveryFeeMinor).toBeGreaterThan(0);
    const pays=db.payments.filter(p=>p.orderId===o.id);
    expect(pays).toHaveLength(2);
    expect(pays.reduce((sum,p)=>sum+p.amountMinor,0)).toBe(o.totalMinor);
    setAdvanceDeliveryFee(db,userId,false,boss);
    expect(placeOrder(db,input)).toEqual(r);
    o.status="out_for_delivery";o.riderId="d1";
    confirmDelivery(db,o.id,"d1",o.deliveryOtp,rider);
    expect(pays.find(p=>p.method==="cod")?.status).toBe("cod_collected");
    expect(pays.find(p=>p.method==="bkash")?.status).toBe("succeeded");
    const next=placeOrder(db,{...input,idempotencyKey:"normal"});
    expect(next.ok && next.order.advanceDeliveryFeeMinor).toBeUndefined();
  });
  it("sends only the paid fee for refund review on failed delivery", () => {
    const {db,boss,rider,input,userId}=setup();
    setAdvanceDeliveryFee(db,userId,true,boss);
    const r=placeOrder(db,{...input,simulatedOutcome:"success"});
    if(!r.ok) throw new Error(r.code);
    r.order.riderId="d1";r.order.status="out_for_delivery";
    failDelivery(db,r.order.id,"d1","Recipient unavailable",rider);
    expect(db.refunds.find(x=>x.orderId===r.order.id)).toMatchObject({status:"requested",amountMinor:r.order.advanceDeliveryFeeMinor});
  });
});


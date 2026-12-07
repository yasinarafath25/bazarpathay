/**
 * Mandatory end-to-end demo scenario (PRD §10 / master prompt §28), executed against the same
 * data-access functions the UI calls. Every step reads and writes one shared DB object.
 */
import { describe, expect, it } from "vitest";
import { createSeed } from "@/lib/seed";
import { advanceSellerOrder, confirmDelivery, placeOrder, riderAccept, riderAdvance, DomainError, platformRevenue } from "@/lib/db/ops";
import { estimateForeign } from "@/lib/money";

describe("expat → merchant → delivery → customer → admin", () => {
  it("runs the full flow on shared order data", () => {
    const db = createSeed();
    // 1-2. expat customer in Iraq
    const expat = db.profiles.find((p) => p.id === "u-x1")!;
    expect(expat.roles).toContain("EXPAT_CUSTOMER");
    const iraq = db.countries.find((c) => c.code === "IQ")!;
    // 3-4. browse + add to cart (two sellers: grocery m1, fish m3)
    const rice = db.products.find((p) => p.slug === "miniket-rice")!;
    const fish = db.products.find((p) => p.slug === "rui-fish")!;
    const items = [
      { productId: rice.id, variantId: rice.variants[0].id, qty: 2 },
      { productId: fish.id, variantId: fish.variants[0].id, qty: 1 },
    ];
    expect(estimateForeign(rice.variants[0].priceMinor, iraq.bdtPerUnitMinor)).toMatch(/^\d[\d,]*\.\d{2}$/);
    // 5. recipient in Karimganj
    const recipient = db.recipients.find((r) => r.ownerId === expat.id && r.isDefault)!;
    // 6. simulated card payment
    const stockBefore = rice.variants[0].stock;
    const res = placeOrder(db, {
      customerId: expat.id, items, isExpat: true, buyerCountry: "IQ", recipient,
      scheduledDate: "2026-12-05", slot: "সকাল", message: "মা, ভালো থেকো", paymentMethod: "card_intl",
      simulatedOutcome: "success", idempotencyKey: "scenario-1",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const order = res.order;
    // 7. confirmation
    expect(order.status).toBe("payment_confirmed");
    expect(order.paymentStatus).toBe("succeeded");
    expect(order.sellerOrders).toHaveLength(2);
    expect(order.serviceFeeMinor).toBeGreaterThan(0);
    expect(order.totalMinor).toBe(order.subtotalMinor - order.discountMinor + order.deliveryFeeMinor + order.serviceFeeMinor);
    expect(db.products.find((p) => p.id === rice.id)!.variants[0].stock).toBe(stockBefore - 2);
    // idempotent re-submit returns same order
    const again = placeOrder(db, { customerId: expat.id, items, isExpat: true, buyerCountry: "IQ", recipient, scheduledDate: "2026-12-05", slot: "", paymentMethod: "card_intl", idempotencyKey: "scenario-1" });
    expect(again.ok && again.order.id).toBe(order.id);

    // 8-9. merchants accept and prepare
    const merchant = { role: "MERCHANT" as const, name: "m" };
    const [a, b] = db.orders[0].sellerOrders;
    advanceSellerOrder(db, order.id, a.id, "accepted", merchant);
    expect(db.orders[0].status).toBe("merchant_accepted");
    advanceSellerOrder(db, order.id, a.id, "preparing", merchant);
    advanceSellerOrder(db, order.id, a.id, "ready", merchant);
    expect(db.orders[0].status).toBe("preparing"); // other seller not ready yet
    advanceSellerOrder(db, order.id, b.id, "accepted", merchant);
    advanceSellerOrder(db, order.id, b.id, "preparing", merchant);
    advanceSellerOrder(db, order.id, b.id, "ready", merchant);
    expect(db.orders[0].status).toBe("ready_for_pickup");

    // 10-11. delivery partner
    const rider = { role: "DELIVERY_PARTNER" as const, name: "d1" };
    riderAccept(db, order.id, "d1", rider);
    riderAdvance(db, order.id, "d1", rider);
    expect(db.orders[0].status).toBe("picked_up");
    riderAdvance(db, order.id, "d1", rider);
    expect(db.orders[0].status).toBe("out_for_delivery");
    expect(() => confirmDelivery(db, order.id, "d1", "0000", rider)).toThrow(DomainError);
    confirmDelivery(db, order.id, "d1", db.orders[0].deliveryOtp, rider);

    // 12-13. customer sees delivered with full history
    const seen = db.orders.find((o) => o.id === order.id)!;
    expect(seen.status).toBe("delivered");
    expect(seen.history.map((h) => h.status)).toEqual([
      "placed", "payment_confirmed", "merchant_accepted", "preparing", "ready_for_pickup", "rider_assigned", "picked_up", "out_for_delivery", "delivered",
    ]);
    // 14. admin verifies transaction + revenue
    const pay = db.payments.find((p) => p.orderId === order.id)!;
    expect(pay.status).toBe("succeeded");
    expect(pay.amountMinor).toBe(order.totalMinor);
    expect(platformRevenue(db).commission).toBeGreaterThan(0);
    expect(db.audit.some((x) => x.entityId === order.code && x.action === "delivery.delivered")).toBe(true);
  });

  it("failed payment does not create an order", () => {
    const db = createSeed();
    const n = db.orders.length;
    const r = db.recipients[0];
    const res = placeOrder(db, { customerId: "u-x1", items: [{ productId: "p1", variantId: "p1v1", qty: 1 }], isExpat: true, buyerCountry: "IQ", recipient: r, scheduledDate: "2026-12-05", slot: "", paymentMethod: "card_intl", simulatedOutcome: "failed", idempotencyKey: "f1" });
    expect(res.ok).toBe(false);
    expect(db.orders.length).toBe(n);
  });
});

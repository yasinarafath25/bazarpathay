import { expect, it } from "vitest";
import { createSeed } from "@/lib/seed";
import { computeTotals, packagePrice, toOrderItems } from "@/lib/pricing";
import { placeOrder } from "@/lib/db/ops";

it("charges an actual package-only offer and snapshots the same unit prices", () => {
  const db = createSeed();
  const product = db.products.find((p) => p.slug === "pound-cake")!;
  const variant = product.variants[0];
  const item = { productId: product.id, variantId: variant.id, qty: 1 };
  const discount = { ...item, packageOffer: true };
  expect(variant.priceMinor).toBe(15000);
  expect(packagePrice(product, variant)).toBe(10000);
  const totals = computeTotals(db, [item, discount], { zoneId: "z1" });
  expect(totals.subtotalMinor).toBe(25000);
  expect(toOrderItems(totals.lines).map((p) => p.unitPriceMinor)).toEqual([15000, 10000]);
  const recipient = db.recipients[0];
  const result = placeOrder(db, {
    customerId: recipient.ownerId, items: [item, discount], isExpat: false, buyerCountry: "BD",
    recipient, scheduledDate: "2026-12-10", slot: "morning", paymentMethod: "cod", idempotencyKey: "test-package-offer"
  });
  if (!result.ok) throw new Error(result.code);
  expect(result.order.subtotalMinor).toBe(25000);
  expect(db.payments.find((p) => p.orderId === result.order.id)?.amountMinor).toBe(result.order.totalMinor);
});

it("checks combined stock when a variant appears both with and without a package offer", () => {
  const db = createSeed();
  const product = db.products[0];
  const variant = product.variants[0];
  variant.stock = 1;
  const item = { productId: product.id, variantId: variant.id, qty: 1 };
  const recipient = db.recipients[0];
  const result = placeOrder(db, {
    customerId: recipient.ownerId, items: [item, { ...item, packageOffer: true }], isExpat: false, buyerCountry: "BD",
    recipient, scheduledDate: "2026-12-10", slot: "morning", paymentMethod: "cod", idempotencyKey: "test-package-offer-stock"
  });
  expect(result).toEqual({ ok: false, code: "out_of_stock" });
  expect(variant.stock).toBe(1);
});
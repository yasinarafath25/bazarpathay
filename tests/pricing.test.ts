import { describe, expect, it } from "vitest";
import { applyBp, formatBDT, toBnDigits } from "@/lib/money";
import { computeTotals } from "@/lib/pricing";
import { createSeed } from "@/lib/seed";

describe("money", () => {
  it("formats BDT with lakh grouping and Bengali digits", () => {
    expect(formatBDT(12345600, "en")).toBe("৳1,23,456");
    expect(formatBDT(39550, "bn")).toBe("৳" + toBnDigits("395.50"));
  });
  it("applies basis points with integer rounding", () => {
    expect(applyBp(10000, 800)).toBe(800);
    expect(applyBp(333, 300)).toBe(10);
  });
});

describe("cart totals", () => {
  const db = createSeed();
  const items = [{ productId: "p1", variantId: "p1v1", qty: 2 }]; // 2 × ৳395
  it("adds zone delivery fee below threshold", () => {
    const t = computeTotals(db, items, { zoneId: "z2" });
    expect(t.subtotalMinor).toBe(79000);
    expect(t.deliveryFeeMinor).toBe(5000);
    expect(t.totalMinor).toBe(84000);
  });
  it("flat coupon with min order", () => {
    const t = computeTotals(db, items, { zoneId: "z1", couponCode: "welcome50" });
    expect(t.discountMinor).toBe(5000);
  });
  it("rejects expired/exhausted coupon", () => {
    expect(computeTotals(db, items, { couponCode: "FRESH5" }).couponError).toBeDefined();
  });
});

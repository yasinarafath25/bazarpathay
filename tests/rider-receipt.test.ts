import { describe, expect, it } from "vitest";
import { riderCanReadReceipt } from "@/lib/rider-receipt";

describe("rider receipt visibility", () => {
  it("shows an assigned receipt only to its own rider", () => {
    expect(riderCanReadReceipt("DELIVERY_PARTNER", "d1", { riderId: "d1" })).toBe(true);
    expect(riderCanReadReceipt("DELIVERY_PARTNER", "d2", { riderId: "d1" })).toBe(false);
    expect(riderCanReadReceipt("DELIVERY_PARTNER", "d1", {})).toBe(false);
    expect(riderCanReadReceipt("CUSTOMER", "d1", { riderId: "d1" })).toBe(false);
  });
});

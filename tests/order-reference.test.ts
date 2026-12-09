import { expect, test } from "vitest";
import { normalizeOrderReference, packetCode } from "../src/lib/order-reference";
import type { Order, SellerOrder } from "../src/lib/types";

test("packet numbers are distinct and preserve position even when a seller rejects", () => {
  const order: Pick<Order, "code" | "sellerOrders"> = {
    code: "KB-10004",
    sellerOrders: [{ id: "rice", status: "rejected" }, { id: "fish", status: "ready" }] as SellerOrder[],
  };
  expect(packetCode(order, "rice")).toBe("KB-10004-1");
  expect(packetCode(order, "fish")).toBe("KB-10004-2");
  expect(packetCode(order, "missing")).toBe("");
});

test("order lookup accepts Bengali digits, different casing and surrounding spaces", () => {
  expect(normalizeOrderReference("  kb-১০০০৪-২ ")).toBe(normalizeOrderReference("KB-10004-2"));
});

import type { Order } from "./types";

// Seller order order is fixed at checkout; use the same packet number in every view.
export function packetCode(order: Pick<Order, "code" | "sellerOrders">, sellerOrderId: string): string {
  const index = order.sellerOrders.findIndex((sellerOrder) => sellerOrder.id === sellerOrderId);
  return index < 0 ? "" : `${order.code}-${index + 1}`;
}

export function normalizeOrderReference(value: string): string {
  return value.trim().toLowerCase().replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
}

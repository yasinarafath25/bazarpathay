import type { Order, Role } from "./types";

/** UI gate for the local demo. Production must enforce the assignment on the server. */
export function riderCanReadReceipt(role: Role, riderId: string, order: Pick<Order, "riderId">): boolean {
  return role === "DELIVERY_PARTNER" && Boolean(riderId) && order.riderId === riderId;
}

"use client";

import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { sellerOrdersFor } from "@/lib/db/ops";
import { normalizeOrderReference, packetCode } from "@/lib/order-reference";
import { EmptyState, Input, Tabs } from "@/components/ui";
import { SellerOrderCard } from "@/components/dashboard/seller-order-card";

export function SellerOrdersView({ sellerType, sellerId, big }: { sellerType: "merchant" | "farmer"; sellerId: string; big?: boolean }) {
  const { t } = useT();
  const db = useStore((s) => s.db);
  const [tab, setTab] = useState<"new" | "active" | "done">("new");
  const [query, setQuery] = useState("");
  const search = normalizeOrderReference(query);
  const rows = sellerOrdersFor(db, sellerType, sellerId);
  const closedOrder = (s: string) => ["cancelled", "rejected", "failed_delivery", "delivered"].includes(s);
  const groups = {
    new: rows.filter((r) => r.so.status === "pending" && !closedOrder(r.order.status)),
    active: rows.filter((r) => ["accepted", "preparing", "ready"].includes(r.so.status) && !closedOrder(r.order.status)),
    done: rows.filter((r) => closedOrder(r.order.status) || ["handed_over", "rejected"].includes(r.so.status)),
  };
  const list = search ? rows.filter(({ order, so }) =>
    [order.code, packetCode(order, so.id)].some((code) => normalizeOrderReference(code).includes(search)),
  ) : groups[tab];
  return (
    <div>
      <Input type="search" className="mb-3" aria-label={t("অর্ডার বা প্যাকেট কোড খুঁজুন", "Search by order or packet code")} placeholder={t("অর্ডার বা প্যাকেট কোড (যেমন KB-10001-1)", "Order or packet code (e.g. KB-10001-1)")} value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="mb-3 text-sm text-ink/60">{search ? t("সব স্ট্যাটাসে খোঁজা হচ্ছে।", "Searching all statuses.") : t("এই তালিকায় শুধু আপনার দোকানের পণ্য দেখা যায়।", "Only items from your shop are shown here.")}</p>
      {!search && <Tabs value={tab} onChange={setTab} className="mb-4" items={[
        { value: "new", label: t("নতুন", "New"), count: groups.new.length },
        { value: "active", label: t("প্রস্তুত হচ্ছে", "In progress"), count: groups.active.length },
        { value: "done", label: t("ইতিহাস", "History"), count: groups.done.length },
      ]} />}
      {list.length ? <div className="grid gap-3 xl:grid-cols-2">{list.map((r) => <SellerOrderCard key={r.so.id} order={r.order} so={r.so} big={big} />)}</div> : <EmptyState icon={<ClipboardList />} title={search ? t("এই কোডে আপনার দোকানের অর্ডার নেই", "No order for your shop matches this code") : t("এই তালিকায় কোনো অর্ডার নেই", "No orders here")} />}
    </div>
  );
}


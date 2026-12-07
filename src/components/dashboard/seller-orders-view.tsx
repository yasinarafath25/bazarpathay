"use client";

import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { sellerOrdersFor } from "@/lib/db/ops";
import { EmptyState, Tabs } from "@/components/ui";
import { SellerOrderCard } from "@/components/dashboard/seller-order-card";

export function SellerOrdersView({ sellerType, sellerId, big }: { sellerType: "merchant" | "farmer"; sellerId: string; big?: boolean }) {
  const { t } = useT();
  const db = useStore((s) => s.db);
  const [tab, setTab] = useState<"new" | "active" | "done">("new");
  const rows = sellerOrdersFor(db, sellerType, sellerId);
  const closedOrder = (s: string) => ["cancelled", "rejected", "failed_delivery", "delivered"].includes(s);
  const groups = {
    new: rows.filter((r) => r.so.status === "pending" && !closedOrder(r.order.status)),
    active: rows.filter((r) => ["accepted", "preparing", "ready"].includes(r.so.status) && !closedOrder(r.order.status)),
    done: rows.filter((r) => closedOrder(r.order.status) || ["handed_over", "rejected"].includes(r.so.status)),
  };
  const list = groups[tab];
  return (
    <div>
      <Tabs value={tab} onChange={setTab} className="mb-4" items={[
        { value: "new", label: t("নতুন", "New"), count: groups.new.length },
        { value: "active", label: t("প্রস্তুত হচ্ছে", "In progress"), count: groups.active.length },
        { value: "done", label: t("ইতিহাস", "History"), count: groups.done.length },
      ]} />
      {list.length ? <div className="grid gap-3 xl:grid-cols-2">{list.map((r) => <SellerOrderCard key={r.so.id} order={r.order} so={r.so} big={big} />)}</div> : <EmptyState icon={<ClipboardList />} title={t("এই তালিকায় কোনো অর্ডার নেই", "No orders here")} />}
    </div>
  );
}


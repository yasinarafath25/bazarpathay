"use client";

import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { PageTitle } from "@/components/layout/dashboard-shell";
import { SellerOrdersView } from "@/components/dashboard/seller-orders-view";

export default function MerchantOrders() {
  const { t } = useT();
  const mid = useStore((s) => s.session.activeMerchantId);
  return (
    <div>
      <PageTitle title={t("অর্ডার ব্যবস্থাপনা", "Order management")} subtitle={t("গ্রহণ → প্রস্তুত → পিকআপের জন্য প্রস্তুত", "Accept → Prepare → Ready for pickup")} />
      <SellerOrdersView sellerType="merchant" sellerId={mid} />
    </div>
  );
}

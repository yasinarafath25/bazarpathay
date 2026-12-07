"use client";

import { toast } from "sonner";
import { useActor, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { audit } from "@/lib/db/ops";
import type { SupportTicket } from "@/lib/types";
import { Badge, Card, EmptyState, Select } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";

export default function AdminSupport() {
  const { t, date } = useT();
  const db = useStore((s) => s.db);
  const mutate = useStore((s) => s.mutate);
  const actor = useActor();
  const label = { open: t("খোলা", "Open"), in_progress: t("চলমান", "In progress"), resolved: t("সমাধান", "Resolved") };
  return (
    <div>
      <PageTitle title={t("সাপোর্ট টিকিট", "Support tickets")} />
      {db.tickets.length === 0 ? <EmptyState title={t("কোনো টিকিট নেই", "No tickets")} /> : (
        <div className="space-y-3">
          {db.tickets.map((tk) => (
            <Card key={tk.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-semibold">{tk.subject} <Badge tone={tk.status === "resolved" ? "green" : tk.status === "open" ? "gold" : "blue"}>{label[tk.status]}</Badge></div>
                <p className="mt-1 text-ink/75">{tk.message}</p>
                <p className="mt-1 text-xs text-ink/55">{tk.userName} · {date(tk.createdAt)} {tk.orderCode && `· ${tk.orderCode}`}</p>
              </div>
              <Select aria-label={t("স্ট্যাটাস", "Status")} className="h-10 w-40" value={tk.status} onChange={(e) => { const s = e.target.value as SupportTicket["status"]; mutate((d) => { d.tickets.find((x) => x.id === tk.id)!.status = s; audit(d, actor, `ticket.${s}`, "ticket", tk.id); }); toast.success(t("আপডেট হয়েছে", "Updated")); }}>
                <option value="open">{label.open}</option><option value="in_progress">{label.in_progress}</option><option value="resolved">{label.resolved}</option>
              </Select>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

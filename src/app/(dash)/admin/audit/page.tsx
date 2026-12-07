"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { ROLE_LABEL, useT } from "@/lib/i18n";
import { Card, Input } from "@/components/ui";
import { PageTitle } from "@/components/layout/dashboard-shell";

export default function AdminAudit() {
  const { t, lang, date } = useT();
  const logs = useStore((s) => s.db.audit);
  const [q, setQ] = useState("");
  const list = logs.filter((l) => `${l.action} ${l.entityId} ${l.actorName}`.toLowerCase().includes(q.toLowerCase())).slice(0, 200);
  return (
    <div>
      <PageTitle title={t("অডিট লগ", "Audit log")} subtitle={t("পরিবর্তনযোগ্য নয় এমন কার্যক্রমের রেকর্ড (প্রোডাকশনে append-only টেবিল)", "Record of actions (append-only table in production)")} />
      <Input aria-label={t("খুঁজুন", "Search")} className="mb-4" placeholder={t("অ্যাকশন, অর্ডার নম্বর…", "Action, order no…")} value={q} onChange={(e) => setQ(e.target.value)} />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="text-left text-ink/60"><tr><th className="p-3">{t("সময়", "Time")}</th><th className="p-3">{t("কে", "Actor")}</th><th className="p-3">{t("অ্যাকশন", "Action")}</th><th className="p-3">{t("বিষয়", "Entity")}</th></tr></thead>
          <tbody>
            {list.map((l) => (
              <tr key={l.id} className="border-t border-border">
                <td className="whitespace-nowrap p-3 text-ink/60">{date(l.at, true)}</td>
                <td className="p-3">{ROLE_LABEL[l.actorRole]?.[lang === "bn" ? 0 : 1]} <span className="text-ink/50">({l.actorName})</span></td>
                <td className="p-3 font-mono text-xs">{l.action}</td>
                <td className="p-3">{l.entity}: {l.entityId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

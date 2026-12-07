"use client";

import { Check, Circle, XCircle } from "lucide-react";
import { ORDER_STATUS_LABEL, ROLE_LABEL, useT } from "@/lib/i18n";
import type { Order, OrderStatus } from "@/lib/types";
import { Badge, cn } from "@/components/ui";

const FLOW: OrderStatus[] = [
  "placed",
  "payment_confirmed",
  "merchant_accepted",
  "preparing",
  "ready_for_pickup",
  "rider_assigned",
  "picked_up",
  "out_for_delivery",
  "delivered",
];

export function statusTone(s: OrderStatus): "green" | "gold" | "gray" | "red" | "blue" {
  if (s === "delivered") return "green";
  if (["cancelled", "rejected", "failed_delivery"].includes(s)) return "red";
  if (["rider_assigned", "picked_up", "out_for_delivery"].includes(s)) return "blue";
  if (["placed", "cod_pending"].includes(s)) return "gold";
  return "gray";
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { lang } = useT();
  return <Badge tone={statusTone(status)}>{ORDER_STATUS_LABEL[status][lang === "bn" ? 0 : 1]}</Badge>;
}

export function OrderTimeline({ order }: { order: Order }) {
  const { lang, date } = useT();
  const L = lang === "bn" ? 0 : 1;
  const reached = new Map(order.history.map((h) => [h.status === "cod_pending" ? "payment_confirmed" : h.status, h]));
  const terminal = ["cancelled", "rejected", "failed_delivery"].includes(order.status);
  const steps = FLOW.filter((s) => !terminal || reached.has(s));
  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const h = reached.get(s);
        const done = !!h;
        const label = s === "payment_confirmed" && order.paymentMethod === "cod" ? ORDER_STATUS_LABEL.cod_pending[L] : ORDER_STATUS_LABEL[s][L];
        return (
          <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 && <span className={cn("absolute left-[13px] top-7 h-[calc(100%-20px)] w-0.5", done ? "bg-secondary" : "bg-border")} />}
            <span className={cn("z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full", done ? "bg-secondary text-white" : "border-2 border-border bg-white text-ink/30")}>
              {done ? <Check className="h-4 w-4" /> : <Circle className="h-2.5 w-2.5" />}
            </span>
            <div className="pt-0.5">
              <div className={cn("text-sm font-medium", !done && "text-ink/45")}>{label}</div>
              {h && (
                <div className="text-xs text-ink/55">
                  {date(h.at, true)} · {ROLE_LABEL[h.byRole]?.[L] ?? h.byRole}
                </div>
              )}
            </div>
          </li>
        );
      })}
      {terminal && (
        <li className="flex gap-3">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#B3261E] text-white"><XCircle className="h-4 w-4" /></span>
          <div className="pt-0.5">
            <div className="text-sm font-semibold text-[#8C1D18]">{ORDER_STATUS_LABEL[order.status][L]}</div>
            <div className="text-xs text-ink/55">{order.history.at(-1)?.note}</div>
          </div>
        </li>
      )}
    </ol>
  );
}

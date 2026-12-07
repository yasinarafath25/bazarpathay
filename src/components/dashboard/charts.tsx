"use client";

// Single-series charts only (one brand hue): the series is named by the chart title, so no legend.
// Thin bars with 4px rounded data-ends, recessive grid, hover tooltip on every mark.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useT } from "@/lib/i18n";
import { Card } from "@/components/ui";

export interface Point {
  label: string;
  value: number; // already in display units (e.g. taka) — computed from integer minor units
}

export function BarCard({ title, subtitle, data, format, horizontal }: { title: string; subtitle?: string; data: Point[]; format: (v: number) => string; horizontal?: boolean }) {
  const { t } = useT();
  return (
    <Card className="p-4">
      <h3 className="font-semibold">{title}</h3>
      {subtitle && <p className="text-xs text-ink/55">{subtitle}</p>}
      <div className="mt-3 h-56" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${format(d.value)}`).join(", ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 4, right: 8, left: horizontal ? 8 : 0, bottom: 0 }} barCategoryGap={horizontal ? 6 : "18%"}>
            <CartesianGrid stroke="#E3E7DD" strokeDasharray="0" vertical={horizontal} horizontal={!horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" tickFormatter={format} tick={{ fill: "#20372B99", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" width={120} interval={0} tick={{ fill: "#20372B", fontSize: 12 }} axisLine={false} tickLine={false} />
              </>
            ) : (
              <>
                <XAxis dataKey="label" tick={{ fill: "#20372B99", fontSize: 11 }} axisLine={{ stroke: "#E3E7DD" }} tickLine={false} interval="preserveStartEnd" />
                <YAxis tickFormatter={format} width={64} tick={{ fill: "#20372B99", fontSize: 11 }} axisLine={false} tickLine={false} />
              </>
            )}
            <Tooltip
              cursor={{ fill: "#174D360D" }}
              formatter={(v) => [format(Number(v)), title]}
              contentStyle={{ borderRadius: 12, border: "1px solid #E3E7DD", fontSize: 13 }}
            />
            <Bar dataKey="value" fill="#397A53" radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-xs text-ink/60">
        <summary className="cursor-pointer">{t("টেবিল আকারে দেখুন", "View as table")}</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-border"><td className="py-1">{d.label}</td><td className="py-1 text-right">{format(d.value)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  );
}

/** Group values by day for the last `days` days ending at `end`. Values are summed in minor units then converted. */
export function byDay<T>(rows: T[], getDate: (r: T) => string, getMinor: (r: T) => number, days: number, end: Date, lang: "bn" | "en"): Point[] {
  const buckets = new Map<string, number>();
  const out: { key: string; label: string }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, 0);
    out.push({ key, label: d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" }) });
  }
  for (const r of rows) {
    const k = getDate(r).slice(0, 10);
    if (buckets.has(k)) buckets.set(k, buckets.get(k)! + getMinor(r));
  }
  return out.map((o) => ({ label: o.label, value: Math.round(buckets.get(o.key)! / 100) }));
}

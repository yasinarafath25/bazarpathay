"use client";

import { estimateForeign } from "@/lib/money";
import { useStore, isExpatRole } from "@/lib/store";
import { useT } from "@/lib/i18n";
import type { Minor } from "@/lib/types";

/** Shows an estimated foreign-currency amount for expat users. Clearly labelled as a demo rate. */
export function ForeignEstimate({ minor, force, compact }: { minor: Minor; force?: boolean; compact?: boolean }) {
  const { t } = useT();
  const role = useStore((s) => s.session.role);
  const code = useStore((s) => s.session.expatCountry);
  const country = useStore((s) => s.db.countries.find((c) => c.code === code));
  if (!country || country.code === "BD" || (!force && !isExpatRole(role))) return null;
  if (compact)
    return (
      <span className="block text-[11px] text-ink/55" title={t("আনুমানিক, ডেমো রেট", "estimate, demo rate")}>
        ≈ {country.currency} {estimateForeign(minor, country.bdtPerUnitMinor)}*
      </span>
    );
  return (
    <span className="text-xs text-ink/60">
      ≈ {country.currency} {estimateForeign(minor, country.bdtPerUnitMinor)}{" "}
      <span className="whitespace-nowrap">({t("আনুমানিক, ডেমো রেট", "estimate, demo rate")})</span>
    </span>
  );
}

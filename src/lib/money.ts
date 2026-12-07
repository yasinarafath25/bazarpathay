import type { Lang, Minor } from "./types";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBnDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

export function num(n: number | string, lang: Lang): string {
  return lang === "bn" ? toBnDigits(n) : String(n);
}

/** Taka from whole number — for seed authoring only. */
export const tk = (taka: number): Minor => Math.round(taka * 100);

/** Groups an integer string with South-Asian (lakh) grouping: 12,34,567 */
function groupIndian(intStr: string): string {
  if (intStr.length <= 3) return intStr;
  const last3 = intStr.slice(-3);
  const rest = intStr.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

/** Format integer poisha as BDT. Uses integer math only. */
export function formatBDT(minor: Minor, lang: Lang = "bn"): string {
  const neg = minor < 0;
  const abs = Math.abs(Math.trunc(minor));
  const taka = Math.floor(abs / 100);
  const poisha = abs % 100;
  let s = groupIndian(String(taka));
  if (poisha) s += "." + String(poisha).padStart(2, "0");
  s = lang === "bn" ? toBnDigits(s) : s;
  return `${neg ? "-" : ""}৳${s}`;
}

/** Percentage of an amount in basis points, rounded half-up, integer only. */
export function applyBp(minor: Minor, bp: number): Minor {
  return Math.floor((minor * bp + 5000) / 10000);
}

/**
 * Estimated foreign amount (demo rate). Returns a display string with 2 decimals.
 * bdtPerUnitMinor = poisha per 1 foreign unit. Result cents = minor*100 / rate.
 */
export function estimateForeign(minor: Minor, bdtPerUnitMinor: Minor): string {
  const cents = Math.round((minor * 100) / bdtPerUnitMinor);
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, "0");
  return `${whole.toLocaleString("en-US")}.${frac}`;
}

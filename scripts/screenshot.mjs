// Usage: node scripts/screenshot.mjs http://localhost:3000 out-dir /path1 /path2 ...
// Captures each route at mobile (360), tablet (768) and desktop (1280) widths and reports console errors.
import { chromium } from "playwright-core";
import fs from "node:fs";

const [base, out, ...paths] = process.argv.slice(2);
const sizes = (process.env.SIZES ?? "360,768,1280").split(",").map(Number);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let errors = 0;
for (const w of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 780 : 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { errors++; console.log(`[pageerror ${w}]`, e.message); });
  page.on("console", (m) => m.type() === "error" && (errors++, console.log(`[console ${w}]`, m.text().slice(0, 300))));
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const name = `${w}${p === "/" ? "_home" : p.replace(/[/?=&]+/g, "_")}.png`;
    await page.screenshot({ path: `${out}/${name}`, fullPage: process.env.FULL === "1" });
  }
  await ctx.close();
}
await browser.close();
console.log(errors ? `${errors} errors` : "no console errors");

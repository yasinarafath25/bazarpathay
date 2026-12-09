// UI-level run of the mandatory 14-step scenario (master prompt §28) in a real browser.
// Usage: start the app (npm run build && npm start), then: BASE=http://localhost:3000 node scripts/e2e-scenario.mjs
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = process.env.OUT ?? "e2e-shots";
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const step = async (n, msg, fn) => { await fn(); console.log(`✓ ${n}. ${msg}`); await page.screenshot({ path: `${OUT}/${String(n).padStart(2, "0")}.png` }); };
const role = async (value, path) => { await page.selectOption("#role-switch", value); await page.waitForURL(`**${path}`); await page.waitForTimeout(300); };
import fs from "node:fs";
fs.mkdirSync(OUT, { recursive: true });

await page.goto(BASE + "/");
await page.evaluate(() => localStorage.clear());
await page.reload();
let code = "";

await step(1, "switch to expatriate mode", () => role("EXPAT_CUSTOMER", "/expat"));
await step(2, "select Iraq", async () => { await page.getByRole("radio", { name: /ইরাক/ }).click(); await page.getByText(/1 IQD ≈/).waitFor(); });
await step(3, "browse grocery products", async () => { await page.goto(BASE + "/categories/rice-dal"); await page.getByText("মিনিকেট চাল").first().waitFor(); });
await step(4, "add products to cart", async () => {
  await page.getByRole("button", { name: /কার্টে যোগ করুন: মিনিকেট চাল/ }).click();
  await page.goto(BASE + "/products/rui-fish");
  await page.getByRole("button", { name: "কার্টে যোগ করুন", exact: true }).click();
  await page.goto(BASE + "/cart");
  await page.getByText("রুই মাছ").waitFor();
});
await step(5, "select a family recipient in Karimganj", async () => {
  await page.getByRole("link", { name: "চেকআউট করুন" }).click();
  await page.waitForURL("**/checkout");
  await page.getByText("আমেনা খাতুন").click();
  await page.getByLabel(/পরিবারের জন্য বার্তা/).fill("মা, ভালো থেকো।");
});
await step(6, "complete simulated payment", async () => {
  await page.getByRole("button", { name: /পেমেন্ট করুন/ }).click();
  await page.waitForURL("**/order-success**");
});
await step(7, "receive order confirmation", async () => {
  await page.getByRole("heading", { name: "অর্ডার সফল হয়েছে!" }).waitFor();
  code = (await page.locator("strong").filter({ hasText: /^KB-/ }).first().textContent()).trim();
  console.log("   order", code);
});
await step(8, "switch to merchant dashboard", async () => { await role("MERCHANT", "/merchant"); await page.goto(BASE + "/merchant/orders"); });
const packetCodes = new Map();
await step(9, "find each seller packet by code, then accept and prepare", async () => {
  for (const shop of ["m1", "m3"]) {
    await page.selectOption("#shop-switch", shop);
    const search = page.getByRole("searchbox", { name: "অর্ডার বা প্যাকেট কোড খুঁজুন" });
    await search.fill(code);
    const packet = (await page.locator("bdi").filter({ hasText: new RegExp("^" + code + "-[0-9]+$") }).innerText()).trim();
    packetCodes.set(shop, packet);
    await search.fill(packet.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]));
    await page.getByText(packet, { exact: true }).waitFor();
    const hiddenItem = shop === "m1" ? "রুই মাছ" : "মিনিকেট চাল";
    const visibleItem = shop === "m1" ? "মিনিকেট চাল" : "রুই মাছ";
    await page.getByRole("listitem").filter({ hasText: visibleItem }).waitFor();
    if (await page.getByRole("listitem").filter({ hasText: hiddenItem }).count()) throw new Error("Shop can see another shop's item");
    await search.clear();
    const card = page.locator("div.rounded-2xl", { hasText: code }).filter({ has: page.getByRole("button", { name: "গ্রহণ করুন" }) }).first();
    await card.getByRole("button", { name: "গ্রহণ করুন" }).click();
    await page.getByRole("tab", { name: /প্রস্তুত হচ্ছে/ }).click();
    const c2 = page.locator("div.rounded-2xl", { hasText: code }).filter({ has: page.getByRole("button", { name: "প্রস্তুত শুরু করুন" }) }).first();
    await c2.getByRole("button", { name: "প্রস্তুত শুরু করুন" }).click();
    const c3 = page.locator("div.rounded-2xl", { hasText: code }).filter({ has: page.getByRole("button", { name: "পিকআপের জন্য প্রস্তুত" }) }).first();
    await c3.getByRole("button", { name: "পিকআপের জন্য প্রস্তুত" }).click();
    await page.getByRole("tab", { name: /নতুন/ }).click();
  }
});
await step(10, "switch to delivery dashboard", () => role("DELIVERY_PARTNER", "/delivery"));
let otp = "";
await step(11, "accept, pick up, go out, confirm with OTP", async () => {
  const card = () => page.locator("div.rounded-2xl", { hasText: code }).last();
  await card().getByRole("button", { name: "কাজ গ্রহণ করুন" }).click();
  await page.getByRole("tab", { name: /আমার চলমান/ }).click();
  if (new Set(packetCodes.values()).size !== 2) throw new Error("Expected distinct seller packet codes");
  for (const packet of packetCodes.values()) await card().getByText(packet, { exact: true }).waitFor();
  await card().getByRole("button", { name: "পিকআপ সম্পন্ন" }).click();
  await card().getByRole("button", { name: "ডেলিভারির পথে" }).click();
  otp = await page.evaluate((c) => JSON.parse(localStorage.getItem("karimganj-bazar-demo")).state.db.orders.find((o) => o.code === c).deliveryOtp, code);
  await card().getByPlaceholder(/ওটিপি/).fill(otp);
  await card().getByRole("button", { name: "ডেলিভারি নিশ্চিত" }).click();
  await page.getByText("ডেলিভারি সম্পন্ন!").waitFor();
});
await step(12, "switch back to the customer account", () => role("EXPAT_CUSTOMER", "/expat"));
await step(13, "view the completed delivery", async () => {
  await page.goto(BASE + "/orders");
  await page.getByRole("link", { name: code }).click();
  await page.getByRole("heading", { name: /ডেলিভারি সম্পন্ন হয়েছে/ }).waitFor();
});
await step(14, "admin verifies the transaction", async () => {
  await role("SUPER_ADMIN", "/admin");
  await page.goto(BASE + "/admin/payments");
  await page.getByText(`SIM-CARD_INTL-${code}`).waitFor();
  await page.goto(BASE + "/admin/orders");
  await page.getByRole("textbox", { name: "খুঁজুন" }).fill(packetCodes.get("m1"));
  await page.getByRole("button", { name: code }).click();
  for (const packet of packetCodes.values()) await page.getByRole("dialog").getByText(packet, { exact: true }).waitFor();
  await page.getByRole("dialog").getByText("ডেলিভারি সম্পন্ন").first().waitFor();
});

await step(15, "place and cancel a new demo order; keep it in history", async () => {
  await role("EXPAT_CUSTOMER", "/expat");
  await page.goto(BASE + "/products/rui-fish");
  await page.getByRole("button", { name: "কার্টে যোগ করুন", exact: true }).click();
  await page.goto(BASE + "/checkout");
  await page.getByText("আমেনা খাতুন").click();
  await page.getByRole("button", { name: /পেমেন্ট করুন/ }).click();
  await page.waitForURL("**/order-success**");
  const cancelledCode = (await page.locator("strong").filter({ hasText: /^KB-/ }).first().textContent()).trim();
  await page.getByRole("link", { name: "অর্ডার ট্র্যাক করুন" }).click();
  await page.getByRole("button", { name: "অর্ডার বাতিল", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "বাতিল করুন", exact: true }).click();
  await page.goto(BASE + "/orders");
  await page.getByRole("tab", { name: /সম্পন্ন\/বাতিল/ }).click();
  await page.getByRole("link", { name: cancelledCode }).waitFor();
});

await browser.close();
if (errors.length) { console.error("Page errors:", errors); process.exit(1); }
console.log("Scenario passed on shared order data:", code);

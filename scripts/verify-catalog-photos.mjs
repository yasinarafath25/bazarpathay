import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { strict as assert } from "node:assert";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url));
const seed = read("src/lib/seed.ts").toString();
const products = [...seed.matchAll(/^\s*\["([a-z0-9-]+)", "[^"]+", "[^"]+", "c-[^"]+"/gm)].map((m) => m[1]);
const categories = [...seed.matchAll(/^\s*\{ id: "c-[^"]+", slug: "([^"]+)", nameBn:/gm)].map((m) => "cat-" + m[1]);
const photos = JSON.parse(read("src/lib/catalog-photos.json"));
const credits = read("public/photo-credits.html").toString();
assert(products.length > 0 && categories.length > 0);
assert.deepEqual(Object.keys(photos).sort(), [...products, ...categories].sort());
const hashes = new Set();
for (const [key, entry] of Object.entries(photos)) {
  assert.equal(entry.src, `/catalog/${key}.webp`);
  assert(["photo", "generated"].includes(entry.kind));
  const image = read("public" + entry.src);
  assert(image.length > 1000 && image.subarray(0, 4).toString() === "RIFF" && image.subarray(8, 12).toString() === "WEBP", key);
  const digest = createHash("sha256").update(image).digest("hex");
  assert(!hashes.has(digest), "reused photo: " + key);
  hashes.add(digest);
}
const photoCount = Object.values(photos).filter((x) => x.kind === "photo").length;
assert.equal([...credits.matchAll(/resized \/ WebP/g)].length, photoCount);
console.log(`${products.length} products + ${categories.length} categories: ${photoCount} sourced photos, ${hashes.size - photoCount} generated visuals, no reused files.`);

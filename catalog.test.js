import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gallery } from "./catalog.js";
import { products } from "./products.js";
import { caseOption } from "./us-prices.js";

test("Each inquiry SKU keeps its own cover and at least two locally hosted views", () => {
  assert.deepEqual(
    Object.keys(gallery).sort(),
    products.map((p) => p.id).sort(),
  );
  const covers = new Set();
  const referenced = new Set();
  const dir = new URL("./public/images/catalog/", import.meta.url);
  for (const product of products) {
    const whole = caseOption(product);
    const views = gallery[whole.productId ?? whole.id];
    assert.ok(views.length >= 2, product.id);
    assert.ok(views[0].caption.includes("正面"));
    assert.ok(!covers.has(views[0].file));
    covers.add(views[0].file);
    assert.equal(new Set(views.map((p) => p.file)).size, views.length);
    for (const { file, caption, credit } of views) {
      assert.match(file, /^[a-z0-9-]+\.(jpg|webp|png)$/);
      assert.ok(caption && credit);
      const data = readFileSync(new URL(file, dir));
      const type = file.endsWith("jpg")
        ? data[0] === 255 && data[1] === 216
        : file.endsWith("webp")
          ? data.toString("ascii", 8, 12) === "WEBP"
          : data.toString("ascii", 1, 4) === "PNG";
      assert.ok(type && data.length > 1000, file);
      referenced.add(file);
    }
  }
  assert.deepEqual([...referenced].sort(), readdirSync(dir).sort());
  assert.ok(!JSON.stringify(gallery).includes("https:"));
});

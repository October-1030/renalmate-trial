import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { products, families, itemLabel } from "./products.js";
import { labels } from "./inquiry-store.mjs";

function checkImage(name) {
  const file = readFileSync(new URL("./public/images/" + name, import.meta.url));
  assert.equal(file.toString("ascii", 8, 12), "WEBP", name);
}

test("Every variant has a local package photo and an unambiguous inquiry label", () => {
  assert.equal(new Set(products.map((item) => item.image)).size, products.length);
  assert.equal(labels.size, products.length);
  assert.equal(new Set(labels.values()).size, products.length);
  for (const item of products) {
    checkImage(item.image);
    assert.equal(labels.get(item.id), itemLabel(item));
    assert.ok(itemLabel(item).includes(item.flavor));
    assert.ok(itemLabel(item).includes(item.pack));
    assert.equal(new URL(item.url).protocol, "https:");
    if (item.labelUrl) assert.equal(new URL(item.labelUrl).protocol, "https:");
  }
  for (const group of families) {
    assert.equal(new Set(group.map((item) => item.flavor)).size, group.length);
    assert.ok(group.every((item) => item.group === group[0].group));
  }
});

test("Previous inquiry IDs still refer to the same flavors", () => {
  assert.match(labels.get("nepro"), /香草味.*237 mL/);
  assert.match(labels.get("novasource"), /香草味.*237 mL/);
  assert.match(labels.get("prosource"), /原味.*30 mL/);
});

test("Supplement amounts stay separate from liquid intake metrics", () => {
  for (const item of products) {
    if (item.kind === "vitamin") {
      assert.equal(item.fluid, undefined);
      const names = new Set(item.vitamins.map(([name]) => name));
      assert.equal(names.size, item.vitamins.length);
      assert.ok(item.highlights.every((name) => names.has(name)));
      for (const [, value, unit] of item.vitamins) {
        assert.ok(Number.isFinite(value) && value > 0);
        assert.ok(["mg", "μg"].includes(unit));
      }
    } else {
      assert.equal(item.vitamins, undefined);
      assert.ok(item.fluid > 0 && item.pack.includes(item.fluid + " mL"));
      for (const key of ["protein", "calories", "sodium", "phosphorus", "potassium", "carbs"]) {
        assert.ok(Number.isFinite(item[key]) && item[key] >= 0, item.id + " " + key);
      }
    }
  }
});

test("Mason 1860-100 retains its NIH label and per-tablet quantities", () => {
  const item = products.find((p) => p.id === "mason-renal");
  assert.equal(item.upc, "311845186010");
  assert.equal(item.sku, "1860-100");
  assert.equal(item.pack, "100 片 / 瓶");
  checkImage(item.labelImage);
  assert.equal(item.vitamins.length, 15);
  const amounts = new Map(item.vitamins.map(([name, v, u]) => [name, v + " " + u]));
  assert.equal(amounts.get("α-硫辛酸"), "50 mg");
  assert.equal(amounts.get("铁"), "8 mg");
  assert.equal(amounts.get("维生素 D₃"), "25 μg");
  assert.equal(amounts.get("叶酸"), "800 μg");
});

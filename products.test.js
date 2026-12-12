import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { products, families, itemLabel } from "./products.js";
import { cartEstimate, caseOption, inquiryItems, inquirySummary, lineCents, usPrice, isLoose } from "./us-prices.js";
import { labels } from "./inquiry-store.mjs";

function checkImage(name) {
  const file = readFileSync(new URL("./public/images/" + name, import.meta.url));
  assert.equal(file.toString("ascii", 8, 12), "WEBP", name);
}

test("Every variant has a local package photo and an unambiguous inquiry label", () => {
  assert.equal(new Set(products.map((item) => item.image)).size, products.length);
  assert.equal(labels.size, inquiryItems.length);
  assert.equal(new Set(labels.values()).size, inquiryItems.length);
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

test("Each retail offer names a US source and has a price for the exact package", () => {
  for (const item of products) {
    const { units, cents, source, store } = usPrice(item);
    assert.ok(Number.isSafeInteger(cents) && cents > 0);
    assert.ok(Number.isSafeInteger(units) && units > 0);
    assert.equal(new URL(source).protocol, "https:");
    assert.ok(store);
    assert.equal(lineCents(item, units), cents);
    const option = caseOption(item);
    assert.equal(labels.get(option.id), itemLabel(option));
    assert.equal(lineCents(option, 2), 2 * cents);
    if (item.vitamins) {
      assert.equal(units, 1);
      assert.equal(option.packUnit, "瓶");
    } else {
      assert.equal(option.packUnit, "箱");
      assert.ok(option.pack.includes(units + " " + item.packUnit));
      assert.ok(isLoose(item));
      assert.ok(!isLoose(option));
    }
  }
});

test("An old single carton stays distinct from a new case, including in downloads", () => {
  const cart = { nepro: 1, "nepro-case-24": 2, "mason-renal": 1 };
  const estimate = cartEstimate(cart);
  assert.equal(estimate.subtotal, 460 + 22086 + 1522);
  assert.equal(estimate.lines.length, 3);
  assert.equal(estimate.loose, true);
  const summary = inquirySummary(cart, "");
  assert.match(summary, /237 mL × 24 盒 \/ 箱.*2 箱/);
  assert.match(summary, /237 mL \/ 盒.*1 盒/);
  assert.ok(summary.includes("US$240.68"));
  assert.ok(summary.includes("美国直邮费待确认"));
  assert.ok(summary.includes("Thrifty White"));
  assert.ok(summary.includes("G&L Medical Supplies"));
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

import test from "node:test";
import assert from "node:assert/strict";
import { products } from "./products.js";
import {
  cartEstimate,
  caseOption,
  deliveryEstimate,
  deliveryText,
  inquirySummary,
  itemDelivery,
  usPrice,
} from "./us-prices.js";
const quote = (cart, weights, region) =>
  deliveryEstimate(cartEstimate(cart).lines, weights, region);
const full = (id) => caseOption(products.find((p) => p.id === id));
test("A-line duty-inclusive delivery uses fractional pounds for all retail packs", () => {
  const expected = {
    nepro: [7088, 18131],
    "nepro-berry": [7128, 17328],
    "nepro-pecan": [7160, 17360],
    novasource: [7243, 19738],
    "novasource-strawberry": [7248, 18743],
    "novasource-cafe": [7248, 20943],
    "kate-renal": [3840, 10948],
    prosource: [4373, 21393],
    "mason-renal": [480, 2002],
    "dialyvite-800": [480, 1525],
    renaplex: [null, null],
  };
  for (const product of products) {
    const result = itemDelivery(full(product.id));
    assert.deepEqual(
      [result.fee, result.total],
      expected[product.id],
      product.id,
    );
    if (result.total !== null)
      assert.equal(result.total, result.fee + usPrice(product).cents);
  }
});
test("Only one minimum per parcel; loose units use unrounded proportional weight", () => {
  assert.equal(quote({ "mason-renal": 4 }).total, 6568);
  assert.equal(quote({ "mason-renal": 5 }).fee, 492);
  assert.equal(quote({ "mason-renal": 1, "dialyvite-800": 1 }).fee, 480);
  assert.equal(quote({ nepro: 1 }).fee, 480);
  assert.equal(quote({ nepro: 24 }).fee, 7088);
  assert.equal(quote({ nepro: 1 }, { nepro: "1.073" }).fee, 515);
});
test("Additional packing and measurements change the charge once at parcel level", () => {
  const cart = { "nepro-case-24": 2, "mason-renal": 1 };
  assert.equal(quote(cart).fee, 14274);
  assert.equal(quote(cart).total, 37882);
  const extra = { extra: "1.5" };
  const result = quote(cart, extra, "中国大陆");
  assert.equal(result.total, 38602);
  assert.equal(result.fee, 14994);
  const summary = inquirySummary(cart, "中国大陆", extra);
  for (const segment of [
    "US$149.94",
    "US$386.02",
    "US$4.80",
    "1 磅起",
    "含关税和到家派送",
    "代购费每单另报",
  ])
    assert.ok(summary.includes(segment));
  assert.equal(summary.includes("未计运费"), false);
});
test("Missing weights, invalid input and other destinations never get a partial total", () => {
  const cart = { renaplex: 1, "mason-renal": 1 };
  for (const [weights, destination] of [
    [{}, ""],
    [{ renaplex: "1", extra: "-1" }, "中国大陆"],
    [{ renaplex: "0.3" }, "美国"],
  ]) {
    const result = quote(cart, weights, destination);
    assert.equal(result.fee, null);
    assert.equal(result.total, null);
    assert.ok(!deliveryText(result).total.includes("$"));
  }
  const result = quote(cart, { renaplex: "0.3" }, "中国");
  assert.equal(result.total, 2902);
  assert.equal(quote({}).total, null);
  assert.match(inquirySummary(cart, "美国"), /其他地区另询/);
});

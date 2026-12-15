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
test("A-line delivery prices one retail pack plus one pound of outer packaging", () => {
  const expected = {
    nepro: [7568, 18611],
    "nepro-berry": [7608, 17808],
    "nepro-pecan": [7640, 17840],
    novasource: [7723, 20218],
    "novasource-strawberry": [7728, 19223],
    "novasource-cafe": [7728, 21423],
    "kate-renal": [4320, 11428],
    prosource: [4853, 21873],
    "mason-renal": [578, 2100],
    "dialyvite-800": [542, 1587],
    renaplex: [null, null],
  };
  for (const product of products) {
    const pack = full(product.id);
    const result = itemDelivery(pack);
    assert.deepEqual(result, quote({ [pack.id]: 1 }), product.id);
    assert.deepEqual(
      [result.fee, result.total],
      expected[product.id],
      product.id,
    );
    if (result.total !== null)
      assert.equal(result.total, result.fee + usPrice(product).cents);
  }
});
test("Small parcels apply the one-pound minimum after adding the selected packing", () => {
  const bottles = { "mason-renal": 1, "dialyvite-800": 1 };
  assert.equal(quote(bottles).fee, 641);
  const light = quote(bottles, { extra: ".25" });
  assert.ok(Math.abs(light.shipment.lb - 0.585) < 1e-9);
  assert.equal(light.billedLb, 1);
  assert.equal(light.fee, 480);
  assert.equal(quote(bottles, { extra: ".665" }).fee, 480);
  assert.equal(quote(bottles, { extra: ".675" }).fee, 485);
  assert.equal(quote({ "mason-renal": 4 }).total, 6962);
  assert.equal(quote({ "mason-renal": 5 }).fee, 972);
});
test("Loose units retain fractional weights and measurements replace the estimate", () => {
  assert.equal(quote({ nepro: 1 }).fee, 775);
  assert.equal(quote({ nepro: 24 }).fee, 7568);
  assert.equal(quote({ nepro: 1 }, { nepro: "1.073" }).fee, 995);
  const readings = { "nepro-case-24": "15.1", extra: ".9" };
  const result = itemDelivery(full("nepro"), 2, readings);
  assert.deepEqual(result, quote({ "nepro-case-24": 2 }, readings));
  assert.equal(result.fee, 14928);
  assert.equal(result.total, 37014);
});
test("Additional packing and measurements change the charge once at parcel level", () => {
  const cart = { "nepro-case-24": 2, "mason-renal": 1 };
  const combined = quote(cart);
  assert.equal(combined.fee, 14754);
  assert.equal(combined.total, 38362);
  const splitFee =
    itemDelivery(full("nepro")).fee * 2 + itemDelivery(full("mason-renal")).fee;
  assert.equal(splitFee, 15714);
  assert.equal(splitFee - combined.fee, 960);
  const defaultText = inquirySummary(cart, "");
  assert.ok(defaultText.includes(combined.shipment.summary));
  assert.match(defaultText, /US\$147\.54/);
  assert.match(defaultText, /US\$383\.62/);
  const extra = { extra: "1.5" };
  const result = quote(cart, extra, "中国大陆");
  assert.ok(Math.abs(result.billedLb - 31.237) < 1e-9);
  assert.equal(result.total, 38602);
  assert.equal(result.fee, 14994);
  const summary = inquirySummary(cart, "中国大陆", extra);
  for (const segment of [
    result.shipment.summary,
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
    [{ renaplex: ".3", extra: "0" }, "中国大陆"],
    [{ renaplex: ".3", "mason-renal": "bad" }, "中国大陆"],
    [{ renaplex: "0.3" }, "美国"],
  ]) {
    const result = quote(cart, weights, destination);
    assert.equal(result.billedLb, null);
    assert.equal(result.fee, null);
    assert.equal(result.total, null);
    assert.ok(!deliveryText(result).total.includes("$"));
    const text = inquirySummary(cart, destination, weights);
    assert.ok(text.includes(result.shipment.summary));
    assert.doesNotMatch(text, /(?:包税直邮费|预估到家价)\s*US\$/);
    assert.ok(text.includes(result.status));
  }
  const result = quote(cart, { renaplex: "0.3" }, "中国");
  assert.equal(result.total, 3144);
  assert.equal(quote({}).total, null);
  assert.match(inquirySummary(cart, "美国"), /其他地区另询/);
});

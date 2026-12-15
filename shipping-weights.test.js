import assert from "node:assert/strict";
import test from "node:test";
import { products } from "./products.js";
import {
  cartEstimate,
  caseOption,
  inquirySummary,
  usPrice,
} from "./us-prices.js";
import {
  packageWeight,
  lineWeight,
  shippingEstimate,
  validReading,
  withKg,
} from "./shipping-weights.js";

const byId = (id) => products.find((item) => item.id === id);
const estimate = (cart, inputs) =>
  shippingEstimate(cartEstimate(cart).lines, inputs);

test("Every reference uses the matching bottle or case count and a source", () => {
  for (const item of products) {
    const pack = packageWeight(item);
    assert.equal(pack.units, usPrice(item).units, item.id);
    assert.equal(new URL(pack.url).protocol, "https:");
    assert.ok(pack.source && pack.note);
    if (item.id === "renaplex") {
      assert.equal(pack.lb, null);
      continue;
    }
    assert.ok(pack.lb > 0);
    assert.equal(lineWeight(caseOption(item), 1).lb, pack.lb);
    assert.ok(Math.abs(lineWeight(item, pack.units).lb - pack.lb) < 1e-9);
  }
});
test("US carton weights depend on the flavor and the selected package", () => {
  const cases = {
    "nepro-case-24": 14.766,
    "nepro-berry-case-24": 14.85,
    "nepro-pecan-case-24": 14.917,
    "novasource-case-24": 15.09,
    "novasource-strawberry-case-24": 15.1,
    "novasource-cafe-case-24": 15.1,
    "kate-renal-case-12": 8,
    "prosource-case-100": 9.11,
  };
  for (const [id, lb] of Object.entries(cases)) {
    const shipment = estimate({ [id]: 1 });
    assert.equal(shipment.goodsLb, lb, id);
    assert.equal(shipment.lb, lb + 1, id);
  }
  const single = lineWeight(byId("nepro"), 1);
  assert.ok(single.loose);
  assert.equal(single.lb, 14.766 / 24);
  assert.match(withKg(14.766), /6\.70 kg/);
});
test("Each parcel adds one default pound, even after clearing a manual reading", () => {
  const cart = { "nepro-case-24": 2, "mason-renal": 1 };
  for (const inputs of [{}, { extra: "" }]) {
    const parcel = estimate(cart, inputs);
    assert.equal(parcel.extra, 1);
    assert.equal(parcel.estimatedExtra, true);
    assert.ok(Math.abs(parcel.goodsLb - 29.737) < 1e-9);
    assert.ok(Math.abs(parcel.lb - 30.737) < 1e-9);
    assert.match(parcel.summary, /原包装.*29\.737 磅/);
    assert.match(parcel.summary, /外箱和填充物.*1(?:\.00)? 磅/);
    assert.match(parcel.summary, /估重/);
    assert.match(parcel.summary, /打包后.*30\.737 磅/);
    assert.ok(parcel.summary.split("\n").length >= 3);
    assert.ok(inquirySummary(cart, "", inputs).includes(parcel.summary));
  }
  const explicit = estimate(cart, { extra: "1" });
  assert.equal(explicit.estimatedExtra, false);
  assert.equal(explicit.extra, 1);
  assert.match(explicit.summary, /填写/);
});
test("Unknowns stay visible and cannot be mistaken for a zero-weight product", () => {
  assert.equal(estimate({}).lb, null);
  assert.equal(estimate({}, { extra: "1.5" }).lb, null);
  assert.equal(estimate({ renaplex: 1 }).lb, null);
  const partial = estimate({ renaplex: 1, "mason-renal": 2 });
  assert.equal(partial.goodsLb, 0.41);
  assert.equal(partial.lb, null);
  assert.ok(partial.incomplete);
  assert.match(partial.summary, /已知部分/);
  assert.match(partial.summary, /0\.41 磅/);
  assert.match(partial.notes, /RenaPlex/);
  for (const input of [
    "0",
    "-1",
    "1.5.4",
    "0.0001",
    "NaN",
    "1e5",
    "Infinity",
    " ",
  ]) {
    assert.equal(validReading(input), false);
    const parcel = estimate({ "mason-renal": 1 }, { extra: input });
    assert.ok(parcel.incomplete, input);
    assert.equal(parcel.goodsLb, 0.205, input);
    assert.equal(parcel.extra, null, input);
    assert.equal(parcel.estimatedExtra, false, input);
    assert.equal(parcel.lb, null, input);
  }
  assert.equal(
    estimate({ "mason-renal": 1 }, { "mason-renal": "bad" }).lb,
    null,
  );
});
test("Measured unit weights multiply once and extra packing applies once per shipment", () => {
  const cart = { "nepro-case-24": 2, nepro: 1, renaplex: 2 };
  const readings = {
    "nepro-case-24": "15.1",
    nepro: ".6",
    renaplex: "0.25",
    extra: "1.1",
  };
  const shipment = estimate(cart, readings);
  assert.ok(!shipment.incomplete);
  assert.equal(shipment.estimatedExtra, false);
  assert.equal(shipment.extra, 1.1);
  assert.ok(Math.abs(shipment.goodsLb - 31.3) < 1e-9);
  assert.ok(Math.abs(shipment.lb - 32.4) < 1e-9);
  assert.match(shipment.summary, /原包装.*31\.30 磅/);
  assert.match(shipment.summary, /外箱和填充物.*1\.10 磅/);
  assert.match(shipment.summary, /填写/);
  assert.match(shipment.summary, /32\.40 磅/);
  const text = inquirySummary(cart, "", readings);
  assert.ok(text.includes(shipment.summary));
  assert.ok(text.includes("实称"));
  assert.equal(estimate(cart).incomplete, true);
});

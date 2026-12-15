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
  assert.equal(estimate({ "nepro-case-24": 2 }).lb, 29.532);
  assert.equal(estimate({ "nepro-berry-case-24": 1 }).lb, 14.85);
  assert.equal(estimate({ "nepro-pecan-case-24": 1 }).lb, 14.917);
  assert.equal(estimate({ "novasource-case-24": 1 }).lb, 15.09);
  assert.equal(estimate({ "kate-renal-case-12": 1 }).lb, 8);
  assert.equal(estimate({ "prosource-case-100": 1 }).lb, 9.11);
  const single = lineWeight(byId("nepro"), 1);
  assert.ok(single.loose);
  assert.equal(single.lb, 14.766 / 24);
  assert.match(withKg(14.766), /6\.70 kg/);
});
test("Unknowns stay visible and cannot be mistaken for a zero-weight product", () => {
  assert.equal(estimate({ renaplex: 1 }).lb, null);
  const partial = estimate({ renaplex: 1, "mason-renal": 2 });
  assert.equal(partial.lb, 0.41);
  assert.ok(partial.incomplete);
  assert.match(partial.summary, /已知部分/);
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
  ])
    assert.equal(validReading(input), false);
  assert.ok(estimate({ "mason-renal": 1 }, { extra: "-5" }).incomplete);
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
  assert.match(shipment.summary, /32\.40 磅/);
  const text = inquirySummary(cart, "", readings);
  assert.ok(text.includes(shipment.summary));
  assert.ok(text.includes("实称"));
  assert.ok(text.includes("额外包装 1.10 磅"));
  assert.equal(estimate(cart).incomplete, true);
});

import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { refreshRate, usableRate, yuan } from "./exchange-rate.js";
import { inquirySummary } from "./us-prices.js";

const fx = { base: "USD", quote: "CNY", rate: 6.6883, date: "2026-12-15" };
const midnight = Date.parse("2026-12-14T16:00:00Z"); // Beijing, December 15
const nepro = { "nepro-case-24": 1 };

beforeEach((t) => {
  t.mock.timers.enable({ apis: ["Date"], now: midnight });
});

test("Cached rates expire by Beijing calendar date, including across midnight", () => {
  assert.equal(usableRate(fx, midnight - 1), false);
  assert.equal(usableRate(fx, midnight), true);
  assert.equal(usableRate(fx, Date.parse("2026-12-22T15:59:59Z")), true);
  assert.equal(usableRate(fx, Date.parse("2026-12-22T16:00:00Z")), false);
});

test("Only valid, positive USD/CNY observations qualify as fallback data", () => {
  assert.equal(usableRate(null), false);
  for (const rate of [null, "6.6883", NaN, Infinity, 0, -1]) {
    assert.equal(usableRate({ ...fx, rate }), false);
  }
  for (const patch of [
    { base: "EUR" },
    { quote: "CNH" },
    { base: "CNY", quote: "USD" },
    { date: null },
    { date: "invalid" },
    { date: "2026-12-16" },
  ]) {
    assert.equal(usableRate({ ...fx, ...patch }), false);
  }
  // Invalid dates must not silently roll into the following month.
  assert.equal(
    usableRate({ ...fx, date: "2026-02-29" }, Date.parse("2026-03-01T02:00Z")),
    false,
  );
});

test("Convert the original USD cents and divide before rounding to fen", () => {
  assert.equal(yuan(18611, fx), "¥1,244.76");
  // Rounding USD per carton first gives 51.83, rounding yuan per case gives 51.87.
  assert.equal(yuan(18611, fx, 24), "¥51.86");
  assert.equal(yuan(36741, fx, 48), "¥51.19");
  assert.equal(yuan(0, fx), "¥0.00");
  assert.equal(yuan(null, fx), "");
  assert.equal(yuan(undefined, fx), "");
  assert.equal(yuan(18611, null), "");
  assert.equal(yuan(18611), "");
});

test("Export retains USD and records the rate, date, goods, shipping and delivered prices", () => {
  const text = inquirySummary(nepro, "中国大陆", {}, fx);
  for (const segment of [
    fx.date,
    "6.6883",
    "US$110.43",
    "¥738.59",
    "US$75.68",
    "¥506.17",
    "US$186.11",
    "¥1,244.76",
    "平均每盒",
    "¥51.86",
    "代购费每单另报",
  ]) {
    assert.ok(text.includes(segment), segment);
  }
  const dollarsOnly = inquirySummary(nepro, "");
  assert.ok(dollarsOnly.includes("US$186.11"));
  assert.doesNotMatch(dollarsOnly, /¥|NaN|Infinity/);
});

test("Export uses each flavor's delivery price, case count and correct carton or pouch unit", () => {
  for (const [id, total, unit, each] of [
    ["nepro-berry-case-24", "¥1,191.05", "盒", "¥49.63"],
    ["nepro-pecan-case-24", "¥1,193.19", "盒", "¥49.72"],
    ["novasource-case-24", "¥1,352.24", "盒", "¥56.34"],
    ["novasource-strawberry-case-24", "¥1,285.69", "盒", "¥53.57"],
    ["novasource-cafe-case-24", "¥1,432.83", "盒", "¥59.70"],
    ["kate-renal-case-12", "¥764.34", "盒", "¥63.69"],
    ["prosource-case-100", "¥1,462.93", "袋", "¥14.63"],
  ]) {
    const text = inquirySummary({ [id]: 1 }, "", {}, fx);
    assert.ok(text.includes(total), id);
    assert.ok(text.includes("平均每" + unit), id);
    assert.ok(text.includes(each), id);
  }
  const bottle = inquirySummary({ "mason-renal": 1 }, "", {}, fx);
  assert.ok(bottle.includes("¥140.45"));
  assert.doesNotMatch(bottle, /平均每[盒袋箱]/);
});

test("Two cases share one shipping carton and average over both cases and all 48 drinks", () => {
  const text = inquirySummary({ "nepro-case-24": 2 }, "", {}, fx);
  assert.ok(text.includes("¥2,457.35"));
  assert.ok(text.includes("每箱"));
  assert.ok(text.includes("¥1,228.67"));
  assert.ok(text.includes("平均每盒"));
  assert.ok(text.includes("¥51.19"));
  const lighter = inquirySummary(nepro, "", { extra: "0.5" }, fx);
  assert.ok(lighter.includes("¥1,228.71"));
  assert.ok(lighter.includes("¥51.20"));
});

test("Mixed orders have no per-unit delivery allocation and missing charges stay unpriced", () => {
  const mixed = inquirySummary(
    { "nepro-case-24": 2, "mason-renal": 1 },
    "",
    {},
    fx,
  );
  assert.ok(mixed.includes("¥2,565.77"));
  assert.doesNotMatch(mixed, /平均每[盒袋箱瓶]|每箱到家/);
  for (const text of [
    inquirySummary({ ...nepro, renaplex: 1 }, "", {}, fx),
    inquirySummary(nepro, "", { extra: "-1" }, fx),
    inquirySummary(nepro, "美国", {}, fx),
  ]) {
    assert.doesNotMatch(text, /平均每[盒袋箱瓶]|每箱到家|NaN|Infinity/);
    assert.doesNotMatch(text, /(?:包税直邮费|预估到家价)[^\r\n]*¥/);
  }
});

test("Network failures, fallback, cache and reconnect respect the provider date", async (t) => {
  const signal = new AbortController().signal;
  const responses = [
    null,
    {
      result: "success",
      base_code: "USD",
      time_last_update_unix: Date.parse("2026-12-15T00:00:00Z") / 1000,
      rates: { CNY: 6.701737 },
    },
    { ...fx, quote: "EUR" },
    null,
    { ...fx, rate: 6.7 },
  ];
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push(url);
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    const response = responses.shift();
    if (!response) throw new Error("offline");
    return { ok: true, json: async () => response };
  });
  const alternate = await refreshRate(signal);
  assert.equal(alternate.fx.rate, 6.701737);
  assert.equal(alternate.fx.source, "er");
  assert.equal(alternate.status, "ready");
  const offline = await refreshRate(signal, alternate.fx);
  assert.deepEqual(offline, { fx: alternate.fx, status: "saved" });
  const restored = await refreshRate(signal, offline.fx);
  assert.equal(restored.status, "ready");
  assert.equal(restored.fx.rate, 6.7);
  assert.equal(calls.length, 5);
});

test("A failed refresh cannot revive a cached quote older than seven days", async (t) => {
  t.mock.timers.setTime(Date.parse("2027-01-15T01:00:00Z"));
  t.mock.method(globalThis, "fetch", async () => ({ ok: false }));
  const empty = await refreshRate(new AbortController().signal, fx);
  assert.deepEqual(empty, { fx: null, status: "saved" });
});

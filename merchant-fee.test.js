import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const merchant = fileURLToPath(new URL("./merchant.mjs", import.meta.url));

test("Merchant fees and legacy quotes share the same inquiry lookup", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "renalmate-fees-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const original = process.env.RENALMATE_DATA_DIR;
  process.env.RENALMATE_DATA_DIR = dir;
  let store;
  try {
    store = await import("./inquiry-store.mjs?merchant-fee-test");
  } finally {
    if (original === undefined) delete process.env.RENALMATE_DATA_DIR;
    else process.env.RENALMATE_DATA_DIR = original;
  }
  const cli = (...args) =>
    execFileSync(process.execPath, [merchant, ...args], {
      encoding: "utf8",
      env: { ...process.env, RENALMATE_DATA_DIR: dir },
      stdio: "pipe",
    });

  async function inquiry() {
    const requestKey = randomUUID();
    const { record } = await store.submitInquiry({
      requestKey,
      region: "中国大陆",
      items: [
        { id: "nepro-case-24", quantity: 2 },
        { id: "mason-renal", quantity: 1 },
      ],
    });
    return {
      id: record.id,
      read: () => store.viewInquiry(record.id, requestKey),
    };
  }

  const legacy = await inquiry();
  const oldArgs = [
    "quote",
    legacy.id,
    "USD",
    "24.50",
    "3.25",
    "1.50",
    "原备注",
  ];
  assert.match(cli(...oldArgs), /总额 29\.25/);
  const oldQuote = (await legacy.read()).quote;
  assert.equal(oldQuote.note, "原备注");
  assert.equal(oldQuote.serviceFee, undefined);
  assert.equal(oldQuote.total, 29.25);
  cli(...oldArgs, "--fee", " ");
  assert.deepEqual((await legacy.read()).quote, oldQuote);

  const free = await inquiry();
  const freeArgs = ["quote", free.id, "cny", "0.10", "0.20", "0"];
  assert.throws(() => cli(...freeArgs, "--fee"));
  assert.throws(() => cli(...freeArgs, "--fee", "1.249"));
  assert.throws(() => cli(...freeArgs, "--fee", "-1"));
  assert.equal((await free.read()).status, "pending");
  assert.match(cli(...freeArgs, "--fee", "0"), /代购费 0\.00 = 总额 0\.30/);
  assert.equal((await free.read()).quote.serviceFee, 0);
  assert.equal((await free.read()).quote.currency, "CNY");

  const paid = await inquiry();
  const args = [
    "quote",
    paid.id,
    "USD",
    "236.08",
    "108.16",
    "0",
    "分寄",
    "--fee",
    "5.09",
  ];
  assert.match(cli(...args), /代购费 5\.09 = 总额 349\.33/);
  cli(...args);
  const q = (await paid.read()).quote;
  assert.equal(q.serviceFee, 5.09);
  assert.equal(q.total, 349.33);
  assert.equal(q.note, "分寄");
  assert.match(cli("quote", paid.id), /代购费 5\.09/);
  assert.match(cli("list"), /总额 349\.33/);
  assert.throws(() => cli(...args.slice(0, -1), "6"));
  assert.deepEqual((await paid.read()).quote, q);

  // Simulate answers in the isolated CLI process, including the preview step.
  const interactive = await inquiry();
  const script = `
    import readline from "node:readline/promises";
    import { syncBuiltinESMExports } from "node:module";
    const answers = ["", "1.01", "4.80", "0", "0.09", "A", "Y"];
    Object.defineProperty(process.stdin, "isTTY", { value: true });
    readline.createInterface = () => ({
      async question(prompt) { console.log(prompt); return answers.shift(); },
      close() {}
    });
    syncBuiltinESMExports();
    await import("./merchant.mjs");
  `;
  const log = execFileSync(
    process.execPath,
    ["--input-type=module", "-e", script, merchant, "quote", interactive.id],
    {
      cwd: path.dirname(merchant),
      env: { ...process.env, RENALMATE_DATA_DIR: dir },
      encoding: "utf8",
      stdio: "pipe",
    },
  );
  assert.match(log, /A 线运费已含关税/);
  assert.match(log, /代购费 0\.09 = 总额 5\.90[\s\S]*输入 Y 发布/);
  assert.equal((await interactive.read()).quote.total, 5.9);
});

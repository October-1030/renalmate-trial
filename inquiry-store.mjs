import { inquiryItems } from "./us-prices.js";
import { itemLabel } from "./products.js";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { link, mkdir, open, readFile, readdir, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

const defaultRoot =
  process.env.LOCALAPPDATA ||
  process.env.XDG_DATA_HOME ||
  (process.platform === "darwin"
    ? path.join(homedir(), "Library", "Application Support")
    : path.join(homedir(), ".local", "share"));
const dataRoot = path.resolve(
  process.env.RENALMATE_DATA_DIR || path.join(defaultRoot, "RenalMate"),
);
const inquiries = path.join(dataRoot, "inquiries");
const quotes = path.join(dataRoot, "quotes");

export const labels = new Map(
  inquiryItems.map((item) => [item.id, itemLabel(item)]),
);
const idPattern = /^[a-f0-9]{32}$/;
const uuidPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const controlCharacters =
  /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const notFound = () => new RequestError(404, "未找到此询价或查看凭证无效。");

function matchesShape(value, fields) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return (
    Object.keys(value).length === fields.length &&
    fields.every((key) => Object.hasOwn(value, key))
  );
}

function normalizeRequest(input) {
  if (!matchesShape(input, ["items", "region", "requestKey"])) {
    throw new RequestError(400, "请仅提交商品、收货地区和询价凭证。");
  }
  if (
    typeof input.requestKey !== "string" ||
    !uuidPattern.test(input.requestKey)
  ) {
    throw new RequestError(400, "请提供有效的询价凭证。");
  }
  if (
    typeof input.region !== "string" ||
    input.region.length > 80 ||
    controlCharacters.test(input.region)
  ) {
    throw new RequestError(400, "收货地区最多 80 个字符，可留空。");
  }
  if (
    !Array.isArray(input.items) ||
    input.items.length === 0 ||
    input.items.length > labels.size
  ) {
    throw new RequestError(400, "请从商城选择有效的商品规格。");
  }
  const seen = new Set();
  const items = input.items
    .map((item) => {
      if (
        !matchesShape(item, ["id", "quantity"]) ||
        !labels.has(item.id) ||
        seen.has(item.id) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
      ) {
        throw new RequestError(
          400,
          "商品必须来自商城，每款填写一次，数量为 1 至 99 的整数。",
        );
      }
      seen.add(item.id);
      return { id: item.id, quantity: item.quantity };
    })
    .sort((a, b) => a.id.localeCompare(b.id, "en"));
  return {
    items,
    region: input.region.trim(),
    key: input.requestKey.toLowerCase(),
  };
}

// A complete file becomes visible in one atomic operation. Independent orders and
// merchant replies never need to rewrite a shared list or take a process-wide lock.
async function publish(directory, id, value) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = path.join(directory, "." + randomUUID() + ".tmp");
  const file = await open(temporary, "wx", 0o600);
  try {
    try {
      await file.writeFile(JSON.stringify(value) + "\n", "utf8");
      await file.sync();
    } finally {
      await file.close();
    }
    try {
      await link(temporary, path.join(directory, id + ".json"));
    } catch (error) {
      if (error.code === "EEXIST") return false;
      throw error;
    }
    return true;
  } finally {
    await unlink(temporary).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

async function fetchJson(directory, id) {
  if (!idPattern.test(id)) throw notFound();
  try {
    return JSON.parse(
      await readFile(path.join(directory, id + ".json"), "utf8"),
    );
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function publicInquiry(record) {
  const { id, createdAt, region, items } = record;
  const quote = await fetchJson(quotes, id);
  return {
    id,
    status: quote ? "quoted" : "pending",
    createdAt,
    items,
    region,
    ...(quote && { quote }),
  };
}

const keyHash = (key) =>
  createHash("sha256")
    .update("renalmate-inquiry-v1:" + key)
    .digest("hex");

export async function submitInquiry(input) {
  const { items, region, key } = normalizeRequest(input);
  const ownerHash = keyHash(key);
  const id = ownerHash.slice(0, 32);
  const record = {
    id,
    ownerHash,
    items,
    region,
    createdAt: new Date().toISOString(),
  };
  const created = await publish(inquiries, id, record);
  if (created) return { created, record: await publicInquiry(record) };
  const prior = await fetchJson(inquiries, id);
  if (
    !prior ||
    prior.ownerHash !== ownerHash ||
    prior.region !== region ||
    JSON.stringify(prior.items) !== JSON.stringify(items)
  ) {
    throw new RequestError(
      409,
      "同一凭证已用于其他清单，请为新的询价生成新凭证。",
    );
  }
  return { created, record: await publicInquiry(prior) };
}

export async function viewInquiry(id, key) {
  if (typeof key !== "string" || !uuidPattern.test(key)) throw notFound();
  const hash = keyHash(key.toLowerCase());
  if (hash.slice(0, 32) !== id) throw notFound();
  const record = await fetchJson(inquiries, id);
  if (
    !record ||
    !timingSafeEqual(
      Buffer.from(hash, "hex"),
      Buffer.from(record.ownerHash, "hex"),
    )
  )
    throw notFound();
  return publicInquiry(record);
}

export async function listInquiries() {
  let names;
  try {
    names = await readdir(inquiries);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const records = [];
  for (const name of names.filter((name) =>
    /^[a-f0-9]{32}\.json$/.test(name),
  )) {
    const record = await fetchJson(inquiries, name.slice(0, -5));
    if (record) records.push(await publicInquiry(record));
  }
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Convert decimal strings to integer cents before summing or formatting a quote.
function cents(value) {
  if (typeof value !== "string" || !/^\d{1,9}(\.\d{1,2})?$/.test(value)) {
    throw new RequestError(400, "金额须为非负数字，最多九位整数及两位小数。");
  }
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

// Both the interactive preview and the saved quote use the same per-order fee.
export function quoteAmounts({
  currency,
  products,
  shipping,
  tax,
  serviceFee,
}) {
  if (!["USD", "CNY"].includes(currency))
    throw new RequestError(400, "币种请填写 USD 或 CNY。");
  const [goods, delivery, taxes] = [products, shipping, tax].map(cents);
  const rawFee =
    typeof serviceFee === "string" ? serviceFee.trim() : serviceFee;
  const fee =
    rawFee == null || rawFee === ""
      ? null
      : cents(typeof rawFee === "number" ? String(rawFee) : rawFee);
  return {
    currency,
    products: goods / 100,
    shipping: delivery / 100,
    tax: taxes / 100,
    ...(fee !== null && { serviceFee: fee / 100 }),
    total: (goods + delivery + taxes + (fee ?? 0)) / 100,
  };
}

export async function saveQuote(id, { note = "", ...amounts }) {
  const inquiry = await fetchJson(inquiries, id);
  if (!inquiry) throw new RequestError(404, "未找到此询价编号。");
  if (
    typeof note !== "string" ||
    note.length > 500 ||
    controlCharacters.test(note)
  )
    throw new RequestError(400, "报价备注限一行，最多 500 个字符。");
  const regionNote = inquiry.region ? "" : "收货地区待确认。";
  const quote = {
    ...quoteAmounts(amounts),
    note: regionNote + note.trim(),
  };
  const created = await publish(quotes, id, quote);
  if (
    !created &&
    JSON.stringify(await fetchJson(quotes, id)) !== JSON.stringify(quote)
  ) {
    throw new RequestError(
      409,
      "此询价已有已发布报价。请让患者新建询价以保留原报价。",
    );
  }
  return publicInquiry(inquiry);
}

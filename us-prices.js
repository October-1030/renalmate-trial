import { fxSource, yuan } from "./exchange-rate.js";
import { products, itemLabel } from "./products.js";
import {
  lineWeight,
  packageWeight,
  shippingEstimate,
  weightDate,
  weightLabel,
  withKg,
} from "./shipping-weights.js";

// Merchant URLs stay out of the public trial and its exported inquiries.
const publicTrial = import.meta.env?.VITE_PUBLIC_TRIAL === "true";
// One-time US retail prices in cents. Do not include shipping, tax or subscriptions.
export const priceDate = "2026-12-12";
// A 食品保健品身份证包税专线. First and subsequent pounds have the same rate.
export const deliveryRate = { centsPerLb: 480, minimumLb: 1 };
export const serviceNote = "代购费每单另报，未计入预估到家价。";
const nova = {
  units: 24,
  store: "Healthy Kin",
  source: publicTrial
    ? null
    : "https://www.healthykin.com/p-395-novasource-renal-supplement-nutrition.aspx",
};

const retail = {
  "mason-renal": {
    cents: 1522,
    units: 1,
    store: "Thrifty White",
    source: publicTrial
      ? null
      : "https://shop.thriftywhite.com/mason-natural-renal-multivitamin-caplets-100-ct/",
  },
  "dialyvite-800": {
    cents: 1045,
    units: 1,
    store: "Dialyvite",
    source: publicTrial
      ? null
      : "https://www.dialyvite.com/dialyvite%20800.html",
  },
  renaplex: {
    cents: 900,
    units: 1,
    store: "Nephro-Tech",
    source: publicTrial ? null : "https://nephrotech.com/product/renaplex/",
  },
  nepro: {
    cents: 11043,
    units: 24,
    store: "G&L Medical Supplies",
    source: publicTrial
      ? null
      : "https://glmedicalsupplies.com/nepro-with-carbsteady-vanilla-therapeutic-nutrition-for-people-on-dialysis-8-ounce-carton-64803/",
  },
  "nepro-berry": {
    cents: 10200,
    units: 24,
    store: "Abbott Store",
    source: publicTrial
      ? null
      : "https://abbottstore.com/therapeutic-nutrition/nepro/nepro/nepro-with-carbsteady-shake/nepro-with-carbsteady-mixed-berry-8-fl-oz-tetra-case-of-24-64796.html",
  },
  "nepro-pecan": {
    cents: 10200,
    units: 24,
    store: "Abbott Store",
    source: publicTrial
      ? null
      : "https://abbottstore.com/therapeutic-nutrition/nepro/nepro/nepro-with-carbsteady-shake/nepro-with-carbsteady-butter-pecan-8-fl-oz-tetra-case-of-24-64798.html",
  },
  novasource: { ...nova, cents: 12495 },
  "novasource-strawberry": { ...nova, cents: 11495 },
  "novasource-cafe": { ...nova, cents: 13695 },
  "kate-renal": {
    cents: 7108,
    units: 12,
    store: "Carewell",
    source: publicTrial
      ? null
      : "https://www.carewell.com/product/kate-farms-1-8-renal-support-nutritional-shake-vanilla/?sku=811112030652-CS12",
  },
  prosource: {
    cents: 17020,
    units: 100,
    store: "Hey Med Supply",
    source: publicTrial
      ? null
      : "https://heymedsupply.com/protein-supplement-prosource-nocarb-unflavored-1-oz-bottle-concentrate-11476-case-100/",
  },
};

export const usd = (cents) => "US$" + (cents / 100).toFixed(2);
export const shippingNote =
  "A 线包税直邮 · " +
  usd(deliveryRate.centsPerLb) +
  "/磅 · " +
  deliveryRate.minimumLb +
  " 磅起";

export function deliveryEstimate(lines, readings = {}, region = "") {
  const shipment = shippingEstimate(lines, readings);
  const subtotal = lines.reduce((sum, line) => sum + line.cents, 0);
  const destination = region.trim().toLowerCase().replace(/\s/g, "");
  const domestic = [
    "",
    "中国",
    "中国大陆",
    "大陆",
    "中国内地",
    "内地",
    "中国大陆地区",
    "中国（大陆）",
    "中国(大陆)",
    "cn",
    "chn",
    "china",
    "mainlandchina",
    "chinamainland",
  ].includes(destination);
  const status = !domestic
    ? "其他地区另询"
    : shipment.incomplete || !(shipment.lb > 0)
      ? "待补重量"
      : "";
  // A cart is one estimated parcel. Apply the minimum once and round to cents
  // only after multiplying the full fractional weight (including any padding).
  const billedLb = status
    ? null
    : Math.max(deliveryRate.minimumLb, shipment.lb);
  const fee = status
    ? null
    : Math.round(Number((billedLb * deliveryRate.centsPerLb).toFixed(8)));
  const total = status ? null : subtotal + fee;
  const notes = [];
  if (!domestic) notes.push("A 线仅用于寄往中国大陆的估算。");
  else {
    notes.push(
      "美国寄往中国大陆，含关税和到家派送。合寄共用一个外箱，拆包请分开估算。",
    );
    if (lines.some(({ item }) => (item.productId ?? item.id) === "prosource"))
      notes.push("浓缩蛋白液暂按 A 线试算，寄送前需确认。");
  }
  return {
    shipment,
    subtotal,
    status,
    billedLb,
    fee,
    total,
    domestic,
    notes: notes.join(""),
  };
}

export function itemDelivery(item, quantity = 1, readings = {}) {
  return deliveryEstimate(
    [{ item, quantity, cents: lineCents(item, quantity) }],
    readings,
  );
}

export function deliveryText(estimate) {
  return {
    freight: estimate.status || usd(estimate.fee),
    total: estimate.status || usd(estimate.total),
  };
}
export function usPrice(item) {
  return retail[item.productId ?? item.id];
}

export function retailLabel(item) {
  const { cents, units } = usPrice(item);
  if (units === 1) return usd(cents) + " / 瓶";
  return usd(cents) + " / 箱 · 每箱 " + units + " " + item.packUnit;
}

export function perUnitLabel(item) {
  const { cents, units } = usPrice(item);
  return "折合约 " + usd(Math.round(cents / units)) + " / " + item.packUnit;
}

// Keep existing single-unit inquiry IDs intact. A case is a distinct quantity
// with the pack count in its ID so it cannot silently become one carton.
export function caseOption(item) {
  const { units } = usPrice(item);
  if (units === 1) return item;
  return {
    ...item,
    productId: item.id,
    id: item.id + "-case-" + units,
    pack: item.fluid + " mL × " + units + " " + item.packUnit + " / 箱",
    innerUnit: item.packUnit,
    packUnit: "箱",
    shortName: item.shortName + "整箱",
  };
}
export const inquiryItems = products.flatMap((item) =>
  usPrice(item).units > 1 ? [caseOption(item), item] : [item],
);

export function isLoose(item) {
  return item.packUnit !== "箱" && usPrice(item).units > 1;
}

export function lineCents(item, quantity) {
  const { cents, units } = usPrice(item);
  // Round only once per line. A full case must always match the advertised price.
  return Math.round((cents * quantity) / (isLoose(item) ? units : 1));
}

export function cartEstimate(cart) {
  const lines = inquiryItems
    .filter((item) => cart[item.id])
    .map((item) => {
      const quantity = cart[item.id];
      return { item, quantity, cents: lineCents(item, quantity) };
    });
  return {
    lines,
    subtotal: lines.reduce((sum, line) => sum + line.cents, 0),
    loose: lines.some(({ item }) => isLoose(item)),
  };
}

// Only average one SKU in a single parcel. Mixing different items makes the
// allocation of the shared carton and any minimum charge ambiguous.
export function deliveredYuan(total, fx, item, quantity) {
  if (total == null || !fx) return [];
  const single = item && quantity === 1;
  const rows = [
    [single ? "每" + item.packUnit + "到家" : "到家合计", yuan(total, fx)],
  ];
  if (!item) return rows;
  if (quantity > 1) {
    rows.push(["平均每" + item.packUnit, yuan(total, fx, quantity)]);
  }
  if (item.packUnit === "箱") {
    rows.push([
      "平均每" + item.innerUnit,
      yuan(total, fx, quantity * usPrice(item).units),
    ]);
  }
  return rows;
}

export function inquirySummary(cart, region, readings = {}, fx = null) {
  const { lines, subtotal, loose } = cartEstimate(cart);
  const estimate = deliveryEstimate(lines, readings, region);
  const shipping = estimate.shipment;
  const amounts = deliveryText(estimate);
  const only = lines.length === 1 ? lines[0] : null;
  const converted = (cents) =>
    fx && cents != null ? "（约 " + yuan(cents, fx) + "）" : "";
  return [
    "美国营养品代购询价清单",
    new Date().toLocaleDateString("zh-CN"),
    "",
    "收货国家或地区：" + (region.trim() || "中国大陆（默认试算）"),
    "美国零售参考价（美元） · " + priceDate + " 核对",
    "重量资料 · " + weightDate + " 核对，磅（lb）",
    ...(fx
      ? [
          "参考汇率 · " +
            fx.date +
            " · 1 美元 ≈ " +
            fx.rate +
            " 元人民币 · " +
            fxSource(fx).name,
          "人民币金额仅供参考，以实际结算汇率为准。",
        ]
      : []),
    "",
    ...lines.flatMap(({ item, quantity, cents }) => {
      const product = products.find(
        (p) => p.id === (item.productId ?? item.id),
      );
      const { units, source, store } = usPrice(item);
      const pack = packageWeight(item);
      const row = lineWeight(item, quantity, readings);
      return [
        itemLabel(item) + "｜" + quantity + " " + item.packUnit,
        retailLabel(product) + (units > 1 ? " · " + perUnitLabel(product) : ""),
        "商品参考小计 " + usd(cents) + converted(cents),
        weightLabel(product) +
          (pack.dimensions ? " · 原箱尺寸 " + pack.dimensions + " 英寸" : ""),
        "该项含原包装 " +
          withKg(row.lb) +
          (row.measured
            ? "（按填写的实称重量）"
            : row.loose
              ? "（按整箱折算）"
              : ""),
        "重量资料 " + pack.source + " · " + pack.note,
        ...(pack.url
          ? [(pack.linkLabel || "查看重量来源") + " " + pack.url]
          : []),
        "价格来源 " + store + (source ? " " + source : ""),
        ...(item.url ? ["品牌资料 " + item.url] : []),
        "",
      ];
    }),
    "商品参考合计 " + usd(subtotal) + converted(subtotal),
    shipping.summary,
    shipping.notes,
    ...(loose ? ["散件按整箱比例估算，能否拆售及实际单价待确认。"] : []),
    ...(estimate.domestic ? [shippingNote] : []),
    "包税直邮费 " + amounts.freight + converted(estimate.fee),
    "预估到家价 " + amounts.total,
    ...deliveredYuan(estimate.total, fx, only?.item, only?.quantity).map(
      ([label, amount]) => label + "约 " + amount,
    ),
    estimate.notes,
    serviceNote,
    "本单代购费（商家填写）  US$ __________",
    "最终报价（商家填写）    US$ __________",
    "请确认商品、实际运费、代购费及预计时效后报价。",
    "本清单用于询价，尚未下单或付款。",
  ].join("\r\n");
}

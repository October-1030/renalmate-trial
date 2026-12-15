import { products, itemLabel } from "./products.js";
import {
  lineWeight,
  packageWeight,
  shippingEstimate,
  weightDate,
  weightLabel,
  withKg,
} from "./shipping-weights.js";

// One-time US retail prices in cents. Do not include shipping, tax or subscriptions.
export const priceDate = "2026-12-12";
export const shippingNote = "美国直邮费待确认";
const nova = {
  units: 24,
  store: "Healthy Kin",
  source:
    "https://www.healthykin.com/p-395-novasource-renal-supplement-nutrition.aspx",
};

const retail = {
  "mason-renal": {
    cents: 1522,
    units: 1,
    store: "Thrifty White",
    source:
      "https://shop.thriftywhite.com/mason-natural-renal-multivitamin-caplets-100-ct/",
  },
  "dialyvite-800": {
    cents: 1045,
    units: 1,
    store: "Dialyvite",
    source: "https://www.dialyvite.com/dialyvite%20800.html",
  },
  renaplex: {
    cents: 900,
    units: 1,
    store: "Nephro-Tech",
    source: "https://nephrotech.com/product/renaplex/",
  },
  nepro: {
    cents: 11043,
    units: 24,
    store: "G&L Medical Supplies",
    source:
      "https://glmedicalsupplies.com/nepro-with-carbsteady-vanilla-therapeutic-nutrition-for-people-on-dialysis-8-ounce-carton-64803/",
  },
  "nepro-berry": {
    cents: 10200,
    units: 24,
    store: "Abbott Store",
    source:
      "https://abbottstore.com/therapeutic-nutrition/nepro/nepro/nepro-with-carbsteady-shake/nepro-with-carbsteady-mixed-berry-8-fl-oz-tetra-case-of-24-64796.html",
  },
  "nepro-pecan": {
    cents: 10200,
    units: 24,
    store: "Abbott Store",
    source:
      "https://abbottstore.com/therapeutic-nutrition/nepro/nepro/nepro-with-carbsteady-shake/nepro-with-carbsteady-butter-pecan-8-fl-oz-tetra-case-of-24-64798.html",
  },
  novasource: { ...nova, cents: 12495 },
  "novasource-strawberry": { ...nova, cents: 11495 },
  "novasource-cafe": { ...nova, cents: 13695 },
  "kate-renal": {
    cents: 7108,
    units: 12,
    store: "Carewell",
    source:
      "https://www.carewell.com/product/kate-farms-1-8-renal-support-nutritional-shake-vanilla/?sku=811112030652-CS12",
  },
  prosource: {
    cents: 17020,
    units: 100,
    store: "Hey Med Supply",
    source:
      "https://heymedsupply.com/protein-supplement-prosource-nocarb-unflavored-1-oz-bottle-concentrate-11476-case-100/",
  },
};

export const usd = (cents) => "US$" + (cents / 100).toFixed(2);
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

export function inquirySummary(cart, region, readings = {}) {
  const { lines, subtotal, loose } = cartEstimate(cart);
  const shipping = shippingEstimate(lines, readings);
  return [
    "美国营养品代购询价清单",
    new Date().toLocaleDateString("zh-CN"),
    "",
    "收货国家或地区：" + (region.trim() || "待确认"),
    "美国零售参考价（美元） · " + priceDate + " 核对",
    "重量资料 · " + weightDate + " 核对，磅（lb）",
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
        "商品参考小计 " + usd(cents),
        weightLabel(product) +
          (pack.dimensions ? " · 原箱尺寸 " + pack.dimensions + " 英寸" : ""),
        "该项参考重 " +
          withKg(row.lb) +
          (row.measured
            ? "（按填写的实称重量）"
            : row.loose
              ? "（按整箱折算）"
              : ""),
        "重量资料 " + pack.source + " · " + pack.note,
        (pack.linkLabel || "查看重量来源") + " " + pack.url,
        "价格来源 " + store + " " + source,
        "品牌资料 " + item.url,
        "",
      ];
    }),
    "商品参考合计 " + usd(subtotal),
    shipping.summary,
    shipping.notes,
    ...(loose ? ["散件按整箱比例估算，能否拆售及实际单价待确认。"] : []),
    shippingNote + "，以上未计运费、税费及代购服务费。",
    "请确认可购包装、商品价格、运费、税费及预计时效后提供报价。",
    "本清单用于询价，尚未下单或付款。",
  ].join("\r\n");
}

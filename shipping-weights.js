const publicTrial = import.meta.env?.VITE_PUBLIC_TRIAL === "true";
// US retail pack or case weights, in pounds. Never infer weight from fluid volume.
// Weight sources were checked separately from the price sources.
export const weightDate = "2026-12-14";

// Archived US distributor catalog, p.29, "Case Weight"; hospital catalog p.26.
// https://www.e-abbott.com/pub/media/download-catalog/PDFDist.pdf#page=29
// The old PDF has moved. Link to the current US packaging table for SKU checks.
const abbott = {
  units: 24,
  label: "原厂箱重",
  source: "Abbott 美国经销商目录第 29 页（历史数据）",
  dimensions: "11.75 × 8.13 × 5.88",
  note: "按货号核对原厂 Case Weight，含原箱。当前官网可核对货号和箱规。",
  url: "https://www.abbottnutrition.com/our-products/nepro-with-carbsteady",
  linkLabel: "查看原厂规格",
};
const wilburn = {
  units: 24,
  label: "商家箱重",
  source: "Wilburn Medical Supply",
  note: "商家列出整箱重量，未注明是否包含全部运输包装，发货前请复称。",
};
const mfi = {
  label: "商家箱重",
  source: "MFI Medical",
  note: "商家按箱标重，与经销商发货重量记录相符。另加的包装需单独计重。",
};

const weights = {
  nepro: { ...abbott, lb: 14.766 },
  "nepro-berry": { ...abbott, lb: 14.85 },
  "nepro-pecan": { ...abbott, lb: 14.917 },
  novasource: {
    units: 24,
    lb: 15.09,
    label: "整箱发货重",
    source: "Opentip",
    dimensions: "12.2 × 8.5 × 5.63",
    note: "商家另列净重 13.67 磅，运费估算采用含包装的发货重。",
    url: publicTrial
      ? null
      : "https://www.opentip.com/Novasource-Renal-Renal-Vanilla-8-01-Fluid-Ounce-24-Per-Case-p-13277525.html",
  },
  "novasource-strawberry": {
    ...wilburn,
    lb: 15.1,
    url: publicTrial
      ? null
      : "https://wilburnmedicalusa.com/product/nestle-novasource-4390036922-renal/",
  },
  "novasource-cafe": {
    ...wilburn,
    lb: 15.1,
    url: publicTrial
      ? null
      : "https://wilburnmedicalusa.com/product/nestle-novasource-4390018544-renal/",
  },
  "kate-renal": {
    ...mfi,
    units: 12,
    lb: 8,
    url: publicTrial
      ? null
      : "https://mfimedical.com/products/oral-supplement-kate-farms-renal-support-1-8-vanilla-flavor-liquid-8-45-oz-carton?variant=42969488162893",
  },
  prosource: {
    ...mfi,
    units: 100,
    lb: 9.11,
    url: publicTrial
      ? null
      : "https://mfimedical.com/products/oral-supplement-prosource-nocarb-neutral-flavor-liquid-1-oz-pouch",
  },
  "mason-renal": {
    units: 1,
    lb: 0.205,
    label: "单瓶发货重",
    source: "Vitacost",
    note: "按 UPC 311845186010 核对，采用商家标注的单瓶发货重。",
    url: publicTrial
      ? null
      : "https://www.vitacost.com/products/mason-natural-renal-multivitamin-100-caplets-151896",
  },
  "dialyvite-800": {
    units: 1,
    lb: 0.13,
    label: "单瓶估重",
    source: "Target",
    note: "商家标注的是 100 片普通装的预估发货重，实际包装可能有差异。",
    url: publicTrial ? null : "https://www.target.com/p/-/A-1004909814",
  },
  renaplex: {
    units: 1,
    lb: null,
    label: "单瓶重量",
    source: "Nephro-Tech",
    note: "厂家未公布这款 100 片装的发货重。可在询价清单中填写实称重量。",
    url: publicTrial ? null : "https://nephrotech.com/product/renaplex/",
    linkLabel: "查看原厂规格",
  },
};

export function packageWeight(item) {
  return weights[item.productId ?? item.id];
}

export function pounds(value) {
  if (value == null) return "待实称";
  return (
    value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
      useGrouping: false,
    }) + " 磅"
  );
}

export function withKg(lb) {
  if (lb == null) return "待实称";
  return (
    pounds(lb) + "（约 " + (lb * 0.45359237).toFixed(lb < 1 ? 3 : 2) + " kg）"
  );
}

export function weightLabel(item) {
  const { label, lb } = packageWeight(item);
  return label + " " + pounds(lb);
}

export const validReading = (value) =>
  typeof value === "string" &&
  /^(?:\d{1,5}(?:\.\d{0,3})?|\.\d{1,3})$/.test(value) &&
  Number(value) > 0;

// Item measurements are per selected unit, including when a user picks one loose carton.
// Prorating a case is an estimate only; round after multiplying and summing.
export function lineWeight(item, quantity, readings = {}) {
  const pack = packageWeight(item);
  const raw = readings[item.id];
  const loose = pack.units > 1 && item.packUnit !== "箱";
  const measured = validReading(raw);
  const invalid = Boolean(raw) && !measured;
  const perUnit = measured
    ? Number(raw)
    : invalid || pack.lb == null
      ? null
      : pack.lb / (loose ? pack.units : 1);
  return {
    lb: perUnit == null ? null : perUnit * quantity,
    measured,
    invalid,
    loose: loose && !measured,
  };
}

// The forwarding carton and filler go around all retail packs in one parcel.
// A scale reading replaces this estimate; it is never added on top of it.
export const defaultBoxLb = 1;

export function shippingEstimate(lines, readings = {}) {
  let sum = 0;
  let loose = false;
  const missing = [];
  for (const { item, quantity } of lines) {
    const row = lineWeight(item, quantity, readings);
    if (row.lb == null) missing.push(item.shortName);
    else sum += row.lb;
    if (row.loose) loose = true;
  }
  const goodsLb = lines.length === missing.length ? null : sum;
  const estimatedExtra = readings.extra == null || readings.extra === "";
  const extra = estimatedExtra
    ? defaultBoxLb
    : validReading(readings.extra)
      ? Number(readings.extra)
      : null;
  const incomplete = goodsLb == null || missing.length > 0 || extra == null;
  const lb = incomplete ? null : goodsLb + extra;
  const goodsTitle = missing.length
    ? "商品含原包装（已知部分）"
    : "商品含原包装";
  const extraLabel = estimatedExtra
    ? "估重"
    : extra == null
      ? "请核对"
      : "按填写值";
  return {
    goodsLb,
    goodsTitle,
    lb,
    extra,
    estimatedExtra,
    extraLabel,
    missing,
    incomplete,
    summary: [
      goodsTitle + " " + withKg(goodsLb),
      "直邮外箱和填充物 " +
        (extra == null ? "重量无效" : pounds(extra)) +
        "（" +
        extraLabel +
        "，每包只计一次）",
      "打包后总重 " + (incomplete ? "待补重量" : withKg(lb)),
    ].join("\r\n"),
    notes: [
      ...(missing.length
        ? ["缺少 " + missing.join("、") + " 的原包装重量，请在清单中补填。"]
        : []),
      ...(loose ? ["散件按原箱重量比例估算。"] : []),
      "最终运费以承运商复核的打包实重为准。",
    ].join(""),
  };
}

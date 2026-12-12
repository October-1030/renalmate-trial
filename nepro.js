const carton = {
  brand: "ABBOTT",
  brandZh: "雅培",
  keywords: "CarbSteady",
  name: "Nepro 肾用蛋白营养奶",
  pack: "237 mL / 盒",
  packUnit: "盒",
  group: "肾用营养配方",
  allergens: "牛奶、大豆",
  protein: 19,
  calories: 420,
  sodium: 250,
  potassium: 225,
  phosphorus: 170,
  fluid: 237,
  carbs: 38,
  ingredients:
    "主要原料有水、玉米糖浆固体、酪蛋白酸盐、高油酸红花籽油、菜籽油、糖和乳蛋白分离物。含大豆卵磷脂，完整配料见该口味的原厂资料。",
  note: "用于透析人群的营养支持，请在医疗团队指导下使用。半乳糖血症患者不适用。",
};

// Each 237 mL carton was checked against its own Abbott formulation.
export const nepro = [
  {
    ...carton,
    id: "nepro",
    sku: "64803",
    shortName: "Nepro 香草",
    flavor: "香草味",
    image: "shop-nepro-vanilla.webp",
    tone: "blush",
    url: "https://www.abbottnutrition.com/our-products/nepro-with-carbsteady",
    labelUrl:
      "https://www.abbottnutrition.com/content/dam/an/abbottnutrition/pdf/product-guides/2025%20Abbott%20Nutrition%20Adult%20Product%20Reference.pdf#page=75",
  },
  {
    ...carton,
    id: "nepro-berry",
    sku: "64796",
    shortName: "Nepro 混合莓果",
    flavor: "混合莓果味",
    image: "shop-nepro-berry.webp",
    tone: "blush",
    url: "https://www.nepro.com/products/mixed-berry-carton",
  },
  {
    ...carton,
    id: "nepro-pecan",
    sku: "64798",
    shortName: "Nepro 奶油山核桃",
    flavor: "奶油山核桃味",
    image: "shop-nepro-pecan.webp",
    tone: "honey",
    url: "https://abbottstore.com/therapeutic-nutrition/nepro/nepro/nepro-with-carbsteady-shake/nepro-with-carbsteady-butter-pecan-8-fl-oz-tetra-case-of-24-64798.html",
  },
];

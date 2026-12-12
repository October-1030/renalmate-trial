const formula = {
  brand: "NESTLÉ HEALTH SCIENCE",
  brandZh: "雀巢",
  keywords: "Nestle",
  name: "NOVASOURCE Renal 肾用营养配方",
  group: "肾用营养配方",
  pack: "237 mL / 盒",
  packUnit: "盒",
  allergens: "牛奶、大豆",
  note: "厂商注明须在医疗团队指导下使用，半乳糖血症患者不适用。美国订货规格为每箱 24 盒。",
  url: "https://www.nestlemedicalhub.com/products/novasource-renal",
};

// Each entry uses the 237 mL column of its own US formula sheet.
export const novasource = [
  {
    ...formula,
    id: "novasource",
    sku: "4390030609",
    shortName: "雀巢 香草",
    flavor: "香草味",
    image: "shop-nova-vanilla.webp",
    tone: "ocean",
    protein: 22,
    calories: 475,
    sodium: 220,
    potassium: 230,
    phosphorus: 200,
    fluid: 237,
    carbs: 43,
    ingredients:
      "主要原料有水、玉米糖浆、菜籽油、乳源酪蛋白酸钠和酪蛋白酸钙、大豆分离蛋白及糖。完整配料见香草味厂商资料。",
    labelUrl:
      "https://www.nestlemedicalhub.com/product/generatepdf/296/630/461",
  },
  {
    ...formula,
    id: "novasource-strawberry",
    sku: "4390036922",
    shortName: "雀巢 草莓",
    flavor: "草莓味",
    image: "shop-nova-strawberry.webp",
    tone: "blush",
    protein: 22,
    calories: 475,
    sodium: 220,
    potassium: 230,
    phosphorus: 200,
    fluid: 237,
    carbs: 43,
    ingredients:
      "以水、玉米糖浆、菜籽油、乳源酪蛋白酸盐、大豆分离蛋白和糖为主要原料。草莓味配方列有天然及人工香料。",
    labelUrl:
      "https://www.nestlemedicalhub.com/product/generatepdf/296/632/461",
  },
  {
    ...formula,
    id: "novasource-cafe",
    sku: "4390018544",
    shortName: "雀巢 咖啡摩卡",
    flavor: "咖啡摩卡味",
    image: "shop-nova-cafe.webp",
    tone: "honey",
    protein: 22,
    calories: 475,
    sodium: 220,
    potassium: 230,
    phosphorus: 200,
    fluid: 237,
    carbs: 43,
    ingredients:
      "以水、玉米糖浆、菜籽油、乳源酪蛋白酸盐、大豆分离蛋白和糖为主要原料。咖啡摩卡味配方列有人工香料。",
    labelUrl:
      "https://www.nestlemedicalhub.com/product/generatepdf/296/631/461",
  },
];

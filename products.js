import { mason } from "./mason.js";
import { nepro } from "./nepro.js";
import { novasource } from "./novasource.js";

const prosource = {
  id: "prosource",
  sku: "11476",
  brand: "MEDTRITION",
  name: "ProSource 浓缩蛋白液",
  shortName: "ProSource",
  flavor: "原味",
  pack: "30 mL / 袋",
  packUnit: "袋",
  group: "浓缩蛋白液",
  image: "shop-prosource.webp",
  tone: "honey",
  allergens: "牛奶",
  protein: 15,
  calories: 60,
  sodium: 15,
  potassium: 14,
  phosphorus: 49,
  fluid: 30,
  carbs: 0,
  ingredients:
    "蛋白来源为水解胶原蛋白和乳清分离蛋白。原味配方含磷酸、磷酸钠和三氯蔗糖，完整配方见原厂资料。",
  note: "厂商将此配方用于补充蛋白质，需在医疗团队指导下使用，不能作为唯一营养来源。",
  url: "https://www.medtrition.com/wp-content/uploads/2025/07/ProductGuide-ProSourceNocarb.pdf",
};

const kate = {
  id: "kate-renal",
  keywords: "豌豆蛋白",
  brand: "KATE FARMS",
  name: "Renal Support 1.8 植物蛋白配方",
  shortName: "Kate Farms 香草",
  flavor: "香草味",
  upc: "811112030645",
  pack: "250 mL / 盒",
  packUnit: "盒",
  group: "肾用营养配方",
  image: "shop-kate.webp",
  tone: "honey",
  allergens: "含豌豆蛋白和椰子来源的中链甘油三酯。请核对完整配料。",
  protein: 20,
  calories: 450,
  sodium: 250,
  potassium: 250,
  phosphorus: 210,
  fluid: 250,
  carbs: 43,
  ingredients:
    "蛋白质来自有机豌豆。其他原料包括糙米糖浆固体、葵花籽油、龙舌兰糖浆和椰子来源的中链甘油三酯。",
  note: "本款为美国版成人肾用植物蛋白配方。请在医疗团队指导下使用，其他地区的配方和规格可能不同。",
  url: "https://katefarmsmedical.com/products/renal-support-1-8-vanilla/",
  labelUrl:
    "https://a.storyblok.com/f/291244382230735/1009491x1009491/1cd60bae0a/pds_renal1-8vanilla_041725_us-s18-00001_tetra-only_digital.pdf",
};

const dialyvite = {
  id: "dialyvite-800",
  highlights: ["叶酸", "维生素 C"],
  brand: "HILLESTAD PHARMACEUTICALS",
  name: "Dialyvite 800 复合维生素",
  shortName: "Dialyvite 800",
  sku: "HP20",
  flavor: "普通片",
  pack: "100 片 / 瓶",
  packUnit: "瓶",
  group: "肾用维生素",
  kind: "vitamin",
  image: "shop-dialyvite.webp",
  tone: "ocean",
  serving: "每份 1 片",
  vitamins: [
    ["维生素 C", 60, "mg"],
    ["维生素 B₁", 1.5, "mg"],
    ["维生素 B₂", 1.7, "mg"],
    ["烟酰胺", 20, "mg"],
    ["维生素 B₆", 10, "mg"],
    ["叶酸", 800, "μg"],
    ["维生素 B₁₂", 6, "μg"],
    ["生物素", 300, "μg"],
    ["泛酸", 10, "mg"],
  ],
  ingredients:
    "维生素 B₁₂ 为甲钴胺。标签中 800 μg 叶酸相当于 1,333 μg 膳食叶酸当量。辅料包括微晶纤维素、淀粉和硬脂酸钙等。",
  allergens: "请核对瓶身配料和过敏原声明。",
  note: "本页为美国 HP20 普通片。请确认瓶身型号，切勿自行替换处方品种或叠加其他复合维生素。",
  url:
    import.meta.env?.VITE_PUBLIC_TRIAL === "true"
      ? null
      : "https://www.dialyvite.com/dialyvite%20800.html",
};

const renaplex = {
  id: "renaplex",
  highlights: ["锌", "叶酸"],
  brand: "NEPHRO-TECH",
  name: "RenaPlex 复合维生素",
  shortName: "RenaPlex",
  flavor: "基础款含锌",
  pack: "100 片 / 瓶",
  packUnit: "瓶",
  group: "肾用维生素",
  kind: "vitamin",
  image: "shop-renaplex.webp",
  tone: "blush",
  serving: "每份 1 片",
  vitamins: [
    ["维生素 C", 60, "mg"],
    ["维生素 B₁", 1.5, "mg"],
    ["维生素 B₂", 1.7, "mg"],
    ["维生素 B₆", 10, "mg"],
    ["维生素 B₁₂", 6, "μg"],
    ["泛酸", 10, "mg"],
    ["生物素", 300, "μg"],
    ["烟酰胺", 20, "mg"],
    ["锌", 12.5, "mg"],
    ["叶酸", 800, "μg"],
  ],
  ingredients:
    "维生素 B₁₂ 为氰钴胺。辅料包括微晶纤维素、硬脂酸和黄色 6 号色素等。",
  allergens: "厂商页面未单列过敏原，请核对实物标签。",
  note: "请认准 RenaPlex 基础款。RenaPlex-D 的成分不同，请先向透析团队确认具体版本。",
  url:
    import.meta.env?.VITE_PUBLIC_TRIAL === "true"
      ? null
      : "https://nephrotech.com/product/renaplex/",
};

// A family shares one card. Each selection keeps its own photo, label and inquiry ID.
export const families = [
  [mason],
  nepro,
  novasource,
  [kate],
  [prosource],
  [dialyvite],
  [renaplex],
];
export const products = families.flat();
export const itemLabel = (item) =>
  [
    item.brand,
    item.name,
    item.flavor,
    item.pack,
    item.sku && "货号 " + item.sku,
    item.upc && "UPC " + item.upc,
  ]
    .filter(Boolean)
    .join(" · ");

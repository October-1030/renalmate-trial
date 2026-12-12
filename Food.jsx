import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowDownWideNarrow,
  Bookmark,
  Clock3,
  ExternalLink,
  Flame,
  Minus,
  Plus,
  Search,
  Utensils,
  X,
} from "lucide-react";
import { homeRecipes } from "./chinese-food";
import "./food.css";

const baseUrl = "https://davita.com/diet-nutrition/recipes/";
const imageBase = `${import.meta.env.BASE_URL}images/`;

export const recipes = [
  ...homeRecipes.map((recipe) => ({
    ...recipe,
    image: imageBase + "recipe-" + recipe.id + ".webp",
  })),
  {
    id: "salmon",
    title: "柠香莳萝烤三文鱼",
    category: "主菜",
    minutes: 25,
    image: `${imageBase}recipe-salmon.webp`,
    protein: 23,
    sodium: 190,
    potassium: 439,
    phosphorus: 280,
    kcal: 294,
    fluid: null,
    source: baseUrl + "seafood/citrus-salmon/",
    originalTitle: "Citrus Salmon",
    portion: "熟鱼肉约 85 克",
    yield: 6,
    ingredients:
      "三文鱼柳 680 克，大蒜 2 瓣，柠檬汁 1½ 汤匙，橄榄油 2 汤匙。黄油、第戎芥末酱和酸豆各 1 汤匙，干罗勒、干莳萝各 1 茶匙，辣椒粉少许。",
    steps: [
      "蒜压碎后，与油、黄油、柠檬汁及其余调味料煮开，小火煮约 5 分钟。",
      "将鱼皮朝下放在折起边缘的锡纸上，淋酱，盖好烤架烤约 12 分钟至熟。分成 6 份。",
    ],
    allergens: "鱼类、乳制品、芥末",
  },
  {
    id: "salad",
    title: "黄瓜番茄鲜蔬沙拉",
    category: "配菜",
    minutes: 10,
    image: `${imageBase}recipe-salad.webp`,
    protein: 1,
    sodium: 17,
    potassium: 224,
    phosphorus: 24,
    kcal: 24,
    fluid: null,
    source: baseUrl + "salads-dressings/summer-salad/",
    originalTitle: "Summer Salad",
    portion: "¾ 美制量杯",
    yield: 4,
    ingredients: "中等番茄 1 个、中等黄瓜 ¼ 根、球生菜 3 杯、中等胡萝卜 1 根。",
    steps: [
      "将食材洗净。番茄切块，黄瓜切成薄片，生菜与胡萝卜切丝。",
      "拌匀后分装成 4 份。若另加沙拉酱，可按用量单独记录营养。",
    ],
    allergens: "如另加沙拉酱，请查看其配料。",
  },
  {
    id: "rice",
    title: "鲜虾时蔬蛋炒饭",
    category: "主食",
    minutes: 20,
    image: `${imageBase}recipe-rice.webp`,
    protein: 16,
    sodium: 271,
    potassium: 285,
    phosphorus: 218,
    kcal: 421,
    fluid: null,
    source: baseUrl + "pasta-rice-grains/shrimp-fried-rice/",
    originalTitle: "Shrimp Fried Rice",
    portion: "1½ 美制量杯",
    yield: 4,
    ingredients:
      "熟长粒米饭 4 杯，熟虾仁 ½ 杯，冷冻青豆胡萝卜 1 杯，鸡蛋 4 个，洋葱 ¾ 杯，大蒜 1 瓣，姜 1 汤匙，葱花 3 汤匙，花生油 5 汤匙，盐 ¼ 茶匙，黑胡椒 ¾ 茶匙。",
    steps: [
      "将葱、姜、蒜及洋葱切碎。用部分油炒香配料，加入虾仁与蔬菜炒热后盛出。",
      "将鸡蛋炒熟盛出。锅内加油炒热米饭，加入盐和黑胡椒。",
      "虾仁、蔬菜及鸡蛋回锅，拌匀并充分加热，再分成 4 份。",
    ],
    allergens: "甲壳类、鸡蛋、花生",
  },
  {
    id: "pancakes",
    title: "原味牛奶松饼",
    category: "主食",
    minutes: 30,
    image: `${imageBase}recipe-pancakes.webp`,
    protein: 6,
    sodium: 258,
    potassium: 127,
    phosphorus: 102,
    kcal: 173,
    fluid: null,
    source: baseUrl + "breakfast-brunch/pancakes/",
    originalTitle: "Pancakes",
    portion: "中等松饼 2 张",
    yield: 9,
    ingredients:
      "普通面粉 2 杯，1% 低脂牛奶 2 杯，鸡蛋 2 个，植物油 2 汤匙，醋和糖各 1 汤匙，小苏打 1 茶匙，盐 ⅓ 茶匙。",
    steps: [
      "将醋和牛奶混合静置约 5 分钟。鸡蛋打发，加入牛奶和油拌匀。",
      "拌入面粉、糖、小苏打和盐。热锅喷少量油，每张倒入约 ¼ 杯面糊，出现气泡时翻面煎熟。",
    ],
    allergens: "小麦、鸡蛋、乳制品",
  },
  {
    id: "berries",
    title: "罗勒草莓蓝莓杯",
    category: "加餐",
    minutes: 70,
    image: `${imageBase}recipe-berries.webp`,
    protein: 1,
    sodium: 10,
    potassium: 160,
    phosphorus: 25,
    kcal: 65,
    fluid: null,
    source: baseUrl + "salads-dressings/mixed-berry-and-basil-fruit-salad/",
    originalTitle: "Mixed Berry and Basil Fruit Salad",
    portion: "¾ 美制量杯",
    yield: 4,
    ingredients:
      "草莓 2 杯，蓝莓 1 杯，罗勒叶 10 片，Almond Breeze 杏仁椰奶 ¼ 杯，白色香醋 2 汤匙，糖 1 汤匙。",
    steps: [
      "将杏仁椰奶、香醋和糖拌匀。草莓切块，与蓝莓一同拌入。",
      "盖好冷藏 1 小时，食用前加入切细的罗勒叶。",
    ],
    allergens: "杏仁、椰子",
  },
  {
    id: "apple",
    title: "蜂蜜肉桂暖苹果",
    category: "加餐",
    minutes: 12,
    image: `${imageBase}recipe-apple.webp`,
    protein: 0,
    sodium: 1,
    potassium: 168,
    phosphorus: 11,
    kcal: 184,
    fluid: null,
    source: baseUrl + "desserts/quick-microwaved-cinnamon-apples/",
    originalTitle: "Quick Microwaved Cinnamon Apples",
    portion: "中等苹果 1 个（含配料）",
    yield: 2,
    ingredients:
      "中等苹果 2 个，蜂蜜 4 茶匙，肉桂粉 ¼ 茶匙，肉豆蔻粉 ⅛ 茶匙，Reddi-Wip 乳制奶油顶饰 ½ 杯。",
    steps: [
      "洗净苹果，去核，削去顶部部分果皮。放入适合微波炉的深碗，在果心加入蜂蜜和香料。",
      "加盖微波加热约 6 分钟至苹果软熟，根据微波炉功率调整时间。食用时均分奶油顶饰。",
    ],
    allergens: "乳制品",
  },
];

const favoriteKey = "renal-care:recipe-favorites:v1";
const favoriteEvent = "renal-recipe-favorites";
function readFavorites() {
  try {
    const ids = JSON.parse(localStorage.getItem(favoriteKey) || "[]");
    return Array.isArray(ids)
      ? ids.filter((id) => recipes.some((recipe) => recipe.id === id))
      : [];
  } catch {
    return [];
  }
}

export function useRecipeFavorites() {
  const [favorites, setFavorites] = useState(readFavorites);
  useEffect(() => {
    const refresh = () => setFavorites(readFavorites());
    const useLocal = (event) => setFavorites(event.detail);
    window.addEventListener("storage", refresh);
    window.addEventListener(favoriteEvent, useLocal);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(favoriteEvent, useLocal);
    };
  }, []);
  const toggleFavorite = (id) => {
    const next = favorites.includes(id)
      ? favorites.filter((item) => item !== id)
      : [...favorites, id];
    setFavorites(next);
    try {
      localStorage.setItem(favoriteKey, JSON.stringify(next));
    } catch {
      /* Current session still works. */
    }
    window.dispatchEvent(new CustomEvent(favoriteEvent, { detail: next }));
  };
  return { favorites, toggleFavorite };
}

const nutrients = [
  { key: "protein", name: "蛋白质", unit: "g" },
  { key: "sodium", name: "钠", unit: "mg" },
  { key: "potassium", name: "钾", unit: "mg" },
  { key: "phosphorus", name: "磷", unit: "mg" },
  { key: "kcal", name: "能量", unit: "kcal" },
];

const minerals = [
  ["potassium", "钾"],
  ["phosphorus", "磷"],
  ["sodium", "钠"],
];
const commonAmounts = [0.5, 1, 2];

function IngredientList({ recipe, servings, setServings }) {
  return (
    <>
      <div className="rc-ingredients-title">
        <h3>食材用量</h3>
        <div role="group" aria-label="备菜份数">
          {[1, recipe.yield].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === servings}
              onClick={() => setServings(n)}
            >
              {n} 份
            </button>
          ))}
        </div>
      </div>
      <dl className="rc-ingredients">
        {recipe.foods.map(({ key, name, grams }) => (
          <div key={key}>
            <dt>{name}</dt>
            <dd>{Number(((grams * servings) / recipe.yield).toFixed(2))} 克</dd>
          </div>
        ))}
      </dl>
      <p className="rc-ingredient-tip">
        按这份用量可做{recipe.portions[servings === 1 ? 1 : 2]}
        。备菜份数与上方的实际食用量分开计算。
      </p>
    </>
  );
}

function RecipeSource({ recipe }) {
  if (!recipe.foods)
    return (
      <footer className="rc-source">
        <a href={recipe.source} target="_blank" rel="noreferrer">
          查看 DaVita 原食谱 <ExternalLink size={13} />
        </a>
        <p>营养数值按原方估算，可与个人饮食目标对照。配图为菜品示意。</p>
      </footer>
    );
  return (
    <footer className="rc-source">
      <details>
        <summary>营养估算方法与食材来源</summary>
        <p>
          按食材可食部的克重换算，合计后除以 {recipe.yield}{" "}
          得出每份估算值。油和调料按配方全量计入，未扣除焯水、弃汤等造成的损失。品种、用盐量和实际做法都会影响结果。
        </p>
        <p>
          点击食材查阅成分数据。
          {recipe.items.winterMelon
            ? "冬瓜采用台湾食药署的去皮生冬瓜平均值，其他食材"
            : "食材"}
          采用美国农业部 FoodData Central 数据。
        </p>
        <div className="rc-source-items">
          {recipe.foods.map(({ name, key, fdc, tfda }) => (
            <a
              key={key}
              href={
                tfda
                  ? "https://data.gov.tw/dataset/8543"
                  : "https://fdc.nal.usda.gov/food-details/" +
                    fdc +
                    "/nutrients"
              }
              target="_blank"
              rel="noreferrer"
            >
              {name.split("（")[0]}
              {tfda && " · 台湾食药署 食品营养成分资料集 " + tfda}
              <ExternalLink size={12} />
            </a>
          ))}
        </div>
      </details>
      <p>
        肾伴家常食谱，配图为示意。请按透析团队给出的个人目标选菜和确定份量。
      </p>
    </footer>
  );
}

export function RecipeDialog({ recipe, onClose, onLog }) {
  const dialog = useRef(null);
  const [portion, setPortion] = useState("1");
  const [liquid, setLiquid] = useState("");
  const [servings, setServings] = useState(recipe?.yield);
  const { favorites, toggleFavorite } = useRecipeFavorites();
  useEffect(() => {
    if (!recipe) return;
    setPortion("1");
    setLiquid("");
    setServings(recipe.yield);
    const element = dialog.current;
    element.showModal();
    const priorOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = priorOverflow;
    };
  }, [recipe]);
  if (!recipe) return null;
  const amount = Number(portion);
  const valid = Number.isFinite(amount) && amount >= 0.01 && amount <= 100;
  const scaled = (key) =>
    valid && Number.isFinite(recipe[key])
      ? Math.round(recipe[key] * amount * 100) / 100
      : null;
  const saved = favorites.includes(recipe.id);
  function record(event) {
    event.preventDefault();
    if (!valid || !onLog) return;
    const values = Object.fromEntries(
      [...nutrients.map((nutrient) => nutrient.key), "fluid"].map((key) => [
        key,
        scaled(key),
      ]),
    );
    onLog({
      type: "meal",
      name: recipe.title + " · " + amount + " 份",
      ...(recipe.portions && commonAmounts.includes(amount)
        ? { portion: recipe.portions[commonAmounts.indexOf(amount)] }
        : {}),
      ...values,
      fluid: liquid === "" ? values.fluid : Number(liquid),
    });
    onClose();
  }
  return (
    <dialog
      className="rc-recipe-dialog"
      ref={dialog}
      aria-labelledby="rc-recipe-name"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <article className="rc-dialog-interior">
        <div className="rc-dialog-cover">
          <img src={recipe.image} alt={recipe.title + "菜品示意"} />
          <button
            className="rc-float-close"
            onClick={onClose}
            aria-label="关闭食谱"
          >
            <X size={20} />
          </button>
        </div>
        <div className="rc-dialog-content">
          <div className="rc-dialog-title">
            <div>
              <span className="rc-dish-category">
                {recipe.foods && "中式家常 · "}
                {recipe.category}
              </span>
              <h2 id="rc-recipe-name">{recipe.title}</h2>
            </div>
            <button
              className={"rc-dialog-favorite" + (saved ? " rc-active" : "")}
              aria-label={saved ? "取消收藏食谱" : "收藏食谱"}
              aria-pressed={saved}
              onClick={() => toggleFavorite(recipe.id)}
            >
              <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
          <div className="rc-recipe-meta">
            <span>
              <Clock3 size={15} />约 {recipe.minutes} 分钟
            </span>
            <span>
              <Utensils size={15} />
              每份为{recipe.portion}
            </span>
          </div>
          <form className="rc-portion-form" onSubmit={record}>
            <div className="rc-portion-head">
              <label htmlFor="rc-portion">实际吃了多少？</label>
              <div className="rc-stepper">
                <button
                  type="button"
                  aria-label="减少半份"
                  disabled={amount <= 0.5}
                  onClick={() =>
                    setPortion(
                      String(
                        Math.max(0.5, Math.round((amount - 0.5) * 100) / 100),
                      ),
                    )
                  }
                >
                  <Minus size={15} />
                </button>
                <input
                  id="rc-portion"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="100"
                  step="any"
                  value={portion}
                  onChange={(event) => setPortion(event.target.value)}
                  required
                  aria-label="实际食用份数"
                />
                <span>份</span>
                <button
                  type="button"
                  aria-label="增加半份"
                  disabled={amount >= 100}
                  onClick={() =>
                    setPortion(
                      String(
                        Math.min(100, Math.round((amount + 0.5) * 100) / 100),
                      ),
                    )
                  }
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
            {recipe.portions && (
              <div
                className="rc-quick-portions"
                role="group"
                aria-label="常用食用量"
              >
                {recipe.portions.map((text, index) => {
                  const fraction = commonAmounts[index];
                  return (
                    <button
                      key={text}
                      type="button"
                      aria-pressed={amount === fraction}
                      onClick={() => setPortion(String(fraction))}
                    >
                      {text}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="rc-amount-note">
              以下为所选份量的估算值
              {recipe.portions?.[2] === "整盘" ? "，整盘按 2 份计算。" : "。"}
            </p>
            <div
              className="rc-nutrient-grid"
              aria-live="polite"
              aria-label="所选份量营养估算"
            >
              {nutrients.map(({ key, name, unit }) => (
                <div key={key}>
                  <span>{name}</span>
                  <strong>
                    {scaled(key) ?? "—"} <small>{unit}</small>
                  </strong>
                </div>
              ))}
            </div>
            {recipe.fluidNote && (
              <p className="rc-fluid-note">{recipe.fluidNote}</p>
            )}
            <label className="rc-meal-fluid">
              本次液体（mL）
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={liquid}
                onChange={(e) => setLiquid(e.target.value)}
                placeholder="选填，未知留空"
              />
            </label>
            <button className="rc-log-button" type="submit" disabled={!valid}>
              <Plus size={17} />
              计入今日饮食
            </button>
          </form>
          <section className="rc-detail-section">
            {recipe.foods ? (
              <IngredientList
                recipe={recipe}
                servings={servings}
                setServings={setServings}
              />
            ) : (
              <>
                <h3>
                  食材 <small>原方共 {recipe.yield} 份</small>
                </h3>
                <p>{recipe.ingredients}</p>
              </>
            )}
          </section>
          <section className="rc-detail-section">
            <h3>做法{recipe.foods && <small>按 {servings} 份备菜</small>}</h3>
            <ol>
              {recipe.steps.map((step, index) => (
                <li key={index}>
                  {typeof step === "function" ? step(servings) : step}
                </li>
              ))}
            </ol>
          </section>
          <section className="rc-detail-section">
            <h3>过敏原核对</h3>
            <p>{recipe.allergens}</p>
          </section>
          <RecipeSource recipe={recipe} />
          <button type="button" className="rc-return" onClick={onClose}>
            返回浏览
          </button>
        </div>
      </article>
    </dialog>
  );
}

export default function Food({
  onLog,
  notify,
  initialRecipe,
  onRecipeConsumed,
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("全部");
  const [onlySaved, setOnlySaved] = useState(false);
  const [chineseOnly, setChineseOnly] = useState(false);
  const [sortBy, setSortBy] = useState("");
  const [selected, setSelected] = useState(null);
  const { favorites, toggleFavorite } = useRecipeFavorites();
  useEffect(() => {
    if (!initialRecipe) return;
    const match = recipes.find(
      (recipe) => recipe.id === (initialRecipe.id || initialRecipe),
    );
    if (match) setSelected(match);
    onRecipeConsumed?.();
  }, [initialRecipe, onRecipeConsumed]);
  const keywords = query.trim().toLowerCase().split(/\s+/);
  const filtered = recipes.filter(
    (recipe) =>
      (!onlySaved || favorites.includes(recipe.id)) &&
      (!chineseOnly || recipe.foods) &&
      (category === "全部" || recipe.category === category) &&
      keywords.every((word) =>
        [
          recipe.title,
          recipe.ingredients,
          recipe.originalTitle,
          recipe.aliases,
          recipe.category,
        ]
          .join(" ")
          .toLowerCase()
          .includes(word),
      ),
  );
  if (sortBy)
    filtered.sort((a, b) => {
      if (a[sortBy] == null || b[sortBy] == null)
        return Number(a[sortBy] == null) - Number(b[sortBy] == null);
      return (a[sortBy] - b[sortBy]) * (sortBy === "protein" ? -1 : 1);
    });
  function resetFilters() {
    setQuery("");
    setCategory("全部");
    setOnlySaved(false);
    setChineseOnly(false);
    setSortBy("");
  }
  return (
    <div className="rc-food-page">
      <header className="rc-food-heading">
        <div>
          <h1>饮食管理</h1>
          <p>
            {recipes.length} 道食谱，含 {homeRecipes.length} 道中式家常菜
          </p>
        </div>
        <button
          className={"rc-saved-tab" + (onlySaved ? " rc-active" : "")}
          aria-pressed={onlySaved}
          onClick={() => {
            resetFilters();
            setOnlySaved(!onlySaved);
          }}
        >
          <Bookmark size={17} fill={onlySaved ? "currentColor" : "none"} />
          我的收藏 <span>{favorites.length}</span>
        </button>
      </header>
      <section className="rc-library">
        <div className="rc-library-head">
          <h2>{onlySaved ? "收藏的食谱" : "食谱库"}</h2>
          <label className="rc-search">
            <Search size={17} />
            <input
              type="search"
              aria-label="搜索菜名或食材"
              placeholder="菜名或食材"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="rc-filters" role="group" aria-label="筛选食谱类别">
          {["全部", "早餐", "主菜", "配菜", "主食", "加餐"].map((item) => (
            <button
              key={item}
              aria-pressed={category === item}
              className={category === item ? "rc-selected" : ""}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="rc-refine">
          <label className="rc-chinese">
            <input
              type="checkbox"
              checked={chineseOnly}
              onChange={(e) => setChineseOnly(e.target.checked)}
            />
            只看中式
          </label>
          <label className="rc-sort">
            <ArrowDownWideNarrow size={16} />
            <select
              aria-label="食谱排序"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="">默认排序</option>
              {minerals.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}从低到高
                </option>
              ))}
              <option value="protein">蛋白质从高到低</option>
              <option value="minutes">用时从短到长</option>
            </select>
          </label>
        </div>
        <p className="rc-results" aria-live="polite">
          已找到 {filtered.length} 道 · 每份营养估算，钾、磷、钠单位为 mg
        </p>
        {filtered.length ? (
          <div className="rc-recipe-grid">
            {filtered.map((recipe) => {
              const saved = favorites.includes(recipe.id);
              return (
                <article className="rc-recipe-card" key={recipe.id}>
                  <button
                    type="button"
                    className="rc-card-open"
                    onClick={() => setSelected(recipe)}
                    aria-label={"查看" + recipe.title + "食谱"}
                  >
                    <img src={recipe.image} alt={recipe.title} loading="lazy" />
                    <div className="rc-card-body">
                      <div className="rc-card-sub">
                        <span className="rc-dish-category">
                          {recipe.category}
                        </span>
                        <span>
                          <Clock3 size={13} />约 {recipe.minutes} 分钟
                        </span>
                      </div>
                      <h3>{recipe.title}</h3>
                      {recipe.portions && (
                        <p className="rc-portion-size">
                          每份 {recipe.portions[1]}
                        </p>
                      )}
                      <div className="rc-card-bottom">
                        <span>
                          <Flame size={14} /> {recipe.kcal} kcal
                        </span>
                        <span>蛋白质 {recipe.protein} g</span>
                        <ArrowUpRight size={16} />
                      </div>
                      <div className="rc-minerals">
                        {minerals.map(([key, label]) => (
                          <span
                            key={key}
                            className={sortBy === key ? "rc-focus" : ""}
                          >
                            {label}
                            <b>{recipe[key] ?? "—"}</b>
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    className={"rc-fav-button" + (saved ? " rc-active" : "")}
                    aria-pressed={saved}
                    aria-label={(saved ? "取消收藏" : "收藏") + recipe.title}
                    onClick={() => {
                      toggleFavorite(recipe.id);
                      notify?.(saved ? "已取消收藏" : "已收藏食谱");
                    }}
                  >
                    <Bookmark
                      size={17}
                      fill={saved ? "currentColor" : "none"}
                    />
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rc-empty">
            <div>
              {onlySaved ? <Bookmark size={27} /> : <Search size={27} />}
            </div>
            <h3>
              {onlySaved && favorites.length === 0
                ? "还没有收藏食谱"
                : "没有找到符合条件的食谱"}
            </h3>
            <p>
              {onlySaved && favorites.length === 0
                ? "点击食谱上的书签，即可在这里找到它。"
                : "试试其他食材，或查看全部食谱。"}
            </p>
            <button onClick={resetFilters}>查看全部食谱</button>
          </div>
        )}
      </section>
      {selected && (
        <RecipeDialog
          recipe={selected}
          onClose={() => setSelected(null)}
          onLog={onLog}
        />
      )}
    </div>
  );
}

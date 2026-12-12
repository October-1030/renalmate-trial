import { ingredients } from "./food-ingredients.js";
import { mains } from "./chinese-mains.js";
import { sides } from "./chinese-sides.js";
import { staples } from "./chinese-staples.js";

// Each new recipe specifies all weighed ingredients for the entire dish.
// Only round after adding the ingredients and dividing by the number of servings.
const fields = ["protein", "sodium", "potassium", "phosphorus", "kcal"];
export function estimateServing(items, servings) {
  const amounts = Object.entries(items);
  return Object.fromEntries(
    fields.map((key) => {
      let total = 0;
      for (const [id, grams] of amounts) {
        const value = ingredients[id]?.[key];
        if (!Number.isFinite(value)) return [key, null];
        total += (value * grams) / 100;
      }
      const factor = key === "protein" ? 10 : 1;
      return [key, Math.round((total / servings) * factor) / factor];
    }),
  );
}

const servingOptions = {
  "cn-dumplings": ["4 个", "8 个", "16 个"],
  "cn-crepes": ["半张", "1 张", "2 张"],
  "cn-radish-cake": ["1 个", "2 个", "4 个"],
  "cn-spring-roll": ["1 卷", "2 卷", "4 卷"],
};
const foodTerms = {
  chicken: "鸡肉 鸡胸 鸡丁",
  egg: "鸡蛋",
  pork: "猪肉 瘦肉",
  tomato: "西红柿",
  cabbage: "包菜 卷心菜 洋白菜 高丽菜",
  pepper: "青椒 菜椒",
  flour: "面粉 面食",
  cauliflower: "菜花 花椰菜",
};

function homeRecipe(recipe) {
  const foods = Object.entries(recipe.items).map(([key, grams]) => ({
    ...ingredients[key],
    key,
    grams,
  }));
  const plate = recipe.category === "主菜" || recipe.category === "配菜";
  return {
    ...recipe,
    ...estimateServing(recipe.items, recipe.yield),
    foods,
    ingredients: foods
      .map(({ name, key }) => name + " " + (foodTerms[key] || ""))
      .join(" "),
    portions:
      servingOptions[recipe.id] ||
      (plate ? ["¼ 盘", "半盘", "整盘"] : ["半碗", "1 碗", "2 碗"]),
    fluid: null,
  };
}

// Interleave the three groups so the first screen offers different cooking ideas.
export const homeRecipes = mains.flatMap((main, index) =>
  [main, staples[index], sides[index]].map(homeRecipe),
);

export function dailyRecipes(recipes, day, rotation = 0) {
  const dayIndex = Math.floor(Date.parse(day + "T00:00:00Z") / 86400000);
  const offset = ((dayIndex + rotation) % mains.length) * 3;
  return recipes.slice(offset, offset + 3);
}

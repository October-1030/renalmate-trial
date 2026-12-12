import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { dailyRecipes, estimateServing, homeRecipes } from "./chinese-food.js";

test("Each Chinese recipe has ingredients, a unique photo and a complete nutrition estimate", () => {
  const ids = new Set(homeRecipes.map((recipe) => recipe.id));
  assert.equal(ids.size, 27);
  assert.equal(ids.size, homeRecipes.length);
  for (const dish of homeRecipes) {
    assert.ok(
      existsSync(
        new URL("./public/images/recipe-" + dish.id + ".webp", import.meta.url),
      ),
      dish.id,
    );
    assert.equal(dish.yield, 2);
    assert.ok(
      dish.portions.length === 3 && dish.foods.length > 0 && dish.allergens,
    );
    for (const food of dish.foods) {
      assert.ok(
        food.name && (food.fdc || food.tfda) && food.grams > 0,
        dish.id,
      );
      for (const field of [
        "protein",
        "sodium",
        "potassium",
        "phosphorus",
        "kcal",
      ]) {
        assert.ok(
          Number.isFinite(food[field]) && food[field] >= 0,
          food.name + " " + field,
        );
        assert.ok(Number.isFinite(dish[field]), dish.title + " " + field);
      }
    }
    for (const servings of [1, 2]) {
      for (const step of dish.steps) {
        const text = typeof step === "function" ? step(servings) : step;
        assert.ok(text.length > 0 && !/NaN|undefined/.test(text), dish.title);
      }
    }
  }
});

test("Salt contributes sodium, and absent data is never treated as zero", () => {
  assert.equal(estimateServing({ salt: 0.8 }, 2).sodium, 155);
  assert.equal(estimateServing({ salt: 0.8, unknown: 30 }, 2).sodium, null);
  assert.equal(estimateServing({ oil: 10 }, 2).sodium, 0);
  assert.equal(estimateServing({ winterMelon: 100 }, 1).potassium, 165);
});

test("Dumplings use the same yield for cooking and logging", () => {
  const dish = homeRecipes.find((recipe) => recipe.id === "cn-dumplings");
  assert.deepEqual(dish.portions, ["4 个", "8 个", "16 个"]);
  for (const servings of [1, 2]) {
    const steps = dish.steps
      .map((step) => (typeof step === "function" ? step(servings) : step))
      .join("");
    assert.ok(steps.includes(8 * servings + " 个饺子"));
  }
  assert.equal(dish.protein, 17.5);
  assert.equal(dish.sodium, 189);
});

test("Nine homepage rotations cover every new recipe exactly once", () => {
  const ids = new Set();
  for (let i = 0; i < 9; i++) {
    const choices = dailyRecipes(homeRecipes, "2026-12-11", i);
    assert.equal(choices.length, 3);
    choices.forEach((dish) => ids.add(dish.id));
  }
  assert.equal(ids.size, homeRecipes.length);
});

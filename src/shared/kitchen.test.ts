import { describe, expect, it } from 'vitest';
import db from '../data/foods-il.json';
import { INGREDIENT, INGREDIENTS } from '../data/ingredients';
import { RECIPES } from '../data/recipes';
import type { FoodsIL } from './food';
import { kosherOf, kosherProblem, per100Of, recipeNutrition } from './kitchen';

const DB = db as unknown as FoodsIL;
const HE = /[֐-׿]/;

describe('Kitchen ingredients', () => {
  it('every ingredient is in the MoH database (or has its own sourced values)', () => {
    for (const i of INGREDIENTS) {
      const p = per100Of(DB, i);
      expect(p, i.id).not.toBeNull();
      expect(HE.test(i.he), i.id).toBe(true);
    }
    expect(new Set(INGREDIENTS.map((i) => i.id)).size).toBe(INGREDIENTS.length);
  });
  it('kosher types are right for the basics', () => {
    const k = (id: string) => INGREDIENT.get(id)!.kosher;
    expect([k('chicken-breast'), k('beef-ground'), k('chicken-broth')]).toEqual(['meat', 'meat', 'meat']);
    expect([k('butter'), k('cottage'), k('milk')]).toEqual(['dairy', 'dairy', 'dairy']);
    expect([k('margarine'), k('salmon'), k('egg'), k('soy-drink'), k('coconut-milk')]).toEqual(['parve', 'parve', 'parve', 'parve', 'parve']);
  });
  it('swaps point to real ingredients and never break kosher (no dairy for meat)', () => {
    for (const i of INGREDIENTS)
      for (const s of i.swaps ?? []) {
        const o = INGREDIENT.get(s);
        expect(o, `${i.id} -> ${s}`).toBeDefined();
        if (i.kosher !== 'dairy') expect(o!.kosher === 'dairy' && i.kosher === 'parve' ? 'ok' : o!.kosher === 'dairy' ? 'bad' : 'ok', `${i.id} -> ${s}`).toBe('ok');
      }
  });
});

describe('Kitchen recipes', () => {
  it('has at least 60 recipes with unique ids', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length);
  });
  it('uses only known ingredients, real amounts, and both languages', () => {
    for (const r of RECIPES) {
      expect(HE.test(r.he), r.id).toBe(true);
      expect(r.en.length, r.id).toBeGreaterThan(2);
      expect(r.steps.length, r.id).toBeGreaterThan(0);
      for (const s of r.steps) {
        expect(HE.test(s.he), r.id).toBe(true);
        expect(s.en.length, r.id).toBeGreaterThan(5);
      }
      for (const [id, g] of r.ing) {
        expect(INGREDIENT.has(id), `${r.id}: ${id}`).toBe(true);
        expect(g, `${r.id}: ${id}`).toBeGreaterThan(0);
      }
      // Step timers fit in the total time (some steps run side by side).
      const timers = r.steps.reduce((a, s) => a + (s.min ?? 0), 0);
      expect(timers, r.id).toBeLessThanOrEqual(r.time + 20);
    }
  });
  it("the total time is never shorter than the recipe's own step timers", () => {
    for (const r of RECIPES) {
      const timers = r.steps.reduce((a, s) => a + (s.min ?? 0), 0);
      expect(r.time, r.id).toBeGreaterThanOrEqual(timers);
    }
  });
  it('is kosher: never meat with dairy, never fish with meat or dairy', () => {
    for (const r of RECIPES) {
      expect(kosherProblem(r, INGREDIENT), r.id).toBeNull();
      const fish = r.ing.some(([id]) => INGREDIENT.get(id)!.group === 'fish');
      if (fish) expect(kosherOf(r, INGREDIENT), r.id).toBe('parve');
    }
    expect(kosherProblem({ ing: [['beef-ground', 100], ['butter', 10]] }, INGREDIENT)).toBe('meat+dairy');
    expect(kosherOf({ ing: [['chicken-breast', 100], ['margarine', 10]] }, INGREDIENT)).toBe('meat');
  });
  it('every kosher type and meal is covered', () => {
    const kinds = new Set(RECIPES.map((r) => kosherOf(r, INGREDIENT)));
    expect([...kinds].sort()).toEqual(['dairy', 'meat', 'parve']);
    for (const m of ['breakfast', 'lunch', 'dinner', 'snack'] as const) expect(RECIPES.filter((r) => r.meal.includes(m)).length, m).toBeGreaterThanOrEqual(8);
  });
  it('nutrition per serving is sane (meals 250-950 kcal, soups/salads/breakfast from 150, snacks 80-450)', () => {
    for (const r of RECIPES) {
      const { serving } = recipeNutrition(DB, r, INGREDIENT);
      const snackOnly = r.meal.every((m) => m === 'snack');
      // Side salads are light by nature (~60-200 kcal); soups / breakfast from 150.
      const salad = r.tags?.includes('salad');
      const light = r.meal.includes('snack') || r.meal.includes('breakfast') || r.tags?.includes('soup');
      const [lo, hi] = snackOnly ? [80, 450] : [salad ? 60 : light ? 150 : 250, 950];
      expect(serving.kcal, r.id).toBeGreaterThanOrEqual(lo);
      expect(serving.kcal, r.id).toBeLessThanOrEqual(hi);
      // Energy from macros roughly matches the calories (Atwater 4/4/9; fiber and rounding allowed).
      // Fiber (2 kcal/g) is counted inside carbs by some foods and next to them by others (MoH).
      const atwater = serving.protein * 4 + serving.carbs * 4 + serving.fat * 9;
      const off = Math.min(...[-2, 0, 2].map((f) => Math.abs(atwater + serving.fiber * f - serving.kcal))) / serving.kcal;
      expect(off, r.id).toBeLessThan(0.15);
    }
  });
  it('known dish: oven schnitzel is high protein, shakshuka is light', () => {
    const s = recipeNutrition(DB, RECIPES.find((r) => r.id === 'oven-schnitzel')!, INGREDIENT).serving;
    expect(s.protein).toBeGreaterThan(35);
    const k = recipeNutrition(DB, RECIPES.find((r) => r.id === 'shakshuka')!, INGREDIENT).serving;
    expect(k.kcal).toBeLessThan(450);
  });
});

import { ALLERGIES, applySwaps, isStaple, foodKosher, kosherClock, scaleRecipe, slotFor, spiceOf, suggest, tasteOK, type DayIntake, type Taste } from './kitchen';

const taste = (t: Partial<Taste> = {}): Taste => ({ cuisines: [], spice: 1, never: [], allergies: [], rated: {}, ...t });
const day = (foods: { text: string; time: string; kcal?: number; tags?: string[]; productId?: string }[] = [], kcal = 0, protein = 0, fiber = 0): DayIntake => ({
  kcal,
  protein,
  fiber,
  foods: foods.map((f) => ({ date: '2026-11-27', tags: [], ...f })),
});
const at = (hhmm: string) => new Date(`2026-11-27T${hhmm}:00`);
const base = { recipes: RECIPES, ing: INGREDIENT, db: DB, goals: { kcal: 2000, protein: 110, fiber: 28 }, weightKg: 70 };

describe('Kitchen suggestions (rules, no AI)', () => {
  it('meal by the clock', () => {
    expect(slotFor(at('08:00'))).toBe('breakfast');
    expect(slotFor(at('13:00'))).toBe('lunch');
    expect(slotFor(at('19:30'))).toBe('dinner');
    expect(slotFor(at('23:00'))).toBe('snack');
    expect(slotFor(at('19:30'), 200)).toBe('snack');
  });
  it('knows meat / dairy / parve of logged food', () => {
    expect(foodKosher({ text: 'חזה עוף', productId: 'il:24123130', tags: [] })).toBe('meat');
    expect(foodKosher({ text: 'שניצל', tags: [] })).toBe('meat');
    expect(foodKosher({ text: 'גבינה לבנה 5%', tags: ['dairy'] })).toBe('dairy');
    expect(foodKosher({ text: 'משקה סויה', tags: ['dairy'] })).toBe('parve');
    expect(foodKosher({ text: 'חמאת בוטנים', tags: [] })).toBe('parve');
    expect(foodKosher({ text: 'Banana', tags: [] })).toBe('parve');
  });
  it('kosher clock: 6 h after meat, 30 min after dairy', () => {
    const meat = day([{ text: 'Chicken breast', time: '13:00' }]).foods;
    expect(kosherClock(meat, at('15:00')).noDairyUntil).toBe(at('19:00').getTime());
    expect(kosherClock(meat, at('19:01')).noDairyUntil).toBeNull();
    const dairy = day([{ text: 'Yogurt', time: '10:00', tags: ['dairy'] }]).foods;
    expect(kosherClock(dairy, at('10:15')).noMeatUntil).toBe(at('10:30').getTime());
    expect(kosherClock(dairy, at('10:31')).noMeatUntil).toBeNull();
    // Each person's own custom (Taste): 1 / 3 / 6 h after meat; rinse only / 30 min / 1 h after dairy.
    expect(kosherClock(meat, at('15:00'), { meatWaitH: 3 }).noDairyUntil).toBe(at('16:00').getTime());
    expect(kosherClock(meat, at('15:00'), { meatWaitH: 1 }).noDairyUntil).toBeNull();
    expect(kosherClock(dairy, at('10:15'), { dairyWaitMin: 0 }).noMeatUntil).toBeNull();
    expect(kosherClock(dairy, at('10:45'), { dairyWaitMin: 60 }).noMeatUntil).toBe(at('11:00').getTime());
    // No dairy dish is suggested 2 h after chicken.
    const s = suggest({ ...base, now: at('15:00'), today: day([{ text: 'Chicken breast', time: '13:00' }], 600, 40), taste: taste(), slot: 'snack' });
    expect(s.length).toBeGreaterThan(0);
    expect(s.every((x) => x.kosher !== 'dairy')).toBe(true);
    const m = suggest({ ...base, now: at('10:15'), today: day([{ text: 'Yogurt', time: '10:00', tags: ['dairy'] }], 200, 10), taste: taste(), slot: 'lunch' });
    expect(m.every((x) => x.kosher !== 'meat')).toBe(true);
  });
  it("owner's example: craving schnitzel after fries -> the baked one, not fried", () => {
    const s = suggest({ ...base, now: at('19:00'), today: day([{ text: "צ'יפס", time: '13:00', tags: ['fried'] }], 900, 30), taste: taste(), crave: 'schnitzel' });
    // A baked schnitzel (chicken or fish), never the fried one.
    expect(s[0].recipe.crave).toContain('schnitzel');
    expect(s[0].recipe.tags ?? []).not.toContain('fried');
    expect(s[0].why).toContain('crave');
    const fried = s.find((x) => x.recipe.id === 'classic-schnitzel');
    expect(fried ? fried.score : -99).toBeLessThan(s[0].score - 5);
  });
  it('taste is a real filter: picked kitchens / spice levels only; none = all (owner)', () => {
    const ital = suggest({ ...base, now: at('19:00'), today: day([], 1100, 60), taste: taste({ cuisines: ['italian'] }), slot: 'dinner' });
    expect(ital.length).toBeGreaterThan(0);
    expect(ital.every((x) => x.recipe.cuisine === 'italian')).toBe(true);
    const hot = suggest({ ...base, now: at('19:00'), today: day([], 1100, 60), taste: taste({ spices: [2] }), slot: 'dinner' });
    expect(hot.length).toBeGreaterThan(0);
    expect(hot.every((x) => spiceOf(x.recipe) === 2)).toBe(true);
    const mild = suggest({ ...base, now: at('19:00'), today: day([], 1100, 60), taste: taste({ spices: [0, 1] }), slot: 'dinner' });
    expect(mild.some((x) => spiceOf(x.recipe) === 2)).toBe(false);
    const all = suggest({ ...base, now: at('19:00'), today: day([], 1100, 60), taste: taste(), slot: 'dinner' });
    expect(new Set(all.map((x) => x.recipe.cuisine)).size).toBeGreaterThan(3);
    expect(tasteOK({ cuisine: 'asian', ing: [['chili', 5]] }, { cuisines: ['asian'], spices: [2] })).toBe(true);
    expect(tasteOK({ cuisine: 'asian', ing: [['chili', 5]] }, { cuisines: ['italian'], spices: [] })).toBe(false);
    // My own recipes have no kitchen: only the spice level counts.
    expect(tasteOK({ id: 'my:1', cuisine: 'home', ing: [] }, { cuisines: ['italian'], spices: [] })).toBe(true);
    expect(tasteOK({ id: 'my:1', cuisine: 'home', ing: [['chili', 5]] }, { cuisines: [], spices: [0] })).toBe(false);
    // Hot = chili heat; hawaij is aromatic (Yemenite soup = well spiced).
    expect(spiceOf(RECIPES.find((r) => r.id === 'yemenite-soup')!)).toBe(1);
    expect(spiceOf(RECIPES.find((r) => r.id === 'matbucha')!)).toBe(2);
  });
  it('protein behind at dinner -> a high-protein dinner, never over the calories left', () => {
    const s = suggest({ ...base, now: at('19:00'), today: day([], 1100, 30), taste: taste() });
    expect(s[0].serving.protein).toBeGreaterThanOrEqual(30);
    expect(s[0].why).toContain('protein');
    expect(s[0].serving.kcal).toBeLessThanOrEqual(900 + 150);
  });
  it('varies: chicken already today -> the top dinner is not chicken', () => {
    const s = suggest({ ...base, now: at('19:00'), today: day([{ text: 'חזה עוף', time: '13:00', productId: 'il:24123130' }], 900, 50), taste: taste() });
    expect(s[0].recipe.ing.some(([id]) => INGREDIENT.get(id)!.group === 'poultry')).toBe(false);
  });
  it('a recipe eaten in the last days goes down the list', () => {
    const now = at('19:00');
    const first = suggest({ ...base, now, today: day([], 900, 50), taste: taste() })[0].recipe.id;
    const again = suggest({ ...base, now, today: day([], 900, 50), taste: taste(), recentRecipes: [first] });
    expect(again[0].recipe.id).not.toBe(first);
  });
  it('"never" swaps for a real ingredient, keeps kosher, or drops the dish', () => {
    const fal = RECIPES.find((r) => r.id === 'baked-falafel')!;
    const sw = applySwaps(fal, new Set(['chickpeas-dry']), INGREDIENT)!;
    expect(sw.recipe.ing.some(([id]) => id === 'white-beans-dry')).toBe(true);
    expect(sw.swapped).toEqual([['chickpeas-dry', 'white-beans-dry']]);
    const sch = RECIPES.find((r) => r.id === 'oven-schnitzel')!;
    expect(applySwaps(sch, new Set(['chicken-breast']), INGREDIENT)!.recipe.ing[0][0]).toBe('turkey-breast');
    // A spice with no swap is left out; a main part with no swap = no dish.
    expect(applySwaps(sch, new Set(['paprika']), INGREDIENT)!.swapped).toEqual([['paprika', null]]);
    expect(applySwaps(RECIPES.find((r) => r.id === 'majadra')!, new Set(['lentils']), INGREDIENT)).toBeNull();
    // Never chicken: nothing suggested has chicken in it.
    const never = ['chicken-breast', 'chicken-thigh', 'chicken-ground', 'chicken-broth', 'chicken-liver', 'chicken-whole'];
    const s = suggest({ ...base, now: at('19:00'), today: day(), taste: taste({ never }) });
    expect(s.every((x) => !x.recipe.ing.some(([id]) => never.includes(id)))).toBe(true);
  });
  it('allergies remove the dish when there is no swap', () => {
    const s = suggest({ ...base, now: at('19:00'), today: day(), taste: taste({ allergies: ['fish', 'sesame'] }) });
    expect(s.some((x) => x.recipe.ing.some(([id]) => ['salmon', 'cod', 'tilapia', 'tuna-can', 'sea-bream', 'tahini', 'sesame', 'hummus'].includes(id)))).toBe(false);
  });
  it('allergy lists cover every ingredient that has it (also the newer ones)', () => {
    const ids = new Set(INGREDIENTS.map((i) => i.id));
    for (const [a, list] of Object.entries(ALLERGIES)) for (const id of list) expect(ids.has(id), `${a}: ${id}`).toBe(true);
    const has = (a: string, id: string) => ALLERGIES[a].includes(id);
    for (const i of INGREDIENTS) {
      const txt = `${i.id} ${i.en}`;
      if (i.group === 'fish') expect(has('fish', i.id), i.id).toBe(true);
      if (i.group === 'nut' && !['sesame', 'tahini', 'chia', 'coconut-flakes'].includes(i.id)) expect(has('nuts', i.id), i.id).toBe(true);
      if (i.kosher === 'dairy') expect(has('dairy', i.id), i.id).toBe(true);
      if (/wheat|flour|pasta|pita|bread|bun|tortilla|couscous|bulgur|semolina|phyllo|pastry|matza|challah|ptitim|oats|soy sauce/i.test(txt) && i.id !== 'rice-flour') expect(has('gluten', i.id), i.id).toBe(true);
      if (/sesame|tahini|hummus|halva|za'?atar/i.test(txt)) expect(has('sesame', i.id), i.id).toBe(true);
      if (/\begg\b|mayo|challah/i.test(txt)) expect(has('eggs', i.id), i.id).toBe(true);
      if (/soy|tofu/i.test(txt)) expect(has('soy', i.id), i.id).toBe(true);
    }
    // Swaps never bring the allergen back (e.g. whole wheat pita -> white pita).
    for (const a of Object.keys(ALLERGIES)) {
      const s = suggest({ ...base, now: at('19:00'), today: day(), taste: taste({ allergies: [a] }) });
      expect(s.length, a).toBeGreaterThan(0);
      expect(s.some((x) => x.recipe.ing.some(([id]) => ALLERGIES[a].includes(id))), a).toBe(false);
    }
  });
  it('taste filters: time, level, thumbs down', () => {
    const s = suggest({ ...base, now: at('19:00'), today: day(), taste: taste({ maxTime: 25, level: 1, rated: { 'lemon-herb-chicken': -1 } }) });
    expect(s.every((x) => x.recipe.time <= 25 && x.recipe.level === 1)).toBe(true);
    expect(s.some((x) => x.recipe.id === 'lemon-herb-chicken')).toBe(false);
  });
  it('my fridge: dishes from what is at home first', () => {
    const s = suggest({ ...base, now: at('19:00'), today: day(), taste: taste(), fridge: ['chicken-breast', 'broccoli', 'red-pepper', 'carrot', 'rice', 'soy-sauce', 'ginger', 'spring-onion', 'honey'] });
    expect(s[0].missing!.length).toBeLessThanOrEqual(1);
    expect(s.slice(0, 3).map((x) => x.recipe.id)).toContain('chicken-stir-fry');
  });
  it('only real basics count as at home; herbs, butter, sauces and stock get bought', () => {
    const st = (id: string) => isStaple(INGREDIENT.get(id));
    for (const id of ['olive-oil', 'canola-oil', 'salt', 'cumin', 'paprika', 'onion', 'garlic', 'flour', 'sugar']) expect(st(id), id).toBe(true);
    for (const id of ['parsley', 'cilantro', 'dill', 'ginger', 'butter', 'margarine', 'soy-sauce', 'mayo-light', 'amba', 'broth', 'chicken-broth', 'lemon-juice', 'honey']) expect(st(id), id).toBe(false);
  });
  it('batch cooking scales every amount', () => {
    const r = scaleRecipe(RECIPES.find((x) => x.id === 'shakshuka')!, 6);
    expect(r.servings).toBe(6);
    expect(r.ing.find(([id]) => id === 'egg')![1]).toBe(660);
  });
});

import { planWeek, mainProtein } from './kitchen';
describe('Week plan', () => {
  it.each([
    [{ kcal: 1600, protein: 100, fiber: 25 }, 62],
    [{ kcal: 1900, protein: 99, fiber: 27 }, 62],
    [{ kcal: 2600, protein: 130, fiber: 36 }, 82],
    [null, null],
  ])('fills 7 varied dinners: no repeats, red meat <= 2, fish >= 2, sized like a dinner (%o)', (goals, weightKg) => {
    const days = Array.from({ length: 7 }, (_, i) => `2026-12-0${i + 1}`);
    const plan = planWeek({ recipes: RECIPES, ing: INGREDIENT, db: DB, goals, weightKg, taste: taste() }, days, {});
    const ids = days.map((d) => plan[d][0]);
    expect(new Set(ids).size).toBe(7);
    const mains = ids.map((id) => mainProtein(RECIPES.find((r) => r.id === id)!, INGREDIENT));
    expect(mains.filter((m) => m === 'meat').length).toBeLessThanOrEqual(2);
    expect(mains.filter((m) => m === 'fish').length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < 7; i++) if (mains[i] !== 'none') expect(mains[i], `day ${i}`).not.toBe(mains[i - 1]);
    for (const id of ids) expect(recipeNutrition(DB, RECIPES.find((r) => r.id === id)!, INGREDIENT).serving.kcal, id).toBeLessThanOrEqual(Math.max(750, (goals?.kcal ?? 0) * 0.35 * 1.25));
  });
});

import { avoidOf, cookedDays, freshShopFor, mealsOf, missingCount, myVersion, recipeFood, shopDishes, swapChoices, swapAvoided, withMySwaps } from './kitchen';
describe('Recipe window (my version of a dish)', () => {
  const sch = RECIPES.find((r) => r.id === 'oven-schnitzel')!;
  const pan = RECIPES.find((r) => r.id === 'protein-pancakes')!;
  it('swap choices keep the dish kosher, skip avoided and doubled ones', () => {
    expect(swapChoices(sch, 'chicken-breast', INGREDIENT)).toEqual(['turkey-breast', 'chicken-thigh']);
    expect(swapChoices(sch, 'chicken-breast', INGREDIENT, new Set(['turkey-breast']))).toEqual(['chicken-thigh']);
    // Every offered swap of every recipe keeps it kosher.
    for (const r of RECIPES)
      for (const [id] of r.ing)
        for (const s of swapChoices(r, id, INGREDIENT)) expect(kosherProblem(withMySwaps(r, { [id]: s }, INGREDIENT), INGREDIENT), `${r.id}: ${id} -> ${s}`).toBeNull();
  });
  it('my own swaps: applied, but never one that breaks kosher or doubles an ingredient', () => {
    expect(withMySwaps(sch, { 'chicken-breast': 'turkey-breast' }, INGREDIENT).ing[0]).toEqual(['turkey-breast', 300]);
    expect(withMySwaps(sch, { 'canola-oil': 'butter' }, INGREDIENT)).toBe(sch); // meat + dairy
    expect(withMySwaps(sch, { 'chicken-breast': 'egg' }, INGREDIENT)).toBe(sch); // egg is in it already
    expect(withMySwaps(sch, { 'chicken-breast': 'no-such-thing' }, INGREDIENT)).toBe(sch);
  });
  it('meals: my number, else old batch cooking, else the recipe (1-20)', () => {
    expect(mealsOf({}, pan)).toBe(2);
    expect(mealsOf({ meals: { 'protein-pancakes': 3 } }, pan)).toBe(3);
    expect(mealsOf({ batch: true, batchMeals: 5 }, pan)).toBe(5);
    expect(mealsOf({ batch: true, batchMeals: 5, meals: { 'protein-pancakes': 1 } }, pan)).toBe(1);
    expect(mealsOf({ meals: { 'protein-pancakes': 40 } }, pan)).toBe(20);
    expect(mealsOf({ meals: { 'protein-pancakes': 0 } }, pan)).toBe(1);
  });
  it('my version = own swaps, then never / allergies, then my meals', () => {
    const v = myVersion(sch, { swapIn: { 'chicken-breast': 'turkey-breast' }, avoid: avoidOf({ never: ['paprika'], allergies: [] }), meals: 4 }, INGREDIENT);
    expect(v.mine).toEqual([['chicken-breast', 'turkey-breast']]);
    expect(v.swapped).toEqual([['paprika', null]]);
    expect(v.blocked).toEqual([]);
    expect(v.recipe.servings).toBe(4);
    expect(v.recipe.ing.find(([id]) => id === 'turkey-breast')![1]).toBe(600);
    expect(v.recipe.ing.some(([id]) => id === 'paprika')).toBe(false);
    // Avoided with no swap: stays in, listed as blocked.
    const maj = RECIPES.find((r) => r.id === 'majadra')!;
    const b = myVersion(maj, { avoid: new Set(['lentils']), meals: maj.servings }, INGREDIENT);
    expect(b.blocked).toEqual(['lentils']);
    expect(b.recipe.ing.some(([id]) => id === 'lentils')).toBe(true);
    expect(swapAvoided(maj, new Set(['lentils']), INGREDIENT).blocked).toEqual(['lentils']);
    // Allergies count too (sesame on the schnitzel: no swap for a seed topping -> blocked, not hidden).
    expect(avoidOf({ never: [], allergies: ['sesame'] }).has('tahini')).toBe(true);
  });
  it('cooked N times = days Cook mode was finished or the dish was eaten (deleted lines ignored)', () => {
    const foods = [
      { productId: 'kitchen:shakshuka', date: '2026-12-01', deletedAt: null },
      { productId: 'kitchen:shakshuka', date: '2026-12-01', deletedAt: null },
      { productId: 'kitchen:shakshuka', date: '2026-12-03', deletedAt: 5 },
      { productId: 'kitchen:majadra', date: '2026-12-04', deletedAt: null },
    ];
    expect(cookedDays('shakshuka', ['2026-12-01', '2026-12-02'], foods)).toBe(2);
    expect(cookedDays('shakshuka', undefined, [])).toBe(0);
  });
  it('eating it again within 3 days of making it = leftovers, not a new pot', () => {
    const eat = (...dates: string[]) => dates.map((date) => ({ productId: 'kitchen:majadra', date, deletedAt: null }));
    // Cooked Sunday (4 meals), leftovers Mon-Wed, made again the next Sunday.
    expect(cookedDays('majadra', undefined, eat('2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-13'))).toBe(2);
    // Day 4 after the last pot counts as a new one; across a month end too.
    expect(cookedDays('majadra', undefined, eat('2026-11-29', '2026-12-03'))).toBe(2);
    expect(cookedDays('majadra', undefined, eat('2026-11-29', '2026-12-02'))).toBe(1);
    // Cook mode always counts, even the day after another pot.
    expect(cookedDays('majadra', ['2026-12-07'], eat('2026-12-06', '2026-12-07', '2026-12-08'))).toBe(2);
  });
  it('missing count: not at home; staples count as at home unless they ran out', () => {
    // oats, egg, cottage, banana, baking-powder (staple), cinnamon (staple), canola-oil (staple), strawberries, honey
    expect(missingCount(pan, [], [], INGREDIENT)).toBe(6);
    expect(missingCount(pan, ['oats', 'egg'], ['cinnamon'], INGREDIENT)).toBe(5);
    expect(missingCount(pan, pan.ing.map(([id]) => id), [], INGREDIENT)).toBe(0);
  });
  it('shopping list dishes: planned from today (each time) + added ones not planned; old additions drop off', () => {
    const plan = { '2026-12-08': ['a'], '2026-12-09': ['b'], '2026-12-10': ['b', 'c'] };
    expect(shopDishes(plan, { c: '2026-12-09', d: '2026-12-09' }, '2026-12-09')).toEqual(['b', 'b', 'c', 'd']);
    expect(freshShopFor({ x: '2026-11-25', y: '2026-11-24', z: '2026-12-09' }, '2026-12-09')).toEqual({ x: '2026-11-25', z: '2026-12-09' });
  });
  it('"I ate it": one meal of a 2-meal dish = half the dish, an estimate, with its kosher type', () => {
    const now = new Date('2026-12-09T08:30:00');
    const f = recipeFood(DB, pan, INGREDIENT, 1, now, 'Banana protein pancakes');
    const all = recipeNutrition(DB, pan, INGREDIENT).total;
    expect(f.kcal).toBe(Math.round(all.kcal / 2));
    expect(f.grams).toBe(Math.round(all.grams / 2));
    expect([f.date, f.time, f.meal, f.label, f.exact, f.kosher, f.productId, f.source]).toEqual(['2026-12-09', '08:30', 'breakfast', 'meal', false, 'dairy', 'kitchen:protein-pancakes', 'recipe']);
    expect(recipeFood(DB, pan, INGREDIENT, 2, now, 'x').kcal).toBe(Math.round(all.kcal));
    expect(recipeFood(DB, sch, INGREDIENT, 1, new Date('2026-12-09T19:00:00'), 'x').meal).toBe('dinner');
  });
});

import { dayPlan, kosherPairOK, mealsEaten, pickIdea } from './kitchen';

describe('Whole-day ideas (owner, demo F)', () => {
  it('the picked meals still ahead, each sized by its part of what is left', () => {
    const p = dayPlan(at('08:00'), ['breakfast', 'lunch', 'dinner'], new Set());
    expect(p.tomorrow).toBe(false);
    expect(p.meals.map((m) => [m.meal, m.share])).toEqual([['breakfast', 0.25], ['lunch', 0.4], ['dinner', 0.35]]);
    // Only dinner picked: still dinner-sized (breakfast and lunch are still ahead), at its usual hour.
    const dn = dayPlan(at('08:00'), ['dinner'], new Set());
    expect(dn.meals.map((m) => m.meal)).toEqual(['dinner']);
    expect(dn.meals[0].share).toBeCloseTo(0.35);
    expect(dn.meals[0].at.getTime()).toBe(at('19:00').getTime());
    // Breakfast eaten: lunch and dinner share what's left.
    const after = dayPlan(at('10:00'), ['breakfast', 'lunch', 'dinner'], new Set(['breakfast']));
    expect(after.meals.map((m) => m.meal)).toEqual(['lunch', 'dinner']);
    expect(after.meals[0].share).toBeCloseTo(0.4 / 0.75);
    expect(after.meals[1].share).toBeCloseTo(0.35 / 0.75);
    // Breakfast time is over at 11:00, eaten or not.
    expect(dayPlan(at('12:00'), ['breakfast', 'dinner'], new Set()).meals.map((m) => m.meal)).toEqual(['dinner']);
    // A meal whose usual hour has passed is eaten about now.
    expect(dayPlan(at('14:30'), ['lunch'], new Set()).meals[0].at.getTime()).toBe(at('14:30').getTime());
  });
  it('no picked meal left today -> tomorrow (a whole day)', () => {
    const p = dayPlan(at('22:30'), ['breakfast', 'dinner'], new Set());
    expect(p.tomorrow).toBe(true);
    expect(p.meals.map((m) => [m.meal, m.share])).toEqual([['breakfast', 0.25], ['dinner', 0.35]]);
    expect(p.meals[0].at.getTime()).toBe(new Date('2026-11-28T08:00:00').getTime());
    expect(dayPlan(at('20:00'), ['lunch'], new Set()).tomorrow).toBe(true);
    expect(dayPlan(at('20:00'), ['dinner'], new Set(['dinner'])).tomorrow).toBe(true);
    // After midnight it is already the new day's breakfast.
    expect(dayPlan(at('01:00'), ['breakfast'], new Set()).tomorrow).toBe(false);
  });
  it('a meal is eaten only with a Meal-pill food (snacks and drinks are not a meal)', () => {
    const f = (meal: string, label?: string, deletedAt: number | null = null) => ({ meal, label, deletedAt }) as unknown as Parameters<typeof mealsEaten>[0][number];
    expect([...mealsEaten([f('breakfast'), f('lunch', 'snack'), f('dinner', 'drink'), f('snack')])]).toEqual(['breakfast']);
    expect(mealsEaten([f('lunch', 'meal', 5)]).size).toBe(0);
    expect([...mealsEaten([f('lunch', 'healthy')])]).toEqual(['lunch']); // an old Healthy pill = Meal
  });
  it('meat / dairy waits between the cards (either order, own waits)', () => {
    expect(kosherPairOK({ kosher: 'meat', at: at('13:00') }, { kosher: 'dairy', at: at('19:00') })).toBe(true);
    expect(kosherPairOK({ kosher: 'meat', at: at('08:00') }, { kosher: 'dairy', at: at('13:00') })).toBe(false);
    expect(kosherPairOK({ kosher: 'dairy', at: at('13:00') }, { kosher: 'meat', at: at('08:00') })).toBe(false);
    expect(kosherPairOK({ kosher: 'meat', at: at('08:00') }, { kosher: 'dairy', at: at('13:00') }, { meatWaitH: 3 })).toBe(true);
    expect(kosherPairOK({ kosher: 'dairy', at: at('08:00') }, { kosher: 'meat', at: at('08:20') })).toBe(false);
    expect(kosherPairOK({ kosher: 'dairy', at: at('08:00') }, { kosher: 'meat', at: at('08:20') }, { dairyWaitMin: 0 })).toBe(true);
    expect(kosherPairOK({ kosher: 'parve', at: at('08:00') }, { kosher: 'meat', at: at('08:00') })).toBe(true);
  });
  it('next idea: not seen, not on another card, keeps the waits, another chicken / meat / fish', () => {
    const list = suggest({ ...base, now: at('19:00'), today: day(), taste: taste(), slot: 'dinner', share: 0.35 });
    const top = list[0];
    expect(pickIdea(list, new Set(), at('19:00'), [], INGREDIENT)?.recipe.id).toBe(top.recipe.id);
    const card = (id: string, kosher: 'meat' | 'dairy' | 'parve', hh: string, main = 'none') => ({ id, kosher, at: at(hh), main });
    expect(pickIdea(list, new Set(), at('19:00'), [card(top.recipe.id, 'parve', '13:00')], INGREDIENT)?.recipe.id).not.toBe(top.recipe.id);
    const seen = new Set(list.slice(0, 3).map((s) => s.recipe.id));
    expect(seen.has(pickIdea(list, seen, at('19:00'), [], INGREDIENT)!.recipe.id)).toBe(false);
    // Meat lunch at 16:00: no dairy dinner at 19:00 (6 h); with a 3 h wait it may be.
    const seen2 = new Set<string>();
    for (let i = 0; i < 25; i++) {
      const p = pickIdea(list, seen2, at('19:00'), [card('x', 'meat', '16:00', 'meat')], INGREDIENT);
      if (!p) break;
      expect(p.kosher).not.toBe('dairy');
      seen2.add(p.recipe.id);
    }
    expect(seen2.size).toBeGreaterThan(5);
    // Chicken for lunch: dinner is not chicken again.
    expect(mainProtein(pickIdea(list, new Set(), at('19:00'), [card('y', 'meat', '13:00', 'poultry')], INGREDIENT)!.recipe, INGREDIENT)).not.toBe('poultry');
  });
  it('a bigger part of the day = bigger dishes', () => {
    const avg = (share: number) => {
      const l = suggest({ ...base, now: at('12:00'), today: day(), taste: taste(), slot: 'lunch', share }).slice(0, 5);
      return l.reduce((a, s) => a + s.serving.kcal, 0) / l.length;
    };
    expect(avg(0.2)).toBeLessThan(avg(0.5));
  });
  it('a dish must be ready in time (cooking starts now, the meal may be ~1.5 h late)', () => {
    const lunch = (now: string, mealAt: string) =>
      suggest({ ...base, now: at(mealAt), startAt: at(now), today: day(), taste: taste(), slot: 'lunch', share: 0.4 }).map((s) => s.recipe);
    // 07:30, lunch at 13:00: no 12-hour hamin; everything shown is ready by 14:30.
    const early = lunch('07:30', '13:00');
    expect(early.some((r) => r.id === 'cholent')).toBe(false);
    expect(early.every((r) => r.time <= 420)).toBe(true);
    expect(early.length).toBeGreaterThan(5);
    // 14:30, lunch now: only dishes ready by 16:00.
    expect(lunch('14:30', '14:30').every((r) => r.time <= 90)).toBe(true);
    // Tomorrow's lunch, planned the evening before: the overnight hamin is fine.
    const tmr = suggest({ ...base, now: new Date('2026-11-28T13:00:00'), startAt: at('22:30'), today: day(), taste: taste(), slot: 'lunch', share: 0.4 });
    expect(tmr.some((s) => s.recipe.id === 'cholent')).toBe(true);
  });
  it('any meal (Recipes window: my fridge) finds breakfasts and dinners', () => {
    const l = suggest({ ...base, now: at('12:00'), today: day(), taste: taste(), fridge: ['egg', 'tomato', 'chicken-breast'], anyMeal: true });
    const meals = new Set(l.flatMap((s) => s.recipe.meal));
    expect(meals.has('breakfast')).toBe(true);
    expect(meals.has('dinner')).toBe(true);
    expect(l.every((s) => s.missing !== undefined)).toBe(true);
  });
});

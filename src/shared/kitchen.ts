// Kitchen logic (owner, Nov 2026): recipe nutrition from the MoH database,
// kosher type of a dish. Pure, tested (kitchen.test.ts).
import type { Ingredient, Kosher } from '../data/ingredients';
import type { Recipe } from '../data/recipes';
import { labelOf, type FoodsIL } from './food';
import type { Cuisine, Meal } from '../data/recipes';
import type { HealthFood, SyncMeta } from './types';
import { nutriScore, markOf } from './nutrition';
import { nameKind } from './foodWords';
import { dayDiff, parseISODate } from './dates';

export interface Nutrients {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  sugars: number;
  fiber: number;
  satFat: number;
  /** mg */
  sodium: number;
  grams: number;
}

const ZERO = (): Nutrients => ({ kcal: 0, protein: 0, fat: 0, carbs: 0, sugars: 0, fiber: 0, satFat: 0, sodium: 0, grams: 0 });

/** MoH row by code (built once per database). */
const index = new WeakMap<FoodsIL, Map<number, FoodsIL['foods'][number]>>();
function rowOf(db: FoodsIL, code: number) {
  let m = index.get(db);
  if (!m) index.set(db, (m = new Map(db.foods.map((r) => [r[0], r]))));
  return m.get(code);
}

/** Per 100 g of an ingredient (MoH row, or its own USDA values). */
export function per100Of(db: FoodsIL, i: Ingredient): Omit<Nutrients, 'grams'> | null {
  if (i.per100) return { sugars: 0, fiber: 0, satFat: 0, sodium: 0, ...i.per100 };
  const r = rowOf(db, i.moh);
  if (!r) return null;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  return { kcal: n(r[3]), protein: n(r[4]), fat: n(r[5]), carbs: n(r[6]), sugars: n(r[8]), fiber: n(r[9]), satFat: n(r[10]), sodium: n(r[11]) };
}

const round = (n: Nutrients): Nutrients => ({
  kcal: Math.round(n.kcal),
  protein: Math.round(n.protein * 10) / 10,
  fat: Math.round(n.fat * 10) / 10,
  carbs: Math.round(n.carbs * 10) / 10,
  sugars: Math.round(n.sugars * 10) / 10,
  fiber: Math.round(n.fiber * 10) / 10,
  satFat: Math.round(n.satFat * 10) / 10,
  sodium: Math.round(n.sodium),
  grams: Math.round(n.grams),
});

/**
 * Nutrition of a list of [ingredient, grams]: sum of each raw ingredient's
 * values for its weight (the standard "recipe from ingredients" method; the
 * dish weighs less after cooking, the nutrients stay).
 */
export function sumNutrients(db: FoodsIL, items: [string, number][], ing: Map<string, Ingredient>): Nutrients {
  const t = ZERO();
  for (const [id, g] of items) {
    const i = ing.get(id);
    const p = i && per100Of(db, i);
    if (!p || !(g > 0)) continue;
    const f = g / 100;
    t.kcal += p.kcal * f;
    t.protein += p.protein * f;
    t.fat += p.fat * f;
    t.carbs += p.carbs * f;
    t.sugars += p.sugars * f;
    t.fiber += p.fiber * f;
    t.satFat += p.satFat * f;
    t.sodium += p.sodium * f;
    t.grams += g;
  }
  return t;
}

/** Whole dish and one serving (x `scale` for batch cooking). */
export function recipeNutrition(db: FoodsIL, r: Recipe, ing: Map<string, Ingredient>) {
  const total = sumNutrients(db, r.ing, ing);
  const one = Object.fromEntries(Object.entries(total).map(([k, v]) => [k, v / r.servings])) as unknown as Nutrients;
  return { total: round(total), serving: round(one) };
}

/** Meat (בשרי), dairy (חלבי) or parve, from the ingredients. */
export function kosherOf(r: Pick<Recipe, 'ing'>, ing: Map<string, Ingredient>): Kosher {
  let meat = false;
  let dairy = false;
  for (const [id, g] of r.ing) {
    const k = g > 0 ? ing.get(id)?.kosher : undefined;
    if (k === 'meat') meat = true;
    if (k === 'dairy') dairy = true;
  }
  return meat ? 'meat' : dairy ? 'dairy' : 'parve';
}

/** Ingredients that can't be in one dish together: meat + dairy, and fish with meat. */
export function kosherProblem(r: Pick<Recipe, 'ing'>, ing: Map<string, Ingredient>): string | null {
  const list = r.ing.filter(([, g]) => g > 0).map(([id]) => ing.get(id));
  const has = (f: (i: Ingredient) => boolean) => list.some((i) => i && f(i));
  if (has((i) => i.kosher === 'meat') && has((i) => i.kosher === 'dairy')) return 'meat+dairy';
  if (has((i) => i.group === 'fish') && has((i) => i.kosher === 'meat')) return 'fish+meat';
  return null;
}

// ================================================================ suggestions
//
// Rules + scores, no AI (owner, Nov 2026). Sources for the rules:
//  - Protein per meal ~0.4 g/kg, spread over the day's meals (Schoenfeld &
//    Aragon, J Int Soc Sports Nutr 2018). Day protein / calories = the Food
//    tab's goals (energyGoal / macroGoals in health.ts).
//  - Vegetables + fruit >= 400 g a day (WHO healthy diet fact sheet 2020;
//    Israeli MoH dietary guidelines 2019: half the plate vegetables).
//  - Limit fried foods; prefer baking, grilling, cooking (Israeli MoH dietary
//    guidelines 2019); sodium < 2,000 mg a day (WHO 2012), so a meal over
//    ~1,000 mg is marked down; free sugars < 10% of energy (WHO 2015).
//  - Variety: different protein sources over the day/week (MoH 2019, Harvard
//    Healthy Eating Plate).
//  - Kosher: never meat with dairy. Owner's waits: 6 h after meat before
//    dairy, 30 min after dairy before meat (real clock, from the Food log).

export type Slot = Meal;

/** Which meal the clock says (and a snack when little is left of the day's calories). */
export function slotFor(now: Date, kcalLeft: number | null = null): Slot {
  const h = now.getHours();
  if (h >= 22 || h < 5) return 'snack';
  if (kcalLeft != null && kcalLeft < 300) return 'snack';
  return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : 'dinner';
}

/**
 * Meat / dairy / parve of a logged food: its saved type (Kitchen dishes), the
 * MoH food group (21-25 meat and poultry, 26 fish; 11-14 milk, cream, desserts,
 * cheese and 81101 butter, unless the name says plant / parve), else its name
 * (`nameKind`: "קציצות דגים" and "שמנת צמחית" are parve, "אורז בחלב" dairy).
 */
export function foodKosher(f: Pick<HealthFood, 'text' | 'product' | 'productId' | 'tags'> & { kosher?: Kosher | null }): Kosher {
  if (f.kosher) return f.kosher;
  const code = f.productId?.startsWith('il:') ? f.productId.slice(3) : '';
  if (/^2[1-5]/.test(code)) return 'meat';
  if (code.startsWith('26')) return 'parve'; // fish (none of the MoH fish foods has milk)
  const k = nameKind(f.text ?? '', f.product ?? '');
  if (k === 'meat' || k === 'dairy') return k;
  const dairyGroup = /^1[1-4]/.test(code) || code.startsWith('81101') || (f.tags ?? []).includes('dairy');
  return k === null && dairyGroup ? 'dairy' : 'parve';
}

/**
 * Kosher waiting (owner, Dec 2026: customs differ, each person picks in Taste).
 * After meat before dairy: 6 h (most), 3 h or 1 h (some communities).
 * After dairy before meat: rinse the mouth / eat something parve (Shulchan
 * Aruch YD 89:2, no wait), many wait 30 min or 1 h. Defaults: 6 h and 30 min.
 */
export const MEAT_WAIT_MIN = 6 * 60;
export const DAIRY_WAIT_MIN = 30;
export const MEAT_WAITS_H = [1, 3, 6] as const;
export const DAIRY_WAITS_MIN = [0, 30, 60] as const;

const atOf = (date: string, time: string) => new Date(`${date}T${/^\d\d:\d\d/.test(time) ? time.slice(0, 5) : '12:00'}:00`).getTime();

/** What can't be eaten right now and until when (ms), from today's and yesterday's food log. */
export function kosherClock(
  foods: Pick<HealthFood, 'date' | 'time' | 'text' | 'product' | 'productId' | 'tags' | 'deletedAt'>[],
  now: Date,
  waits?: { meatWaitH?: number | null; dairyWaitMin?: number | null },
) {
  const meatMin = (waits?.meatWaitH ?? MEAT_WAIT_MIN / 60) * 60;
  const dairyMin = waits?.dairyWaitMin ?? DAIRY_WAIT_MIN;
  let meat = 0;
  let dairy = 0;
  for (const f of foods) {
    if (f.deletedAt) continue;
    const at = atOf(f.date, f.time);
    if (at > now.getTime()) continue;
    const k = foodKosher(f as Parameters<typeof foodKosher>[0]);
    if (k === 'meat') meat = Math.max(meat, at);
    if (k === 'dairy') dairy = Math.max(dairy, at);
  }
  const t = now.getTime();
  const noDairyUntil = meat && meat + meatMin * 60_000 > t ? meat + meatMin * 60_000 : null;
  const noMeatUntil = dairy && dairyMin > 0 && dairy + dairyMin * 60_000 > t ? dairy + dairyMin * 60_000 : null;
  return { noDairyUntil, noMeatUntil };
}

// ---------------------------------------------------------------- taste + swaps

export interface Taste {
  /** Only these kitchens (none picked = all). */
  cuisines: Cuisine[];
  /** Old single spice choice (no longer used: see `spices`). */
  spice: 0 | 1 | 2;
  /** Only these spice levels: 0 mild, 1 well spiced, 2 hot (none picked = any). */
  spices?: (0 | 1 | 2)[];
  /** Ingredient ids never to suggest ("never tofu"). */
  never: string[];
  /** Allergy / avoid groups (ALLERGIES). */
  allergies: string[];
  rated: Record<string, 1 | -1>;
  maxTime?: number | null;
  level?: 1 | 2 | 3 | null;
  /** Kosher waiting: hours after meat, minutes after dairy (defaults 6 h / 30 min). */
  meatWaitH?: number | null;
  dairyWaitMin?: number | null;
}

/**
 * What each allergy / avoid choice leaves out. Every ingredient that contains
 * it (or usually does in Israeli shops) is listed, also the new ones:
 * kitchen.test.ts checks each list against the ingredient table.
 * - nuts: tree nuts + peanuts (the chip says "Nuts & peanuts").
 * - sesame: tahini, hummus, za'atar, halva; challah is usually topped with sesame.
 * - gluten: wheat / barley / oats (not certified gluten-free), soy sauce is
 *   brewed with wheat, cornflakes have barley malt.
 * - soy: dark chocolate has soy lecithin.
 */
export const ALLERGIES: Record<string, string[]> = {
  nuts: ['almonds', 'walnuts', 'pine-nuts', 'peanut-butter', 'pistachio', 'cashew'],
  sesame: ['tahini', 'sesame', 'hummus', 'zaatar', 'halva', 'challah'],
  fish: ['salmon', 'tilapia', 'sea-bream', 'cod', 'tuna-can', 'bass', 'mullet'],
  eggs: ['egg', 'egg-white', 'mayo-light', 'challah'],
  dairy: ['cottage', 'white-cheese', 'labneh', 'yogurt', 'yogurt-0', 'milk', 'feta', 'yellow-cheese', 'mozzarella', 'parmesan', 'butter', 'sour-cream', 'ricotta', 'dark-chocolate'],
  gluten: [
    'pasta', 'pasta-ww', 'flour', 'flour-ww', 'breadcrumbs', 'cornflakes', 'pita-ww', 'pita-white', 'bread-ww', 'challah', 'tortilla-ww', 'bun-ww',
    'couscous-ww', 'ptitim', 'bulgur', 'semolina', 'oats', 'phyllo', 'puff-pastry', 'matza-flour', 'soy-sauce',
  ],
  soy: ['soy-sauce', 'soy-drink', 'tofu', 'dark-chocolate'],
};

const LITTLE = new Set<string>(['spice', 'herb']);

/**
 * The recipe without the ingredients you never eat: each one is replaced by
 * its first working swap (not avoided, keeps the dish kosher); a spice or herb
 * with no swap is just left out. null = no way to make it.
 */
export function applySwaps(r: Recipe, avoid: Set<string>, ing: Map<string, Ingredient>): { recipe: Recipe; swapped: [string, string | null][] } | null {
  const x = swapAvoided(r, avoid, ing);
  return x.blocked.length ? null : { recipe: x.recipe, swapped: x.swapped };
}

/** Like applySwaps, but an avoided ingredient with no working swap stays in and is listed in `blocked`. */
export function swapAvoided(r: Recipe, avoid: Set<string>, ing: Map<string, Ingredient>): { recipe: Recipe; swapped: [string, string | null][]; blocked: string[] } {
  if (!r.ing.some(([id]) => avoid.has(id))) return { recipe: r, swapped: [], blocked: [] };
  const out: [string, number][] = [];
  const swapped: [string, string | null][] = [];
  const blocked: string[] = [];
  for (const [id, g] of r.ing) {
    if (!avoid.has(id)) {
      out.push([id, g]);
      continue;
    }
    const i = ing.get(id);
    const alt = (i?.swaps ?? []).find((s) => !avoid.has(s) && !r.ing.some(([x]) => x === s) && !kosherProblem({ ing: [...r.ing.filter(([x]) => x !== id), [s, g]] }, ing));
    if (alt) {
      out.push([alt, g]);
      swapped.push([id, alt]);
    } else if (i && LITTLE.has(i.group)) swapped.push([id, null]);
    else {
      out.push([id, g]);
      blocked.push(id);
    }
  }
  return { recipe: { ...r, ing: out }, swapped, blocked };
}

/** What one person avoids: the never list + every ingredient of their allergies. */
export const avoidOf = (t: Pick<Taste, 'never' | 'allergies'>) => new Set([...t.never, ...t.allergies.flatMap((a) => ALLERGIES[a] ?? [])]);

/**
 * Swaps that work for one ingredient of this dish (recipe window ⋯ > Swap
 * for…): its known swaps that aren't avoided, aren't in the dish already and
 * keep the dish kosher.
 */
export function swapChoices(r: Pick<Recipe, 'ing'>, id: string, ing: Map<string, Ingredient>, avoid: Set<string> = new Set()): string[] {
  const g = r.ing.find(([x]) => x === id)?.[1] ?? 0;
  const rest = r.ing.filter(([x]) => x !== id);
  return (ing.get(id)?.swaps ?? []).filter((s) => ing.has(s) && !avoid.has(s) && !rest.some(([x]) => x === s) && !kosherProblem({ ing: [...rest, [s, g]] }, ing));
}

/** The dish with my own swaps (one that would break kosher or double an ingredient is skipped). */
export function withMySwaps(r: Recipe, sw: Record<string, string> | undefined, ing: Map<string, Ingredient>): Recipe {
  if (!sw) return r;
  let out = r.ing;
  for (const [from, to] of Object.entries(sw)) {
    const idx = out.findIndex(([x]) => x === from);
    if (!ing.has(to) || idx < 0 || out.some(([x]) => x === to)) continue;
    const next = out.map((p, j) => (j === idx ? ([to, p[1]] as [string, number]) : p));
    if (kosherProblem({ ing: next }, ing)) continue;
    out = next;
  }
  return out === r.ing ? r : { ...r, ing: out };
}

/** Meals to make of a dish: my number for it, else the old "batch cooking" number, else the recipe's own (1-20). */
export function mealsOf(k: { meals?: Record<string, number>; batch?: boolean; batchMeals?: number }, r: Pick<Recipe, 'id' | 'servings'>) {
  const n = k.meals?.[r.id] ?? (k.batch && k.batchMeals ? k.batchMeals : r.servings);
  return Math.min(20, Math.max(1, Math.round(n)));
}

export interface MyVersion {
  /** Ready to cook: swaps done, amounts for my number of meals. */
  recipe: Recipe;
  /** Never / allergy swaps (null = just left out, a spice or herb). */
  swapped: [string, string | null][];
  /** My own swaps: [in the recipe, what I use]. */
  mine: [string, string][];
  /** Avoided ingredients with no working swap (still in the dish). */
  blocked: string[];
}

/** The dish as this person makes it: own swaps, then never / allergy swaps, then their number of meals. */
export function myVersion(r: Recipe, x: { swapIn?: Record<string, string>; avoid: Set<string>; meals: number }, ing: Map<string, Ingredient>): MyVersion {
  const own = withMySwaps(r, x.swapIn, ing);
  const mine = r.ing.map(([id], j) => [id, own.ing[j][0]] as [string, string]).filter(([a, b]) => a !== b);
  const sw = swapAvoided(own, x.avoid, ing);
  return { recipe: scaleRecipe(sw.recipe, x.meals), swapped: sw.swapped, mine, blocked: sw.blocked };
}

/** Leftovers keep 3-4 days in the fridge (USDA FSIS, "Leftovers and Food Safety"). */
export const LEFTOVER_DAYS = 3;

/**
 * How many times a dish was made: each day Cook mode was finished, plus days
 * it was eaten from the Kitchen ("I ate it" / My meals) - except eating it
 * again within 3 days of the last time it was made, which is leftovers, not
 * a new pot.
 */
export function cookedDays(id: string, cooked: string[] | undefined, foods: Pick<HealthFood, 'productId' | 'date' | 'deletedAt'>[]): number {
  const made = new Set(cooked ?? []);
  const days = new Set(made);
  for (const f of foods) if (!f.deletedAt && f.productId === `kitchen:${id}`) days.add(f.date);
  let n = 0;
  let last: string | null = null;
  for (const d of [...days].sort()) {
    if (!made.has(d) && last && dayDiff(parseISODate(last), parseISODate(d)) <= LEFTOVER_DAYS) continue;
    n++;
    last = d;
  }
  return n;
}

/**
 * The shopping list's dishes: each planned one from today on (as many times
 * as it's planned) + dishes added from their window that aren't planned.
 */
export function shopDishes(plan: Record<string, string[]>, shopFor: Record<string, string> | undefined, today: string): string[] {
  const planned = Object.entries(plan)
    .filter(([d]) => d >= today)
    .flatMap(([, ids]) => ids);
  return [...planned, ...Object.keys(shopFor ?? {}).filter((id) => !planned.includes(id))];
}

/** Added-from-the-window dishes still wanted: dropped 14 days after being added. */
export function freshShopFor(shopFor: Record<string, string> | undefined, today: string): Record<string, string> {
  const from = new Date(`${today}T12:00`);
  from.setDate(from.getDate() - 14);
  const min = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
  return Object.fromEntries(Object.entries(shopFor ?? {}).filter(([, d]) => d >= min));
}

/**
 * A Food line for `portions` meals of a home-made dish (Cook mode's end and
 * "I ate it"). A home-made portion is an estimate (the pot is shared by eye),
 * so it is never "exact".
 */
export function recipeFood(db: FoodsIL, r: Recipe, ing: Map<string, Ingredient>, portions: number, now: Date, name: string): Omit<HealthFood, Exclude<keyof SyncMeta, 'visibility'>> {
  const n = sumNutrients(db, r.ing, ing);
  const k = portions / r.servings;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const kosher = kosherOf(r, ing);
  const h = now.getHours();
  const snack = r.meal.every((m) => m === 'snack') || slotFor(now) === 'snack';
  const per100 = (v: number) => (n.grams ? r1((v / n.grams) * 100) : 0);
  const pad = (x: number) => String(x).padStart(2, '0');
  const tags = [
    ...(r.tags?.includes('fried') || r.method === 'fry' ? ['fried'] : []),
    ...(kosher === 'dairy' ? ['dairy'] : []),
    ...(r.ing.some(([id]) => ing.get(id)?.group === 'meat') ? ['redmeat'] : []),
    ...(n.grams && (n.fiber / n.grams) * 100 >= 6 ? ['fiber'] : []),
  ];
  const one = recipeNutrition(db, r, ing).serving;
  return {
    visibility: 'private',
    kind: 'food',
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(h)}:${pad(now.getMinutes())}`,
    meal: snack ? 'snack' : h < 11 ? 'breakfast' : h < 16 ? 'lunch' : 'dinner',
    snack,
    label: snack ? 'snack' : 'meal',
    text: name,
    tags,
    grams: Math.round((n.grams / r.servings) * portions),
    kcal: Math.round(n.kcal * k),
    protein: r1(n.protein * k),
    fat: r1(n.fat * k),
    carbs: r1(n.carbs * k),
    sugars: r1(n.sugars * k),
    fiber: r1(n.fiber * k),
    satFat: r1(n.satFat * k),
    sodium: Math.round(n.sodium * k),
    per100: { kcal: per100(n.kcal), protein: per100(n.protein), fat: per100(n.fat), carbs: per100(n.carbs), sugars: per100(n.sugars), fiber: per100(n.fiber), satFat: per100(n.satFat), sodium: per100(n.sodium) },
    source: 'recipe',
    productId: `kitchen:${r.id}`,
    exact: false,
    grade: dishGrade(one, plantGrams(r, ing) / r.servings),
    red: [],
    kosher,
  };
}

/**
 * 0 mild / 1 well spiced / 2 hot. Hot = chili heat; hawaij (cumin, black
 * pepper, turmeric, cardamom) is aromatic, so it's "well spiced".
 */
export function spiceOf(r: Pick<Recipe, 'ing'>): 0 | 1 | 2 {
  const ids = new Set(r.ing.map(([id]) => id));
  if (ids.has('chili') || ids.has('chili-flakes')) return 2;
  return ['paprika', 'cumin', 'baharat', 'zaatar', 'turmeric', 'sumac', 'ginger', 'garlic', 'hawaij'].some((x) => ids.has(x)) ? 1 : 0;
}

/**
 * Taste is a real filter (owner, Dec 2026): picked kitchens and spice levels
 * show ONLY those dishes; nothing picked = everything.
 */
export function tasteOK(r: Pick<Recipe, 'cuisine' | 'ing'> & { id?: string }, t: Pick<Taste, 'cuisines' | 'spices'>): boolean {
  // My own recipes have no kitchen of their own, so only the spice level counts for them.
  if (t.cuisines.length && !r.id?.startsWith('my:') && !t.cuisines.includes(r.cuisine)) return false;
  if (t.spices?.length && !t.spices.includes(spiceOf(r))) return false;
  return true;
}

/** The dish's main protein (for variety): poultry, meat, fish, egg, dairy, legume or none. */
export function mainProtein(r: Pick<Recipe, 'ing'>, ing: Map<string, Ingredient>): string {
  const by = new Map<string, number>();
  for (const [id, g] of r.ing) {
    const i = ing.get(id);
    if (!i) continue;
    const k = i.group === 'egg' ? 'egg' : i.group === 'dairy' ? (i.id === 'butter' ? '' : 'dairy') : ['poultry', 'meat', 'fish', 'legume'].includes(i.group) ? i.group : '';
    if (k) by.set(k, (by.get(k) ?? 0) + g);
  }
  return [...by.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'none';
}

/** Grams of vegetables, fruit and legumes in the dish. */
export function plantGrams(r: Pick<Recipe, 'ing'>, ing: Map<string, Ingredient>) {
  return r.ing.reduce((a, [id, g]) => {
    const grp = ing.get(id)?.group;
    return a + (grp === 'veg' || grp === 'fruit' || grp === 'legume' || grp === 'herb' ? g : 0);
  }, 0);
}

/** Healthy mark of a home-cooked dish: Nutri-Score 2023 per 100 g (fruit/veg/legume share from its ingredients). */
export function dishGrade(n: Nutrients, plantG: number) {
  if (!n.grams) return null;
  const k = 100 / n.grams;
  return nutriScore(
    { kcal: n.kcal * k, protein: n.protein * k, fat: n.fat * k, carbs: n.carbs * k, sugars: n.sugars * k, fiber: n.fiber * k, satFat: n.satFat * k, sodium: n.sodium * k },
    { kind: 'food', fvl: Math.min(100, (plantG / n.grams) * 100) },
  )?.grade ?? null;
}

// ---------------------------------------------------------------- scoring

export interface DayIntake {
  kcal: number;
  protein: number;
  fiber: number;
  /** Logged foods today (with tags / names). */
  foods: Pick<HealthFood, 'date' | 'time' | 'text' | 'product' | 'productId' | 'tags' | 'kcal' | 'deletedAt'>[];
}

export interface SuggestInput {
  recipes: Recipe[];
  ing: Map<string, Ingredient>;
  db: FoodsIL;
  now: Date;
  /** Today's food + yesterday's (for the kosher clock). */
  today: DayIntake;
  yesterday?: DayIntake['foods'];
  /** Kitchen recipe ids eaten in the last days (newest first), for variety. */
  recentRecipes?: string[];
  /** Main proteins already eaten today (from recipes) */
  goals?: { kcal: number; protein: number; fiber: number } | null;
  weightKg?: number | null;
  taste: Taste;
  slot?: Slot;
  crave?: string | null;
  /** "My fridge": what's at home. */
  fridge?: string[] | null;
  /** Extra points by main protein (week plan: no same protein two days running, red meat <= 2 a week, fish >= 2). */
  mainBias?: Record<string, number>;
  /** This meal's part of what's left of the day (whole-day ideas, `dayPlan`); else what's left is split evenly between the meals still ahead. */
  share?: number;
  /** Dishes for any meal (Recipes window: craving / my fridge). */
  anyMeal?: boolean;
  /** Real clock time cooking could start (main page). A dish that can't be ready by
   *  the meal (`now`) + READY_SLACK_MIN is left out: no 12-hour hamin for lunch at 07:30. */
  startAt?: Date;
}

/** A meal can be eaten a little later than its usual hour (minutes). */
export const READY_SLACK_MIN = 90;

export type Why = 'protein' | 'light' | 'fits' | 'fiber' | 'veg' | 'notFried' | 'healthy' | 'taste' | 'liked' | 'variety' | 'quick' | 'crave' | 'fridge' | 'noDairy' | 'noMeat';

export interface Suggestion {
  recipe: Recipe;
  serving: Nutrients;
  kosher: Kosher;
  grade: ReturnType<typeof dishGrade>;
  score: number;
  why: Why[];
  swapped: [string, string | null][];
  /** Fridge mode: ingredients that are missing (not counting spices/oil/salt). */
  missing?: string[];
}

const FRIED_WORDS = /מטוגן|טוגנים|צ'יפס|צ׳יפס|שניצל|פלאפל|fried|fries|chips|schnitzel|falafel|nuggets|tempura/i;
const STAPLE_IDS = new Set(['olive-oil', 'canola-oil', 'salt', 'sugar', 'flour', 'baking-powder', 'onion', 'garlic']);
/**
 * Basics most kitchens always have: dry spices, cooking oil, salt, sugar,
 * flour, baking powder, onion and garlic. They count as at home (not on the
 * shopping list unless marked "ran out", not "missing" in My fridge). Fresh
 * herbs, fresh ginger, butter, sauces and stock are bought like anything else.
 */
export const isStaple = (i: Ingredient | undefined) => !!i && ((i.group === 'spice' && i.id !== 'ginger') || STAPLE_IDS.has(i.id));

/** How many of a dish's ingredients aren't at home (staples count as at home unless marked "ran out"). */
export function missingCount(r: Pick<Recipe, 'ing'>, have: string[], out: string[], ing: Map<string, Ingredient>): number {
  return r.ing.filter(([id]) => (isStaple(ing.get(id)) ? out.includes(id) : !have.includes(id))).length;
}

/** All recipes that can be suggested now, best first, each with its reasons. */
export function suggest(x: SuggestInput): Suggestion[] {
  const { ing, db, now, today, taste } = x;
  const goals = x.goals ?? null;
  const kcalLeft = goals ? goals.kcal - today.kcal : null;
  const slot = x.slot ?? slotFor(now, kcalLeft);
  const clock = kosherClock([...(x.yesterday ?? []), ...today.foods], now, taste);
  const avoid = new Set([...taste.never, ...taste.allergies.flatMap((a) => ALLERGIES[a] ?? [])]);
  const friedToday = today.foods.some((f) => !f.deletedAt && ((f.tags ?? []).includes('fried') || FRIED_WORDS.test(`${f.text} ${f.product ?? ''}`)));
  const recent = x.recentRecipes ?? [];
  // Meals still to come today (incl. this one), for spreading what's left.
  const h = now.getHours();
  const mealsLeft = slot === 'snack' ? 1 : h < 11 ? 3 : h < 16 ? 2 : 1;
  const proteinLeft = goals ? Math.max(0, goals.protein - today.protein) : null;
  // ~0.4 g/kg a meal, more when the day is behind, but no more than ~0.6 g/kg
  // (the upper per-meal amount in the same paper; the rest goes to later meals / snacks).
  const pMin = x.weightKg ? 0.4 * x.weightKg : 25;
  const pMax = x.weightKg ? 0.6 * x.weightKg : 40;
  const part = x.share ?? 1 / mealsLeft;
  const perMealProtein = Math.min(pMax, Math.max(pMin, proteinLeft != null ? proteinLeft * part : 0));
  const kcalTarget = kcalLeft != null ? Math.max(150, kcalLeft * part) : slot === 'snack' ? 200 : slot === 'breakfast' ? 450 : 600;
  const proteinsToday = new Set<string>(
    today.foods
      .filter((f) => !f.deletedAt)
      .map((f) => {
        const t = `${f.text} ${f.product ?? ''}`;
        return /עוף|הודו|פרגית|chicken|turkey|שניצל|schnitzel/i.test(t) ? 'poultry' : /בקר|כבש|טלה|beef|lamb|steak|סטייק|המבורגר|burger|קבב|kebab/i.test(t) ? 'meat' : /דג|סלמון|טונה|fish|salmon|tuna/i.test(t) ? 'fish' : '';
      })
      .filter(Boolean),
  );
  const out: Suggestion[] = [];
  for (const base of x.recipes) {
    if (x.crave ? !base.crave?.includes(x.crave) : !x.anyMeal && !base.meal.includes(slot)) continue;
    if (taste.rated[base.id] === -1) continue;
    if (x.startAt && x.startAt.getTime() + base.time * 60_000 > now.getTime() + READY_SLACK_MIN * 60_000) continue;
    if (taste.maxTime && base.time > taste.maxTime) continue;
    if (taste.level && base.level > taste.level) continue;
    const sw = applySwaps(base, avoid, ing);
    if (!sw) continue;
    const r = sw.recipe;
    if (!tasteOK(r, taste)) continue;
    const kosher = kosherOf(r, ing);
    if (kosher === 'dairy' && clock.noDairyUntil) continue;
    if (kosher === 'meat' && clock.noMeatUntil) continue;
    const { serving } = recipeNutrition(db, r, ing);
    const plants = plantGrams(r, ing) / r.servings;
    const grade = dishGrade(serving, plants);
    const fried = r.tags?.includes('fried') || r.method === 'fry';
    const why: Why[] = [];
    let s = 0;
    // Calories: close to what's left for this meal; never far over the day's goal.
    const kRatio = serving.kcal / kcalTarget;
    s -= Math.abs(1 - kRatio) * 3;
    if (kcalLeft != null && serving.kcal > kcalLeft + 150) s -= 6;
    else if (kcalLeft != null && kRatio <= 1.1) why.push(kcalLeft < 600 ? 'light' : 'fits');
    // Protein: enough for this meal (more points when the day is behind).
    const pRatio = Math.min(1.5, serving.protein / perMealProtein);
    s += (slot === 'snack' ? 1 : 3) * Math.min(1, pRatio);
    if (proteinLeft != null && proteinLeft > 30 && pRatio >= 0.9) {
      s += 2;
      why.push('protein');
    }
    // Fiber and vegetables.
    if (goals && goals.fiber - today.fiber > 10 && serving.fiber >= 8) {
      s += 1.5;
      why.push('fiber');
    }
    if (plants >= 150) {
      s += 1;
      why.push('veg');
    }
    // Fried: mostly not, never twice a day.
    if (fried) s -= friedToday ? 8 : 2;
    else if (friedToday) why.push('notFried');
    // Healthy dish (Nutri-Score A/B), sodium, sugars.
    const mark = markOf(grade);
    if (mark === 'healthy') {
      s += 1.5;
      why.push('healthy');
    } else if (mark === 'less') s -= 1.5;
    if (serving.sodium > 1000) s -= 1;
    if (serving.sugars * 4 > serving.kcal * 0.25 && slot !== 'snack') s -= 1;
    // Variety.
    const main = mainProtein(r, ing);
    if (main !== 'none' && main !== 'legume' && proteinsToday.has(main)) s -= 2;
    else if (proteinsToday.size && main !== 'none') why.push('variety');
    s += x.mainBias?.[main] ?? 0;
    const idx = recent.indexOf(base.id);
    if (idx >= 0) s -= idx < 3 ? 4 : 1.5;
    // Taste.
    if (taste.cuisines.includes(r.cuisine)) {
      s += 1.5;
      why.push('taste');
    }
    if (taste.rated[base.id] === 1) {
      s += 1.5;
      why.push('liked');
    }
    if (r.time <= 25) why.push('quick'); // same as the "Up to 25 min" chip
    if (x.crave) {
      why.unshift('crave');
      if (!fried) s += 3;
    }
    if (kosher !== 'dairy' && clock.noDairyUntil) why.push('noDairy');
    if (kosher !== 'meat' && clock.noMeatUntil) why.push('noMeat');
    let missing: string[] | undefined;
    if (x.fridge) {
      const have = new Set(x.fridge);
      missing = r.ing.map(([id]) => id).filter((id) => !have.has(id) && !isStaple(ing.get(id)));
      const main2 = r.ing.filter(([id]) => !isStaple(ing.get(id)));
      if (!main2.some(([id]) => have.has(id))) continue;
      s += 4 - Math.min(4, missing.length * 1.2);
      why.unshift('fridge');
    }
    out.push({ recipe: r, serving, kosher, grade, score: Math.round(s * 100) / 100, why: [...new Set(why)], swapped: sw.swapped, missing });
  }
  // Same order all day (stable), varied from day to day.
  const seed = Number(now.toISOString().slice(0, 10).replace(/-/g, ''));
  const jitter = (id: string) => {
    let h2 = seed;
    for (const c of id) h2 = (h2 * 31 + c.charCodeAt(0)) % 1000003;
    return (h2 % 100) / 250; // 0 - 0.4
  };
  return out.sort((a, b) => b.score + jitter(b.recipe.id) - (a.score + jitter(a.recipe.id)));
}

/**
 * A varied week of dinners (Plan > Fill the week). Each dinner is sized like a
 * normal day's dinner (~35% of the day's calories and protein; the rest is
 * eaten earlier). Variety rules: never the same dish twice, not the same main
 * protein two days running, red meat at most twice a week (WCRF/AICR: limit
 * red meat to ~350-500 g cooked a week), fish at least twice a week (Israeli
 * MoH 2019 / AHA), and a vegetarian (legume) dinner once.
 */
export function planWeek(x: Omit<SuggestInput, 'now' | 'today' | 'slot' | 'crave' | 'fridge' | 'mainBias'>, days: string[], already: Record<string, string[]>) {
  const plan: Record<string, string[]> = { ...already };
  const used: string[] = Object.values(plan).flat();
  const mains: string[] = [];
  const mainOf = new Map(x.recipes.map((r) => [r.id, mainProtein(r, x.ing)]));
  for (const d of days) {
    if (plan[d]?.length) {
      mains.push(mainOf.get(plan[d][0]) ?? 'none');
      continue;
    }
    const g = x.goals;
    const eaten = g ? { kcal: g.kcal * 0.65, protein: g.protein * 0.65, fiber: g.fiber * 0.6 } : { kcal: 0, protein: 0, fiber: 0 };
    const count = (m: string) => mains.filter((y) => y === m).length;
    const bias: Record<string, number> = {};
    const prev = mains[mains.length - 1];
    if (prev && prev !== 'none') bias[prev] = (bias[prev] ?? 0) - 6;
    if (count('meat') >= 2) bias.meat = (bias.meat ?? 0) - 6;
    if (count('fish') < 2) bias.fish = (bias.fish ?? 0) + 1.5;
    else bias.fish = (bias.fish ?? 0) - 1.5;
    if (count('legume') < 1) bias.legume = (bias.legume ?? 0) + 1;
    const list = suggest({ ...x, now: new Date(`${d}T19:00:00`), today: { ...eaten, foods: [] }, recentRecipes: [...used].reverse(), slot: 'dinner', mainBias: bias });
    const pick = list.find((s) => !used.includes(s.recipe.id));
    if (!pick) continue;
    plan[d] = [pick.recipe.id];
    used.push(pick.recipe.id);
    mains.push(mainOf.get(pick.recipe.id) ?? 'none');
  }
  return plan;
}

// ---------------------------------------------------------------- whole-day ideas

/** Meals the Kitchen page can show ideas for; the person picks which (owner, demo F). */
export const DAY_MEALS = ['breakfast', 'lunch', 'dinner'] as const;
export type DayMeal = (typeof DAY_MEALS)[number];

/**
 * Each meal's part of the day's calories and protein. There is no official
 * split: the common advice is a moderate breakfast (about 20-30%), a bigger
 * lunch (35-40%) and dinner 25-35%, close to what adults really eat (women in
 * one study about 25 / 37 / 39%). Dinner 35% = the week plan's dinners.
 */
export const MEAL_SHARE: Record<DayMeal, number> = { breakfast: 0.25, lunch: 0.4, dinner: 0.35 };
/** The hour a meal's time is over (as in `slotFor`), and its usual hour (for the meat / dairy waits). */
const MEAL_END: Record<DayMeal, number> = { breakfast: 11, lunch: 16, dinner: 22 };
const MEAL_AT: Record<DayMeal, number> = { breakfast: 8, lunch: 13, dinner: 19 };

/** Meals already eaten today: a food with the Meal pill logged at that meal (snacks and drinks don't count). */
export function mealsEaten(foods: Pick<HealthFood, 'meal' | 'label' | 'snack' | 'deletedAt'>[]): Set<DayMeal> {
  const out = new Set<DayMeal>();
  for (const f of foods) if (!f.deletedAt && (DAY_MEALS as readonly string[]).includes(f.meal) && labelOf(f) === 'meal') out.add(f.meal as DayMeal);
  return out;
}

export interface PlannedMeal {
  meal: DayMeal;
  /** This meal's part of what's left of the day (calories, protein). */
  share: number;
  /** About when it is eaten: its usual hour, or now when that has passed (for the meat / dairy waits). */
  at: Date;
}

/**
 * The picked meals still ahead today (not eaten, their time not over), each
 * with its part of what's left of the day: `MEAL_SHARE` shared between ALL
 * the meals still ahead, picked or not, so a dinner idea stays dinner-sized.
 * When no picked meal is left today: tomorrow's (a whole day ahead).
 */
export function dayPlan(now: Date, picked: readonly DayMeal[], eaten: ReadonlySet<DayMeal>): { tomorrow: boolean; meals: PlannedMeal[] } {
  const h = now.getHours() + now.getMinutes() / 60;
  const usual = (m: DayMeal, d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), MEAL_AT[m]);
  const ahead = DAY_MEALS.filter((m) => !eaten.has(m) && h < MEAL_END[m]);
  const today = ahead.filter((m) => picked.includes(m));
  if (today.length) {
    const sum = ahead.reduce((a, m) => a + MEAL_SHARE[m], 0);
    return { tomorrow: false, meals: today.map((m) => ({ meal: m, share: MEAL_SHARE[m] / sum, at: new Date(Math.max(now.getTime(), usual(m, now).getTime())) })) };
  }
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { tomorrow: true, meals: DAY_MEALS.filter((m) => picked.includes(m)).map((m) => ({ meal: m, share: MEAL_SHARE[m], at: usual(m, next) })) };
}

/** Two dishes eaten at these times keep the waits between meat and dairy (the person's own waits, as in `kosherClock`). */
export function kosherPairOK(a: { kosher: Kosher; at: Date }, b: { kosher: Kosher; at: Date }, waits?: { meatWaitH?: number | null; dairyWaitMin?: number | null }): boolean {
  const [x, y] = a.at.getTime() <= b.at.getTime() ? [a, b] : [b, a];
  const gap = (y.at.getTime() - x.at.getTime()) / 60_000;
  if (x.kosher === 'meat' && y.kosher === 'dairy') return gap >= (waits?.meatWaitH ?? MEAT_WAIT_MIN / 60) * 60;
  if (x.kosher === 'dairy' && y.kosher === 'meat') return gap > 0 && gap >= (waits?.dairyWaitMin ?? DAIRY_WAIT_MIN);
  return true;
}

/** A dish on another meal card. */
export interface CardDish {
  id: string;
  kosher: Kosher;
  at: Date;
  main: string;
}

/**
 * The next idea for one meal card: the best one this card hasn't shown, not
 * on another card, keeping the meat / dairy waits with the other cards'
 * dishes; a different chicken / meat / fish than the other cards when there
 * is one ("no same protein twice a day").
 */
export function pickIdea(
  list: Suggestion[],
  seen: ReadonlySet<string>,
  at: Date,
  others: CardDish[],
  ing: Map<string, Ingredient>,
  waits?: { meatWaitH?: number | null; dairyWaitMin?: number | null },
): Suggestion | null {
  const ok = list.filter((s) => !seen.has(s.recipe.id) && others.every((o) => o.id !== s.recipe.id && kosherPairOK({ kosher: s.kosher, at }, o, waits)));
  const used = new Set<string>(others.map((o) => o.main).filter((m) => m === 'poultry' || m === 'meat' || m === 'fish'));
  return ok.find((s) => !used.has(mainProtein(s.recipe, ing))) ?? ok[0] ?? null;
}

/** Amounts for `meals` portions (batch cooking / cooking for two). */
export function scaleRecipe(r: Recipe, meals: number): Recipe {
  const k = meals / r.servings;
  return { ...r, servings: meals, ing: r.ing.map(([id, g]) => [id, Math.round(g * k * 10) / 10]) };
}

// ---------------------------------------------------------------- amounts in kitchen words

/** Grams in one level teaspoon / tablespoon (USDA household measures; MoH spoon portions). */
const SPOON: Record<string, [number, number]> = {
  salt: [6, 18],
  sugar: [4, 12.5],
  'baking-powder': [4, 12],
  yeast: [3, 9],
  'olive-oil': [4.5, 13.5],
  'canola-oil': [4.5, 13.5],
  honey: [7, 21],
  silan: [7, 21],
  tahini: [5, 15],
  'peanut-butter': [5.3, 16],
  'soy-sauce': [5.3, 16],
  'lemon-juice': [5, 15],
  vinegar: [5, 15],
  balsamic: [5, 15],
  mustard: [5, 15],
  'mayo-light': [5, 15],
  'tomato-paste': [5.5, 16],
  cocoa: [2.5, 7.5],
  sesame: [3, 9],
  'garlic-powder': [3, 9],
  'onion-powder': [2.4, 7],
};

export type KitchenAmount = { n: number; unit: 'tsp' | 'tbsp' | 'piece' | 'g' | 'ml'; grams: number; approx: boolean };

const quarter = (x: number) => Math.round(x * 4) / 4;
const half = (x: number) => Math.round(x * 2) / 2;

/** "2 eggs", "1½ tbsp", "300 g" — how a recipe says an amount. */
export function kitchenAmount(i: Ingredient | undefined, g: number): KitchenAmount {
  const grams = Math.round(g);
  if (!i) return { n: grams, unit: 'g', grams, approx: false };
  if (i.piece && g >= i.piece * 0.45) {
    const n = half(g / i.piece);
    if (n >= 0.5 && n <= 12) return { n, unit: 'piece', grams, approx: true };
  }
  const sp = SPOON[i.id] ?? (i.group === 'spice' ? [2.5, 7.5] : i.group === 'fat' ? [4.5, 13.5] : null);
  if (sp && g <= sp[1] * 4) {
    if (g >= sp[1] * 0.9) return { n: half(g / sp[1]), unit: 'tbsp', grams, approx: true };
    return { n: Math.max(0.25, quarter(g / sp[0])), unit: 'tsp', grams, approx: true };
  }
  if (i.id === 'broth' || i.id === 'chicken-broth' || i.id === 'milk' || i.id === 'soy-drink' || i.id === 'coconut-milk') return { n: grams, unit: 'ml', grams, approx: false };
  return { n: grams, unit: 'g', grams, approx: false };
}

/** Shopping list: what the planned dishes need (grams per ingredient), x batch. */
export function shoppingNeeds(recipes: Recipe[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of recipes) for (const [id, g] of r.ing) m.set(id, (m.get(id) ?? 0) + g);
  return m;
}

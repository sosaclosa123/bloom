// Brand products (owner, Dec 2026, phase 6): the ⓘ next to an ingredient in
// a recipe shows the product the recipe uses and the main Israeli brands of
// it, which one is healthier and why, and "Use it" puts that product's numbers
// into the dish. Pure logic, tested (products.test.ts). Data:
// src/data/products.ts (numbers from each product's own label).
//
// Healthier = lower Nutri-Score 2023 points (the same score as the Food tab's
// healthy dot, src/shared/nutrition.ts) plus points for additives with a
// health reason behind them:
//  - colourings: +2 for the six "Southampton" colours that must carry the EU
//    warning "may have an adverse effect on activity and attention in
//    children" (Regulation (EC) 1333/2008, Annex V: E102, E104, E110, E122,
//    E124, E129), +1 for any other added colouring;
//  - non-sugar sweeteners: +2 (WHO guideline, May 2023: not recommended for
//    weight control or to lower disease risk);
//  - preservatives: +1, every other additive +0.25 (safe at permitted levels;
//    "fewer additives" only decides between products that are otherwise
//    about the same, as in the owner's example).
// A product is shown as "★ Healthier" only when it is at least 1 point better
// than the one in the recipe, and the reasons are the real differences
// between the two labels (with the trade-offs, if any).
import type { Ingredient } from '../data/ingredients';
import { nutriScore, redLabels, type FoodFacts, type Grade, type RedLabel } from './nutrition';

/** Per 100 g (or 100 ml when the label is per ml) exactly as printed on the label. Sodium in mg. */
export interface LabelN {
  kcal: number;
  protein: number;
  carbs: number;
  sugars: number;
  fat: number;
  satFat: number;
  sodium: number;
  fiber: number;
}

export interface Product {
  /** "tnuva-cottage-5" */
  id: string;
  /** The ingredient it is (src/data/ingredients.ts). */
  ing: string;
  /** Brand key (BRANDS in src/data/products.ts). */
  brand: string;
  /** Name without the brand, as on the pack. */
  he: string;
  en: string;
  /** Pack size, e.g. "250 g" ('' = no photo shows it). */
  size: string;
  /** Barcode (EAN-13). */
  code: string;
  n: LabelN;
  /** The label is per 100 ml: grams per ml to turn it into per 100 g. */
  perMl?: number;
  /** The label is per 100 g drained (canned fish): recipes weigh it drained too. */
  drained?: boolean;
  /** Ingredients as printed (Hebrew) and in English. */
  ingHe: string;
  ingEn: string;
  /** Additives in the ingredient list (E-numbers; "flavor" = flavourings). */
  adds: string[];
  /** Values this pack's label does not print (older labels): shown as "—" on
   *  the label; `n` then holds the Ministry of Health value of the same food,
   *  used only for the healthier comparison. */
  notPrinted?: (keyof LabelN)[];
  /** Israeli red labels as printed on the pack's front (seen on the photo);
   *  unset = worked out from the label by the rules. (100% sesame tahini:
   *  most fronts show none, Har Bracha's shows saturated fat.) */
  red?: RedLabel[];
  /** Fruit / vegetables / legumes % when the label says it (Nutri-Score). */
  fvl?: number;
  /** Date the numbers were checked against the package photo. */
  checked: string;
  /** Where the package photos came from: Open Food Facts (default) or the official GS1 Israel pack photos (360° spin, sold by online shops). */
  photos?: 'gs1';
}

export type AddClass = 'color' | 'sweetener' | 'preservative' | 'other';

/** E-number -> what it does (EU numbering). */
export function addClass(e: string): AddClass {
  // A list that says only "sulfite" (no number): every sulfite, E220-E228, is a preservative.
  if (e === 'sulfite') return 'preservative';
  const m = /^E(\d{3,4})/i.exec(e);
  if (!m) return 'other';
  const n = +m[1];
  // E170 calcium carbonate is used in doughs as a mineral / acidity regulator, not to colour them.
  if (n === 170) return 'other';
  if (n >= 100 && n < 200) return 'color';
  // E260 acetic acid (= vinegar) is used as a food acid: packs that list it say "no preservatives".
  if (n === 260) return 'other';
  if ((n >= 200 && n <= 252) || (n >= 280 && n <= 285) || n === 1105) return 'preservative';
  if ((n >= 950 && n <= 969) || n === 420 || n === 421 || n === 953) return 'sweetener';
  return 'other';
}

/** The six colours with the EU warning for children (Regulation (EC) 1333/2008, Annex V). */
const SOUTHAMPTON = new Set(['E102', 'E104', 'E110', 'E122', 'E124', 'E129']);

/** The ingredient list was on a photo (an empty list = unknown, so nothing is said about additives). */
export const listKnown = (p: Pick<Product, 'ingHe'>) => p.ingHe.trim() !== '';

/** Label numbers per 100 g. */
export function per100g(p: Pick<Product, 'n' | 'perMl'>): LabelN {
  if (!p.perMl) return p.n;
  const k = 1 / p.perMl;
  const n = p.n;
  return { kcal: n.kcal * k, protein: n.protein * k, carbs: n.carbs * k, sugars: n.sugars * k, fat: n.fat * k, satFat: n.satFat * k, sodium: n.sodium * k, fiber: n.fiber * k };
}

/** How the Nutri-Score treats this ingredient's products. */
export function factsFor(i: Pick<Ingredient, 'id' | 'group'>, p?: Pick<Product, 'fvl' | 'perMl'>): FoodFacts {
  const drink = !!p?.perMl && (i.id === 'milk' || i.id === 'soy-drink');
  const fat = i.group === 'fat' || i.group === 'nut';
  const cheese = i.group === 'dairy' && !['milk', 'yogurt', 'yogurt-0', 'sour-cream'].includes(i.id);
  // Olive, canola (rapeseed) and walnut oils count as fruit / vegetables too (Nutri-Score rule,
  // the same as for the Ministry of Health foods in nutrition.ts): olive oil = B, not C.
  const plant = i.group === 'veg' || i.group === 'fruit' || ['chickpeas-cooked', 'white-beans-cooked', 'kidney-beans', 'olive-oil', 'canola-oil', 'walnut-oil'].includes(i.id);
  // Plain milk carries no red label (its sugar is the milk's own lactose; none
  // of the milk packs shows one), the same rule as plain milk in nutrition.ts.
  return { kind: drink ? 'drink' : fat ? 'fat' : 'food', fvl: p?.fvl ?? (plant ? 100 : 0), cheese, liquid: drink, single: i.id === 'milk' };
}

/** Nutri-Score of a product (on the label's own basis: per 100 ml for drinks). */
export function gradeOf(p: Product, i: Pick<Ingredient, 'id' | 'group'>, noFiber = false): { score: number; grade: Grade } | null {
  const f = factsFor(i, p);
  const n = f.kind === 'drink' ? p.n : per100g(p);
  // A label without a fiber line gets no fiber points (the Nutri-Score's own
  // rule for fiber that isn't declared): an estimate never makes a pack win.
  // `noFiber` = leave fiber out (comparing with a pack that doesn't print it).
  return nutriScore(noFiber || p.notPrinted?.includes('fiber') ? { ...n, fiber: 0 } : n, f);
}

/** The pack's red labels: as printed on its front when known, else by the rules. */
export function redOf(p: Product, i: Pick<Ingredient, 'id' | 'group'>): RedLabel[] {
  if (p.red) return p.red;
  const f = factsFor(i, p);
  return redLabels(f.kind === 'drink' ? p.n : per100g(p), f);
}

export interface Adds {
  colors: string[];
  sweeteners: string[];
  preservatives: string[];
  other: string[];
}
export function addsOf(p: Pick<Product, 'adds'>): Adds {
  const a: Adds = { colors: [], sweeteners: [], preservatives: [], other: [] };
  for (const e of p.adds) {
    const c = addClass(e);
    (c === 'color' ? a.colors : c === 'sweetener' ? a.sweeteners : c === 'preservative' ? a.preservatives : a.other).push(e);
  }
  return a;
}

/** Health points (lower = healthier): Nutri-Score points + additives (see the top of the file); `adds` false = Nutri-Score only. */
export function healthPoints(p: Product, i: Pick<Ingredient, 'id' | 'group'>, adds = true, noFiber = false): number {
  const s = gradeOf(p, i, noFiber)?.score ?? 0;
  if (!adds) return s;
  const a = addsOf(p);
  const colors = a.colors.reduce((t, e) => t + (SOUTHAMPTON.has(e.toUpperCase()) ? 2 : 1), 0);
  return s + colors + (a.sweeteners.length ? 2 : 0) + (a.preservatives.length ? 1 : 0) + a.other.length * 0.25;
}

/** One difference between two products, for "★ Healthier: …" (a = the healthier one, b = the one in the recipe). */
export type Why =
  | { k: 'kcal'; n: number }
  | { k: 'sat' | 'salt' | 'sugar'; a: number; b: number }
  | { k: 'protein' | 'fiber'; a: number; b: number }
  | { k: 'sameProtein'; a: number }
  | { k: 'noColor' | 'noSweet' | 'noPres' }
  | { k: 'fewerAdds'; a: number; b: number }
  | { k: 'butSalt' | 'butSugar' | 'butSat' | 'butKcal' | 'butAdds'; a: number; b: number }
  | { k: 'butPres' };

/** Label numbers stay as printed (3.25 g sat fat is not 3.3). */
const r1 = (v: number) => Math.round(v * 100) / 100;

/**
 * Plain dairy's sugars are the milk's own lactose (milk has about 5 g per
 * 100 g), so a difference there is not a reason; sweetened dairy (more than
 * that) still counts.
 */
const LACTOSE_MAX = 5.5;

/** The real differences between product `a` and `b` (per 100 g of each label), most important first. `i` = their ingredient. */
export function whyBetter(a: Product, b: Product, i?: Pick<Ingredient, 'group'>): Why[] {
  const x = per100g(a);
  const y = per100g(b);
  const lactose = i?.group === 'dairy' && x.sugars <= LACTOSE_MAX && y.sugars <= LACTOSE_MAX;
  const more = (u: number, v: number, abs: number, rel: number) => u - v >= Math.max(abs, v * rel);
  // A number one of the packs doesn't print is never given as a reason.
  const shown = (k: keyof LabelN) => !a.notPrinted?.includes(k) && !b.notPrinted?.includes(k);
  // A difference inside the "low" range of the EU claims rules (Reg.
  // 1924/2006, annex, per 100 g / 100 ml as printed: low sodium <= 120 mg, low
  // sugar <= 5 g, 2.5 g for drinks) is too small to matter: two peanut-only
  // butters with 6 and 32 mg sodium are both "very low salt".
  const saltMatters = Math.max(a.n.sodium, b.n.sodium) > 120;
  const sugarMatters = Math.max(a.n.sugars, b.n.sugars) > (a.perMl || b.perMl ? 2.5 : 5);
  const pros: Why[] = [];
  const cons: Why[] = [];
  if (more(y.kcal, x.kcal, 5, 0.05)) pros.push({ k: 'kcal', n: Math.round(y.kcal - x.kcal) });
  if (shown('satFat') && y.satFat - x.satFat >= 0.5) pros.push({ k: 'sat', a: r1(x.satFat), b: r1(y.satFat) });
  if (shown('sodium') && saltMatters && more(y.sodium, x.sodium, 20, 0.1)) pros.push({ k: 'salt', a: Math.round(x.sodium), b: Math.round(y.sodium) });
  if (shown('sugars') && !lactose && sugarMatters && y.sugars - x.sugars >= 1) pros.push({ k: 'sugar', a: r1(x.sugars), b: r1(y.sugars) });
  // Additives only when both ingredient lists are known (no photo = no claim).
  if (listKnown(a) && listKnown(b)) {
    const ax = addsOf(a);
    const ay = addsOf(b);
    if (ay.colors.length && !ax.colors.length) pros.push({ k: 'noColor' });
    if (ay.sweeteners.length && !ax.sweeteners.length) pros.push({ k: 'noSweet' });
    if (ay.preservatives.length && !ax.preservatives.length) pros.push({ k: 'noPres' });
    if (b.adds.length - a.adds.length >= 2) pros.push({ k: 'fewerAdds', a: a.adds.length, b: b.adds.length });
  }
  if (shown('fiber') && x.fiber - y.fiber >= 1) pros.push({ k: 'fiber', a: r1(x.fiber), b: r1(y.fiber) });
  if (x.protein - y.protein >= 1) pros.push({ k: 'protein', a: r1(x.protein), b: r1(y.protein) });
  else if (Math.abs(x.protein - y.protein) < 0.5 && x.protein >= 5) pros.push({ k: 'sameProtein', a: r1(x.protein) });
  if (shown('sodium') && saltMatters && more(x.sodium, y.sodium, 20, 0.1)) cons.push({ k: 'butSalt', a: Math.round(x.sodium), b: Math.round(y.sodium) });
  if (shown('sugars') && !lactose && sugarMatters && x.sugars - y.sugars >= 1) cons.push({ k: 'butSugar', a: r1(x.sugars), b: r1(y.sugars) });
  if (shown('satFat') && x.satFat - y.satFat >= 0.5) cons.push({ k: 'butSat', a: r1(x.satFat), b: r1(y.satFat) });
  if (more(x.kcal, y.kcal, 5, 0.05)) cons.push({ k: 'butKcal', a: Math.round(x.kcal), b: Math.round(y.kcal) });
  // The pick's own additives are said too (light coconut cream: half the fat, but thickeners + sulfite).
  if (listKnown(a) && listKnown(b)) {
    if (addsOf(a).preservatives.length && !addsOf(b).preservatives.length) cons.push({ k: 'butPres' });
    if (a.adds.length - b.adds.length >= 2) cons.push({ k: 'butAdds', a: a.adds.length, b: b.adds.length });
  }
  return [...pros.slice(0, 3), ...cons];
}

/**
 * `p` with every label number that is not really different from `cur`'s set
 * to `cur`'s (the same bars as whyBetter): the healthier pick then comes only
 * from real differences, never from a number that just crosses a Nutri-Score
 * step (Rami Levy's cornflakes have 7.9 g protein, Telma's 7.0: one more
 * Nutri-Score point, but no real difference - while their sugar is 9.2 vs 7).
 * A number one label doesn't print keeps its value (`notPrinted`).
 */
function alignTo(p: Product, cur: Product, i: Pick<Ingredient, 'group'>): Product {
  const x = per100g(p);
  const y = per100g(cur);
  const more = (u: number, v: number, abs: number, rel: number) => u - v >= Math.max(abs, v * rel);
  const real = (u: number, v: number, abs: number, rel: number) => more(u, v, abs, rel) || more(v, u, abs, rel);
  const shown = (k: keyof LabelN) => !p.notPrinted?.includes(k) && !cur.notPrinted?.includes(k);
  const lactose = i.group === 'dairy' && x.sugars <= LACTOSE_MAX && y.sugars <= LACTOSE_MAX;
  const saltMatters = Math.max(p.n.sodium, cur.n.sodium) > 120;
  const sugarMatters = Math.max(p.n.sugars, cur.n.sugars) > (p.perMl || cur.perMl ? 2.5 : 5);
  const n = { ...p.n };
  if (!real(x.kcal, y.kcal, 5, 0.05)) n.kcal = cur.n.kcal;
  if (shown('satFat') && Math.abs(x.satFat - y.satFat) < 0.5) n.satFat = cur.n.satFat;
  if (shown('sodium') && (!saltMatters || !real(x.sodium, y.sodium, 20, 0.1))) n.sodium = cur.n.sodium;
  if (shown('sugars') && (lactose || !sugarMatters || Math.abs(x.sugars - y.sugars) < 1)) n.sugars = cur.n.sugars;
  if (shown('fiber') && Math.abs(x.fiber - y.fiber) < 1) n.fiber = cur.n.fiber;
  if (Math.abs(x.protein - y.protein) < 1) n.protein = cur.n.protein;
  return { ...p, n };
}

/** A reason that speaks for the pick (not a "but" trade-off, not "same protein"). */
const isPro = (w: Why) => w.k !== 'sameProtein' && !w.k.startsWith('but');

/**
 * The healthiest product of the list when it is at least 1 point better than
 * `cur` and its label shows at least one real advantage (a pick always comes
 * with its reason). Only real differences count (`alignTo`). Additives count
 * only when both ingredient lists are known: a pack without a photo of its
 * list never wins (or loses) on additives. Near ties (under half a point
 * apart) go to the pack with fewer "but" trade-offs, then fewer additives.
 */
export function healthierThan(list: Product[], cur: Product, i: Pick<Ingredient, 'id' | 'group'>): Product | null {
  const found: { p: Product; gain: number; buts: number }[] = [];
  for (const p of list) {
    if (p.id === cur.id) continue;
    // Compare only what both packs tell: additives when both ingredient lists
    // are known, fiber when both labels print it (Tzabar's hummus prints no
    // fiber line, so another hummus can't win on fiber it may also have).
    const both = listKnown(p) && listKnown(cur);
    const noFiber = !!(p.notPrinted?.includes('fiber') || cur.notPrinted?.includes('fiber'));
    const gain = healthPoints(cur, i, both, noFiber) - healthPoints(alignTo(p, cur, i), i, both, noFiber);
    if (gain < 1 - 1e-9) continue;
    const why = whyBetter(p, cur, i);
    if (!why.some(isPro)) continue;
    found.push({ p, gain, buts: why.filter((w) => w.k.startsWith('but')).length });
  }
  if (!found.length) return null;
  const top = Math.max(...found.map((f) => f.gain));
  const near = found.filter((f) => f.gain > top - 0.5 + 1e-9);
  near.sort((a, b) => a.buts - b.buts || a.p.adds.length - b.p.adds.length || b.gain - a.gain);
  return near[0].p;
}

/** Name with the brand: "Tnuva Cottage cheese 5%" / "קוטג׳ 5% תנובה". */
export function productName(p: Pick<Product, 'he' | 'en' | 'brand'>, brands: Readonly<Record<string, { he: string; en: string }>>, he: boolean): string {
  const b = brands[p.brand];
  return he ? `${p.he} ${b?.he ?? ''}`.trim() : `${b?.en ?? ''} ${p.en}`.trim();
}

/** Products of one ingredient (in data order). */
export function productsOf(all: readonly Product[], ingId: string): Product[] {
  return all.filter((p) => p.ing === ingId);
}

/**
 * The product a recipe uses for an ingredient: your pick (Kitchen "Use it"),
 * else the ingredient's default product, else none (no brands).
 */
export function productFor(all: readonly Product[], defaults: Readonly<Record<string, string>>, picks: Readonly<Record<string, string>> | undefined, ingId: string): Product | null {
  const list = productsOf(all, ingId);
  if (!list.length) return null;
  return list.find((p) => p.id === picks?.[ingId]) ?? list.find((p) => p.id === defaults[ingId]) ?? list[0];
}

/**
 * The ingredient list with each branded ingredient's numbers taken from the
 * product the recipe uses (so every dish total, idea card and logged meal
 * uses the real label). Ingredients without products keep their MoH values.
 */
export function withProducts(
  ing: ReadonlyMap<string, Ingredient>,
  all: readonly Product[],
  defaults: Readonly<Record<string, string>>,
  picks?: Readonly<Record<string, string>>,
): Map<string, Ingredient> {
  const out = new Map(ing);
  for (const id of new Set(all.map((p) => p.ing))) {
    const i = ing.get(id);
    const p = productFor(all, defaults, picks, id);
    if (!i || !p) continue;
    const n = per100g(p);
    // The product's own name too ("Cottage cheese 3%" once you use the 3%), so lists and Shopping say what you buy.
    out.set(id, { ...i, he: p.he, en: p.en, per100: { kcal: n.kcal, protein: n.protein, fat: n.fat, carbs: n.carbs, sugars: n.sugars, fiber: n.fiber, satFat: n.satFat, sodium: n.sodium } });
  }
  return out;
}

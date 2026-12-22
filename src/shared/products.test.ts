import { describe, expect, it } from 'vitest';
import { BRANDS, DEFAULT_PRODUCT, PRODUCTS } from '../data/products';
import { INGREDIENT } from '../data/ingredients';
import { RECIPES } from '../data/recipes';
import { addClass, addsOf, factsFor, gradeOf, healthierThan, healthPoints, listKnown, per100g, productFor, productsOf, redOf, whyBetter, withProducts, type Product } from './products';
import { redLabels } from './nutrition';
import { recipeNutrition } from './kitchen';
import { nameKind } from './foodWords';
import type { FoodsIL } from './food';
import foods from '../data/foods-il.json';

const db = foods as unknown as FoodsIL;
const P = (id: string) => PRODUCTS.find((p) => p.id === id)!;

/** EAN-13 / EAN-8 check digit. */
function eanOK(code: string) {
  if (!/^\d{8}$|^\d{13}$/.test(code)) return false;
  const d = code.split('').map(Number);
  const check = d.pop()!;
  const sum = d.reverse().reduce((s, v, i) => s + v * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

describe('product data (labels read from the package photos)', () => {
  it('every product is well-formed and points to a real ingredient and brand', () => {
    const ids = new Set<string>();
    for (const p of PRODUCTS) {
      expect(ids.has(p.id), p.id).toBe(false);
      ids.add(p.id);
      expect(INGREDIENT.has(p.ing), `${p.id}: ingredient ${p.ing}`).toBe(true);
      expect(BRANDS[p.brand], `${p.id}: brand ${p.brand}`).toBeTruthy();
      expect(eanOK(p.code), `${p.id}: barcode ${p.code}`).toBe(true);
      expect(p.checked, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.he.trim() && p.en.trim(), p.id).toBeTruthy();
      // Pack size as printed, or '' when no photo shows it.
      if (p.size) expect(p.size, p.id).toMatch(/^\d+(\.\d+)? (g|kg|ml|L)$/);
      // Ingredients: both languages or neither (no photo).
      expect(!!p.ingHe.trim(), p.id).toBe(!!p.ingEn.trim());
      for (const e of p.adds) expect(e, p.id).toMatch(/^E\d{3,4}[a-z]?$|^flavor$|^sulfite$/);
    }
  });

  it('label numbers add up (sugars <= carbs, saturated <= fat, calories match the macros)', () => {
    for (const p of PRODUCTS) {
      const n = p.n;
      expect(n.sugars, p.id).toBeLessThanOrEqual(n.carbs + 0.05);
      expect(n.satFat, p.id).toBeLessThanOrEqual(n.fat + 0.05);
      for (const v of Object.values(n)) expect(v, p.id).toBeGreaterThanOrEqual(0);
      // Atwater: 4 kcal/g protein and carbohydrate, 9 fat, 2 fiber (EU 1169/2011 Annex XIV). Some
      // Israeli labels count fiber at 0 or 4 kcal/g: each label adds up by its own rule.
      const atwater = (fiberKcal: number) => 4 * n.protein + 4 * n.carbs + 9 * n.fat + fiberKcal * n.fiber;
      const off = Math.min(...[0, 2, 4].map((f) => Math.abs(n.kcal - atwater(f))));
      expect(off, `${p.id}: ${n.kcal} kcal vs ${Math.round(atwater(2))}`).toBeLessThanOrEqual(Math.max(10, n.kcal * 0.1));
    }
  });

  it('every ingredient with products has a default product of that ingredient', () => {
    for (const ing of new Set(PRODUCTS.map((p) => p.ing))) {
      const d = DEFAULT_PRODUCT[ing];
      expect(d, ing).toBeTruthy();
      expect(P(d).ing, ing).toBe(ing);
    }
    for (const [ing, id] of Object.entries(DEFAULT_PRODUCT)) expect(P(id)?.ing, ing).toBe(ing);
  });

  it('products keep the kosher type of their ingredient (dairy stays dairy, parve stays parve)', () => {
    // Today every product is of the same kind as its ingredient; a parve
    // ingredient must never get a product that is dairy by its name.
    for (const p of PRODUCTS) {
      const i = INGREDIENT.get(p.ing)!;
      // Whole words (foodWords): "מתחלב" (emulsifier) and "חלבון" (protein) are not milk.
      if (i.kosher === 'parve') expect(nameKind(p.ingHe), p.id).not.toBe('dairy');
    }
  });
});

describe('healthier brand', () => {
  it('knows what an E-number is for', () => {
    expect(addClass('E102')).toBe('color');
    expect(addClass('E160a')).toBe('color');
    expect(addClass('E202')).toBe('preservative');
    expect(addClass('E250')).toBe('preservative');
    expect(addClass('E955')).toBe('sweetener');
    expect(addClass('E407')).toBe('other');
    expect(addClass('flavor')).toBe('other');
  });

  it('cottage: Tnuva 3% is healthier than Tnuva 5% (fewer kcal, less saturated fat, same protein)', () => {
    const cur = P('tnuva-cottage-5');
    const list = productsOf(PRODUCTS, 'cottage');
    const best = healthierThan(list, cur, INGREDIENT.get('cottage')!);
    expect(best?.id).toBe('tnuva-cottage-3');
    expect(whyBetter(best!, cur)).toEqual([
      { k: 'kcal', n: 18 },
      { k: 'sat', a: 1.8, b: 3.25 },
      { k: 'sameProtein', a: 11 },
    ]);
  });

  it('never claims "no additives" when a label photo of the ingredients is missing', () => {
    expect(listKnown(P('tnuva-cottage-3'))).toBe(false);
    const why = whyBetter(P('tnuva-cottage-3'), P('strauss-cottage-5'));
    expect(why.some((w) => w.k === 'fewerAdds' || w.k === 'noColor' || w.k === 'noPres')).toBe(false);
  });

  it('a pack without a photo of its ingredient list never wins on additives', () => {
    // Same label numbers as Gilboa 5% (annatto + E202), list unknown: not "healthier".
    const gilboa = P('gilboa-yellow-5');
    const twin: Product = { ...gilboa, id: 'twin', ingHe: '', ingEn: '', adds: [] };
    expect(healthierThan([gilboa, twin], gilboa, INGREDIENT.get('yellow-cheese')!)).toBeNull();
    // With both lists known, no colouring or preservative is 2 points better.
    const clean: Product = { ...gilboa, id: 'clean', ingHe: 'חלב בקר, מלח', ingEn: 'Cow milk, salt', adds: [] };
    expect(healthierThan([gilboa, clean], gilboa, INGREDIENT.get('yellow-cheese')!)?.id).toBe('clean');
  });

  it('yellow cheese and mozzarella: label numbers as printed, red labels as on the packs', () => {
    const red = (id: string, ing: string) => {
      const p = P(id);
      return redLabels(per100g(p), factsFor(INGREDIENT.get(ing)!, p));
    };
    expect(red('gilboa-yellow-5', 'yellow-cheese')).toEqual(['sodium']);
    expect(red('emek-yellow-15', 'yellow-cheese').sort()).toEqual(['satFat', 'sodium']);
    expect(red('tnuva-mozzarella-22', 'mozzarella')).toEqual(['satFat']);
    // Atwater check of what was read: kcal = 4 x protein + 4 x carbs + 9 x fat (within 2 kcal).
    for (const id of ['gilboa-yellow-5', 'emek-yellow-9', 'emek-yellow-15', 'tnuva-mozzarella-22', 'piraeus-mozzarella-22', 'gad-mozzarella-18']) {
      const n = P(id).n;
      expect(Math.abs(4 * n.protein + 4 * n.carbs + 9 * n.fat - n.kcal), id).toBeLessThanOrEqual(2);
    }
  });

  it('tahini: label numbers as printed, red labels as on the fronts, the healthier pick and why', () => {
    const tahini = INGREDIENT.get('tahini')!;
    // Atwater with fiber (2 kcal/g): what was read adds up within 2 kcal.
    for (const id of ['alarz-tahini', 'achva-tahini', 'baraka-tahini-whole', 'shufersal-tahini']) {
      const n = P(id).n;
      expect(Math.abs(4 * n.protein + 4 * n.carbs + 9 * n.fat + 2 * n.fiber - n.kcal), id).toBeLessThanOrEqual(2);
    }
    // Har Bracha prints no fiber line: its carbohydrates hold the fiber (4 x protein + 4 x carbs + 9 x fat).
    const hb = P('harbracha-tahini');
    expect(Math.abs(4 * hb.n.protein + 4 * hb.n.carbs + 9 * hb.n.fat - hb.n.kcal)).toBeLessThanOrEqual(2);
    // By the numbers every tahini would get "high saturated fat" (9-11 g), but only Har Bracha's front prints it.
    expect(redLabels(per100g(P('alarz-tahini')), factsFor(tahini, P('alarz-tahini')))).toEqual(['satFat']);
    expect(redOf(P('alarz-tahini'), tahini)).toEqual([]);
    expect(redOf(hb, tahini)).toEqual(['satFat']);
    expect(redOf(P('gilboa-yellow-5'), INGREDIENT.get('yellow-cheese')!)).toEqual(['sodium']); // no `red` = by the rules
    // Al Arz (the default) -> Baraka whole-sesame: less saturated fat and salt, more fiber.
    const best = healthierThan(productsOf(PRODUCTS, 'tahini'), P('alarz-tahini'), tahini);
    expect(best?.id).toBe('baraka-tahini-whole');
    expect(whyBetter(best!, P('alarz-tahini'), tahini)).toEqual([{ k: 'sat', a: 9.1, b: 10.5 }, { k: 'salt', a: 20, b: 180 }, { k: 'fiber', a: 11, b: 8 }]);
    expect(healthierThan(productsOf(PRODUCTS, 'tahini'), best!, tahini)).toBeNull();
  });

  it('silan: label numbers as printed, no red label on 100% dates, no healthier pick', () => {
    const silan = INGREDIENT.get('silan')!;
    expect(productsOf(PRODUCTS, 'silan').map((p) => p.id).sort()).toEqual(['kaliatgat-silan', 'yadmordechai-silan']);
    for (const id of ['yadmordechai-silan', 'kaliatgat-silan']) {
      const p = P(id);
      expect(Math.abs(4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat + 2 * p.n.fiber - p.n.kcal), id).toBeLessThanOrEqual(2);
      // A single-ingredient food (only dates): neither front has a red label.
      expect(redOf(p, silan), id).toEqual([]);
    }
    expect(P('yadmordechai-silan').notPrinted).toEqual(['fiber']);
    // Both are almost all sugar (64 / 73 g): the same Nutri-Score, so neither is offered as healthier.
    expect(gradeOf(P('yadmordechai-silan'), silan)!.score).toBe(gradeOf(P('kaliatgat-silan'), silan)!.score);
    for (const p of productsOf(PRODUCTS, 'silan')) expect(healthierThan(productsOf(PRODUCTS, 'silan'), p, silan)).toBeNull();
  });

  it('hummus: label numbers as printed; fiber only counts when both labels print it', () => {
    const hummus = INGREDIENT.get('hummus')!;
    const tz = P('tzabar-hummus');
    const sh = P('shamir-hummus');
    // Shamir prints fiber (4.7 g) and its energy adds up with it; Tzabar prints none (4 x protein + 4 x carbs + 9 x fat).
    expect(Math.abs(4 * sh.n.protein + 4 * sh.n.carbs + 9 * sh.n.fat + 2 * sh.n.fiber - sh.n.kcal)).toBeLessThanOrEqual(2);
    expect(Math.abs(4 * tz.n.protein + 4 * tz.n.carbs + 9 * tz.n.fat - tz.n.kcal)).toBeLessThanOrEqual(2);
    expect(tz.notPrinted).toEqual(['fiber']);
    for (const p of [tz, sh]) expect(redOf(p, hummus), p.id).toEqual([]); // sodium < 400 mg, sat fat < 4 g
    // By the official rule Shamir's printed fiber would tie the two (both B);
    // compared fairly (no fiber for either) Tzabar is lighter with more protein.
    expect(gradeOf(sh, hummus)!.score).toBe(gradeOf(tz, hummus)!.score);
    expect(healthierThan(productsOf(PRODUCTS, 'hummus'), tz, hummus)).toBeNull();
    expect(healthierThan(productsOf(PRODUCTS, 'hummus'), sh, hummus)?.id).toBe('tzabar-hummus');
    const why = whyBetter(tz, sh, hummus);
    expect(why.some((w) => w.k === 'fiber')).toBe(false);
    expect(why).toContainEqual({ k: 'kcal', n: 87 });
    expect(why).toContainEqual({ k: 'butSalt', a: 395, b: 219 });
  });

  it('peanut butter: each label adds up by its own rule; peanuts-only jars carry no red label', () => {
    const pb = INGREDIENT.get('peanut-butter')!;
    const sk = P('skippy-pb');
    const bd = P('bd-pb');
    const tv = P('tavor-pb');
    const sf = P('shufersal-pb');
    const atwater = (p: Product, fiberKcal: number) => 4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat + fiberKcal * p.n.fiber;
    expect(Math.abs(atwater(sk, 4) - sk.n.kcal)).toBeLessThanOrEqual(2); // US style: fiber counted as carbs
    expect(Math.abs(atwater(bd, 2) - bd.n.kcal)).toBeLessThanOrEqual(2);
    expect(Math.abs(atwater(tv, 0) - tv.n.kcal)).toBeLessThanOrEqual(2);
    expect(Math.abs(atwater(sf, 2) - sf.n.kcal)).toBeLessThanOrEqual(2);
    expect(DEFAULT_PRODUCT['peanut-butter']).toBe('skippy-pb');
    // Skippy by the rules: saturated fat 9.4 > 4; sodium 400 is not above 400.
    expect(redOf(sk, pb)).toEqual(['satFat']);
    expect(redOf(sf, pb)).toEqual(['satFat']);
    for (const p of [bd, tv]) expect(redOf(p, pb), p.id).toEqual([]);
    expect(listKnown(sf)).toBe(false); // no photo of its ingredient list
    const list = productsOf(PRODUCTS, 'peanut-butter');
    for (const p of [sk, bd, sf]) expect(healthierThan(list, p, pb)?.id, p.id).toBe('tavor-pb');
    expect(healthierThan(list, tv, pb)).toBeNull();
    expect(whyBetter(tv, sk, pb)).toEqual([
      { k: 'sat', a: 5.3, b: 9.4 },
      { k: 'salt', a: 32, b: 400 },
      { k: 'sugar', a: 6.4, b: 9.4 },
    ]);
    // 32 vs 6 mg sodium: both "very low salt", not a reason either way.
    expect(whyBetter(tv, bd, pb)).toEqual([
      { k: 'sat', a: 5.3, b: 7.1 },
      { k: 'butSugar', a: 6.4, b: 5.1 },
    ]);
  });

  it('cornflakes: labels add up; only Kellogg’s carries the red sodium label; Telma is the pick for Kellogg’s', () => {
    const cf = INGREDIENT.get('cornflakes')!;
    const te = P('telma-cornflakes');
    const ke = P('kelloggs-cornflakes');
    const rl = P('ramilevy-cornflakes');
    // Each label adds up with fiber at 2 kcal.
    for (const p of [te, ke, rl]) expect(Math.abs(4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat + 2 * p.n.fiber - p.n.kcal), p.id).toBeLessThanOrEqual(1);
    expect(DEFAULT_PRODUCT.cornflakes).toBe('telma-cornflakes');
    expect(redOf(ke, cf)).toEqual(['sodium']); // 452 mg, printed on its front
    for (const p of [te, rl]) expect(redOf(p, cf), p.id).toEqual([]);
    expect(redLabels(per100g(rl), factsFor(cf, rl))).toEqual([]); // 400 mg is not above 400
    const list = productsOf(PRODUCTS, 'cornflakes');
    expect(healthierThan(list, ke, cf)?.id).toBe('telma-cornflakes');
    expect(whyBetter(te, ke, cf)).toEqual([
      { k: 'salt', a: 375, b: 452 },
      { k: 'sugar', a: 7, b: 8 },
      { k: 'sameProtein', a: 7 },
    ]);
    expect(healthierThan(list, te, cf)).toBeNull();
    expect(healthierThan(list, rl, cf)).toBeNull();
  });

  it('tuna: labels per 100 g drained add up; StarKist is the pick for Viliger and Filtuna (less salt, more protein, but more kcal)', () => {
    const tu = INGREDIENT.get('tuna-can')!;
    const sk = P('starkist-tuna');
    const vi = P('viliger-tuna');
    const fi = P('filtuna-tuna');
    const rl = P('ramilevy-tuna');
    for (const p of [sk, vi, fi, rl]) {
      expect(p.drained, p.id).toBe(true); // the recipes weigh drained tuna too
      expect(Math.abs(4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat - p.n.kcal), p.id).toBeLessThanOrEqual(1);
      expect(redOf(p, tu), p.id).toEqual([]);
      expect(gradeOf(p, tu)?.grade, p.id).toBe('a');
    }
    expect(vi.n.sodium).toBe(280); // the label photo (OFF has 180)
    expect(rl.n.sodium).toBe(197.72); // printed with two decimals
    expect(DEFAULT_PRODUCT['tuna-can']).toBe('viliger-tuna');
    const list = productsOf(PRODUCTS, 'tuna-can');
    expect(healthierThan(list, vi, tu)?.id).toBe('starkist-tuna');
    expect(whyBetter(sk, vi, tu)).toEqual([
      { k: 'salt', a: 170, b: 280 },
      { k: 'protein', a: 24.8, b: 22 },
      { k: 'butKcal', a: 104, b: 94 },
    ]);
    expect(healthierThan(list, fi, tu)?.id).toBe('starkist-tuna');
    expect(healthierThan(list, sk, tu)).toBeNull();
    expect(healthierThan(list, rl, tu)).toBeNull();
  });

  it('whole wheat bread: each label adds up by its own rule; Lachmenu is the pick for Duet (fewer kcal, more fiber + protein, but more salt)', () => {
    const br = INGREDIENT.get('bread-ww')!;
    const du = P('duet-bread-ww');
    const lm = P('lachmenu-bread-ww');
    const four = (p: Product) => 4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat;
    expect(Math.abs(four(du) + 2 * du.n.fiber - du.n.kcal)).toBeLessThanOrEqual(1); // fiber at 2 kcal
    expect(Math.abs(four(lm) - lm.n.kcal)).toBeLessThanOrEqual(3); // fiber at 0 kcal
    expect(lm.notPrinted).toEqual(['sugars']); // no sugars line on its label
    // As printed: Duet's 399 mg sodium is not above 400; Lachmenu's panel shows none.
    expect(redOf(du, br)).toEqual([]);
    expect(redOf(lm, br)).toEqual([]);
    expect(DEFAULT_PRODUCT['bread-ww']).toBe('duet-bread-ww');
    const list = productsOf(PRODUCTS, 'bread-ww');
    expect(healthierThan(list, du, br)?.id).toBe('lachmenu-bread-ww');
    expect(whyBetter(lm, du, br)).toEqual([
      { k: 'kcal', n: 72 },
      { k: 'fiber', a: 13.1, b: 2.4 },
      { k: 'protein', a: 14.1, b: 8.3 },
      { k: 'butSalt', a: 495, b: 399 },
      { k: 'butAdds', a: 6, b: 1 },
    ]);
    expect(healthierThan(list, lm, br)).toBeNull();
  });

  it('olive oil: per 100 ml labels, fat x 9 = the energy, Nutri-Score B like the MoH olive oil; no pick (all but the same)', () => {
    const oil = INGREDIENT.get('olive-oil')!;
    const list = productsOf(PRODUCTS, 'olive-oil');
    expect(list.map((p) => p.brand).sort()).toEqual(['jahshan', 'neria', 'shufersal', 'taaman', 'ybarra']);
    for (const p of list) {
      expect(p.perMl, p.id).toBe(0.915);
      expect(Math.abs(9 * p.n.fat - p.n.kcal), p.id).toBeLessThanOrEqual(3.5);
      expect([p.n.protein, p.n.carbs, p.n.sugars, p.n.sodium], p.id).toEqual([0, 0, 0, 0]);
      // Per 100 g it stays at (about) 100 g of fat.
      expect(per100g(p).fat, p.id).toBeGreaterThan(99);
      expect(per100g(p).fat, p.id).toBeLessThan(100.6);
      expect(redOf(p, oil), p.id).toEqual([]);
      expect(gradeOf(p, oil)!.grade, p.id).toBe('b');
      expect(healthierThan(list, p, oil), p.id).toBeNull();
    }
    expect(DEFAULT_PRODUCT['olive-oil']).toBe('jahshan-olive-oil');
  });


  it('rice: dry labels as printed, no red label; Daawat is the pick only for its protein (fiber is left out: two labels do not print it)', () => {
    const ri = INGREDIENT.get('rice')!;
    const list = productsOf(PRODUCTS, 'rice');
    expect(list.map((p) => p.brand).sort()).toEqual(['daawat', 'shkedia', 'sugat', 'sunwhite']);
    for (const p of list) {
      expect(p.size, p.id).toBe('1 kg');
      expect(p.notPrinted, p.id).toContain('satFat'); // none of the four prints it
      expect(redOf(p, ri), p.id).toEqual([]);
      expect(gradeOf(p, ri)?.grade, p.id).toBe('b');
      expect(p.n.kcal, p.id).toBeGreaterThan(330); // per 100 g DRY (a cooked label is ~130)
    }
    const sg = P('sugat-rice');
    // Sugat: carbs 78.6 "of which fiber 3.0", adds up with fiber at 0 kcal (the site's typed 347 is old).
    expect(Math.abs(4 * sg.n.protein + 4 * (sg.n.carbs - sg.n.fiber) + 9 * sg.n.fat - sg.n.kcal)).toBeLessThanOrEqual(1);
    expect(sg.n.kcal).toBe(336);
    expect(DEFAULT_PRODUCT.rice).toBe('sugat-rice');
    expect(healthierThan(list, sg, ri)?.id).toBe('daawat-rice');
    expect(whyBetter(P('daawat-rice'), sg, ri)).toEqual([{ k: 'protein', a: 8.7, b: 6.9 }]);
    expect(healthierThan(list, P('daawat-rice'), ri)).toBeNull();
    expect(healthierThan(list, P('shkedia-rice'), ri)).toBeNull();
  });

  it('pasta: dry labels as printed (fiber at 2 kcal), named by the brand line, not the shape; Barilla = the default (closest to the MoH pasta)', () => {
    const pa = INGREDIENT.get('pasta')!;
    const list = productsOf(PRODUCTS, 'pasta');
    expect(list.map((p) => p.brand).sort()).toEqual(['barilla', 'molisana', 'osem']);
    for (const p of list) {
      expect(p.en, p.id).toBe('Durum wheat pasta'); // a penne dish must not say "spaghetti"
      expect(Math.abs(4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat + 2 * p.n.fiber - p.n.kcal), p.id).toBeLessThanOrEqual(2);
      expect(redOf(p, pa), p.id).toEqual([]);
      expect(gradeOf(p, pa)?.grade, p.id).toBe('a');
      expect(p.n.kcal, p.id).toBeGreaterThan(340); // per 100 g DRY
    }
    expect(DEFAULT_PRODUCT.pasta).toBe('barilla-pasta');
    expect(healthierThan(list, P('osem-pasta'), pa)?.id).toBe('barilla-pasta');
    expect(whyBetter(P('barilla-pasta'), P('osem-pasta'), pa)).toEqual([{ k: 'protein', a: 13, b: 11 }]);
    expect(healthierThan(list, P('barilla-pasta'), pa)).toBeNull();
  });

  it('crushed tomatoes: labels as printed; Mutti (tomatoes + salt) is the pick for Pri-Nir (less salt)', () => {
    const ct = INGREDIENT.get('crushed-tomatoes')!;
    const pn = P('prinir-crushed');
    const mu = P('mutti-crushed');
    for (const p of [pn, mu]) {
      expect(redOf(p, ct), p.id).toEqual([]);
      expect(p.notPrinted, p.id).toEqual(['satFat', 'fiber']);
      // Small numbers, whole grams on the label: within 4 kcal of 4 x protein + 4 x carbs + 9 x fat.
      expect(Math.abs(4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat - p.n.kcal), p.id).toBeLessThanOrEqual(4);
    }
    expect(pn.adds).toEqual(['E330']); // citric acid; sugar is on its list too
    expect(mu.adds).toEqual([]);
    expect(DEFAULT_PRODUCT['crushed-tomatoes']).toBe('prinir-crushed');
    const list = productsOf(PRODUCTS, 'crushed-tomatoes');
    expect(healthierThan(list, pn, ct)?.id).toBe('mutti-crushed');
    expect(whyBetter(mu, pn, ct)).toEqual([{ k: 'salt', a: 120, b: 349 }]);
    expect(healthierThan(list, mu, ct)).toBeNull();
  });
  it('whole wheat couscous: labels as printed; Mazon is the pick for Sugat (more fiber + protein, but more kcal)', () => {
    const cc = INGREDIENT.get('couscous-ww')!;
    const mz = P('mazon-couscous-ww');
    const sg = P('sugat-couscous-ww');
    for (const p of [mz, sg]) {
      expect(redOf(p, cc), p.id).toEqual([]);
      expect(p.notPrinted, p.id).toEqual(['satFat']);
    }
    // Mazon: carbs without fiber, fiber at 0 kcal (356); Sugat: fiber inside the carbs, also 0 kcal (338.1).
    expect(Math.abs(4 * mz.n.protein + 4 * mz.n.carbs + 9 * mz.n.fat - mz.n.kcal)).toBeLessThanOrEqual(2);
    expect(Math.abs(4 * sg.n.protein + 4 * (sg.n.carbs - sg.n.fiber) + 9 * sg.n.fat - sg.n.kcal)).toBeLessThanOrEqual(2);
    expect(DEFAULT_PRODUCT['couscous-ww']).toBe('mazon-couscous-ww');
    const list = productsOf(PRODUCTS, 'couscous-ww');
    expect(healthierThan(list, sg, cc)?.id).toBe('mazon-couscous-ww');
    expect(whyBetter(mz, sg, cc)).toEqual([{ k: 'fiber', a: 8.2, b: 6.7 }, { k: 'protein', a: 11.6, b: 10.1 }, { k: 'butKcal', a: 357, b: 338 }]);
    expect(healthierThan(list, mz, cc)).toBeNull();
  });
  it('green olives: labels per 100 g drained as printed; red sodium on every front; Motola is the pick (less kcal + sat fat)', () => {
    const ol = INGREDIENT.get('olives')!;
    const list = productsOf(PRODUCTS, 'olives');
    expect(list.map((p) => p.id).sort()).toEqual(['beithashita-olives', 'motola-olives', 'prinir-olives']);
    for (const p of list) {
      expect(p.drained, p.id).toBe(true);
      expect(redOf(p, ol), p.id).toEqual(['sodium']);
      expect(p.notPrinted, p.id).toEqual(['fiber']);
      expect(gradeOf(p, ol)?.grade, p.id).toBe('d');
      // Each label adds up (no fiber line): 4 x protein + 4 x carbs + 9 x fat, within 2 kcal.
      expect(Math.abs(4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat - p.n.kcal), p.id).toBeLessThanOrEqual(2);
    }
    // Acetic acid (vinegar) is a food acid, not a preservative: the cans say "no preservatives".
    expect(addClass('E260')).toBe('other');
    expect(DEFAULT_PRODUCT.olives).toBe('motola-olives');
    const mo = P('motola-olives');
    expect(healthierThan(list, mo, ol)).toBeNull();
    expect(healthierThan(list, P('prinir-olives'), ol)?.id).toBe('motola-olives');
    expect(whyBetter(mo, P('beithashita-olives'), ol)).toEqual([{ k: 'kcal', n: 57 }, { k: 'sat', a: 2.3, b: 4 }]);
  });
  it('canola oil: labels per 100 ml as printed; all Nutri-Score B, no red label, no pick (within 1 g sat fat)', () => {
    const co = INGREDIENT.get('canola-oil')!;
    const list = productsOf(PRODUCTS, 'canola-oil');
    expect(list.map((p) => p.id).sort()).toEqual(['etzhazait-canola', 'milomor-canola', 'willifood-canola']);
    for (const p of list) {
      expect(p.perMl, p.id).toBe(0.915);
      expect(redOf(p, co), p.id).toEqual([]);
      expect(gradeOf(p, co)?.grade, p.id).toBe('b');
      expect(Math.abs(9 * p.n.fat - p.n.kcal), p.id).toBeLessThanOrEqual(1);
      expect(healthierThan(list, p, co), p.id).toBeNull();
    }
    expect(P('milomor-canola').notPrinted).toEqual(['sugars', 'fiber']);
    expect(DEFAULT_PRODUCT['canola-oil']).toBe('milomor-canola');
  });
  it('Dijon mustard: 3 French jars, red sodium label on each, Nutri-Score E, no pick; labels add up', () => {
    const mu = INGREDIENT.get('mustard')!;
    const list = productsOf(PRODUCTS, 'mustard');
    expect(list.map((p) => p.id).sort()).toEqual(['hellmanns-mustard', 'maille-mustard', 'reine-mustard']);
    for (const p of list) {
      expect(redOf(p, mu), p.id).toEqual(['sodium']);
      expect(p.red, p.id).toEqual(['sodium']);
      expect(gradeOf(p, mu)?.grade, p.id).toBe('e');
      expect(healthierThan(list, p, mu), p.id).toBeNull();
      expect(p.n.sugars, p.id).toBeLessThanOrEqual(p.n.carbs);
      // Fiber at 0 / 2 / 4 kcal a gram: the closest one is within 3 kcal (labels round each line).
      const f = p.notPrinted?.includes('fiber') ? 0 : p.n.fiber;
      const base = 4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat;
      expect(Math.min(...[0, 2, 4].map((k) => Math.abs(base + k * f - p.n.kcal))), p.id).toBeLessThanOrEqual(3);
      // Sulfites (E220-E228) are preservatives, whatever the list calls them.
      expect(addsOf(p).preservatives.length, p.id).toBe(1);
    }
    expect(P('hellmanns-mustard').notPrinted).toEqual(['fiber']);
    expect(whyBetter(P('maille-mustard'), P('reine-mustard'), mu).map((w) => w.k)).toContain('salt');
    expect(DEFAULT_PRODUCT.mustard).toBe('reine-mustard');
  });
  it('light mayonnaise: Hellmann\'s = the default (the MoH entry); Master Chef is the pick, with its trade-offs', () => {
    const ml = INGREDIENT.get('mayo-light')!;
    const list = productsOf(PRODUCTS, 'mayo-light');
    expect(list.map((p) => p.id).sort()).toEqual(['hellmanns-mayo-light', 'masterchef-mayo-light']);
    const hm = P('hellmanns-mayo-light');
    const mc = P('masterchef-mayo-light');
    for (const p of list) {
      expect(Math.abs(4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat - p.n.kcal), p.id).toBeLessThanOrEqual(3);
      expect(p.notPrinted, p.id).toEqual(['fiber']);
    }
    expect(redOf(hm, ml)).toEqual(['sodium']);
    expect(redOf(mc, ml)).toEqual([]); // sugars 9.5 is not above 10
    expect(gradeOf(hm, ml)?.grade).toBe('d');
    expect(gradeOf(mc, ml)?.grade).toBe('c');
    expect(healthierThan(list, hm, ml)?.id).toBe('masterchef-mayo-light');
    expect(healthierThan(list, mc, ml)).toBeNull();
    const why = whyBetter(mc, hm, ml).map((w) => w.k);
    expect(why).toEqual(expect.arrayContaining(['sat', 'salt', 'butSugar', 'butKcal']));
    expect(DEFAULT_PRODUCT['mayo-light']).toBe('hellmanns-mayo-light');
  });
  it('breadcrumbs: Osem = the default (the MoH entry) and the pick for the two golden ones', () => {
    const bc = INGREDIENT.get('breadcrumbs')!;
    const list = productsOf(PRODUCTS, 'breadcrumbs');
    expect(list.map((p) => p.id).sort()).toEqual(['masterchef-breadcrumbs', 'osem-breadcrumbs', 'sugat-breadcrumbs']);
    for (const p of list) {
      expect(redOf(p, bc), p.id).toEqual([]);
      // Energy adds up with fiber counted at 0 kcal (or not printed): within 2 kcal.
      expect(Math.abs(4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat - p.n.kcal), p.id).toBeLessThanOrEqual(2);
    }
    expect(P('osem-breadcrumbs').adds).toEqual([]);
    // Paprika extract is a colour (E160c), not a Southampton one.
    expect(addsOf(P('sugat-breadcrumbs')).colors).toEqual(['E160c']);
    expect(healthierThan(list, P('osem-breadcrumbs'), bc)).toBeNull();
    expect(healthierThan(list, P('sugat-breadcrumbs'), bc)?.id).toBe('osem-breadcrumbs');
    expect(healthierThan(list, P('masterchef-breadcrumbs'), bc)?.id).toBe('osem-breadcrumbs');
    expect(DEFAULT_PRODUCT.breadcrumbs).toBe('osem-breadcrumbs');
  });
  it('butter: Tnuva = the default (closest to the MoH butter), Valio = the pick (less saturated fat)', () => {
    const bu = INGREDIENT.get('butter')!;
    const list = productsOf(PRODUCTS, 'butter');
    expect(list.map((p) => p.id).sort()).toEqual(['euro-butter', 'tnuva-butter', 'valio-butter']);
    for (const p of list) {
      // Energy within 2% of the sum (Valio prints 731 for 743.6: rounded fat).
      const sum = 4 * p.n.protein + 4 * p.n.carbs + 9 * p.n.fat;
      expect(Math.abs(sum - p.n.kcal) / p.n.kcal, p.id).toBeLessThanOrEqual(0.02);
      expect(p.adds, p.id).toEqual([]);
    }
    // Red labels as printed: Tnuva + Euro carry the sat-fat one, Valio's pack has none.
    expect(P('tnuva-butter').red).toEqual(['satFat']);
    expect(P('euro-butter').red).toEqual(['satFat']);
    expect(P('valio-butter').red).toEqual([]);
    expect(healthierThan(list, P('valio-butter'), bu)).toBeNull();
    for (const id of ['tnuva-butter', 'euro-butter']) {
      expect(healthierThan(list, P(id), bu)?.id, id).toBe('valio-butter');
      expect(whyBetter(P('valio-butter'), P(id), bu).map((w) => w.k), id).toEqual(['sat']);
    }
    expect(DEFAULT_PRODUCT.butter).toBe('tnuva-butter');
  });
  it('quinoa: HaNamal = the default (closest to the MoH quinoa), no pick (less kcal vs more protein)', () => {
    const qu = INGREDIENT.get('quinoa')!;
    const list = productsOf(PRODUCTS, 'quinoa');
    expect(list.map((p) => p.id).sort()).toEqual(['hanamal-quinoa', 'sugat-quinoa']);
    const hn = P('hanamal-quinoa');
    const sg = P('sugat-quinoa');
    // HaNamal: fiber outside the carbs at 2 kcal; Sugat: fiber inside the carbs at 0 kcal.
    expect(Math.abs(4 * hn.n.protein + 4 * hn.n.carbs + 9 * hn.n.fat + 2 * hn.n.fiber - hn.n.kcal)).toBeLessThanOrEqual(1);
    expect(Math.abs(4 * sg.n.protein + 4 * (sg.n.carbs - sg.n.fiber) + 9 * sg.n.fat - sg.n.kcal)).toBeLessThanOrEqual(1);
    for (const p of list) {
      expect(redOf(p, qu), p.id).toEqual([]);
      expect(p.adds, p.id).toEqual([]);
      expect(p.notPrinted, p.id).toEqual(['sugars']);
    }
    expect(healthierThan(list, hn, qu)).toBeNull();
    expect(healthierThan(list, sg, qu)).toBeNull();
    expect(DEFAULT_PRODUCT.quinoa).toBe('hanamal-quinoa');
  });
  it('coconut cream: Master Chef carton = the default, the light can = the pick with its trade-offs said', () => {
    const cc = INGREDIENT.get('coconut-milk')!;
    const list = productsOf(PRODUCTS, 'coconut-milk');
    expect(list.map((p) => p.id).sort()).toEqual(['masterchef-coconut', 'masterchef-coconut-light', 'tasteofasia-coconut']);
    for (const p of list) {
      // Fat 9 + carbs 4 + protein 4 kcal per g (no fiber line), within 2%.
      expect(Math.abs(9 * p.n.fat + 4 * p.n.carbs + 4 * p.n.protein - p.n.kcal) / p.n.kcal, p.id).toBeLessThanOrEqual(0.02);
      expect(redOf(p, cc), p.id).toEqual(['satFat']);
      expect(p.notPrinted, p.id).toEqual(['fiber']);
      expect(p.perMl, p.id).toBe(1);
    }
    const mc = P('masterchef-coconut');
    const ta = P('tasteofasia-coconut');
    const li = P('masterchef-coconut-light');
    expect(mc.adds).toEqual([]);
    expect(healthierThan(list, mc, cc)?.id).toBe('masterchef-coconut-light');
    expect(whyBetter(li, mc, cc).map((w) => w.k)).toEqual(['kcal', 'sat', 'butPres', 'butAdds']);
    expect(healthierThan(list, ta, cc)?.id).toBe('masterchef-coconut-light');
    // Taste of Asia has a preservative too (E223): only "more additives" is said.
    expect(whyBetter(li, ta, cc).map((w) => w.k)).toEqual(['kcal', 'sat', 'butAdds']);
    expect(healthierThan(list, li, cc)).toBeNull();
    expect(DEFAULT_PRODUCT['coconut-milk']).toBe('masterchef-coconut');
  });
  it('margarine: Blue Band "מחמאה" = the default, Mazola = the pick (less saturated fat), red labels as printed', () => {
    const mg = INGREDIENT.get('margarine')!;
    const list = productsOf(PRODUCTS, 'margarine');
    expect(list.map((p) => p.id).sort()).toEqual(['blueband-mahmaa', 'mazola-margarine', 'shimrit-margarine']);
    for (const p of list) {
      expect(Math.abs(9 * p.n.fat - p.n.kcal), p.id).toBeLessThanOrEqual(1);
      expect(p.n.carbs + p.n.protein, p.id).toBe(0);
    }
    // Shimrit prints no red label anywhere on its pack (36 g sat fat): shown as printed.
    expect(redOf(P('shimrit-margarine'), mg)).toEqual([]);
    expect(redOf(P('blueband-mahmaa'), mg)).toEqual(['satFat']);
    expect(healthierThan(list, P('blueband-mahmaa'), mg)?.id).toBe('mazola-margarine');
    expect(whyBetter(P('mazola-margarine'), P('blueband-mahmaa'), mg).map((w) => w.k)).toEqual(['sat']);
    expect(healthierThan(list, P('shimrit-margarine'), mg)?.id).toBe('mazola-margarine');
    expect(healthierThan(list, P('mazola-margarine'), mg)).toBeNull();
    expect(DEFAULT_PRODUCT.margarine).toBe('blueband-mahmaa');
  });
  it('soy drink: Alternative Simple (no sugars, no additives) = the default and the pick for both others', () => {
    const sd = INGREDIENT.get('soy-drink')!;
    const list = productsOf(PRODUCTS, 'soy-drink');
    expect(list.map((p) => p.id).sort()).toEqual(['alpro-barista-soy', 'alternative-simple-soy', 'alternative-soy']);
    for (const p of list) expect(p.perMl, p.id).toBe(1.03);
    expect(P('alternative-simple-soy').adds).toEqual([]);
    expect(healthierThan(list, P('alternative-soy'), sd)?.id).toBe('alternative-simple-soy');
    expect(healthierThan(list, P('alpro-barista-soy'), sd)?.id).toBe('alternative-simple-soy');
    expect(healthierThan(list, P('alternative-simple-soy'), sd)).toBeNull();
    expect(whyBetter(P('alternative-simple-soy'), P('alternative-soy'), sd).map((w) => w.k)).toEqual(['kcal', 'sugar', 'fewerAdds']);
    expect(DEFAULT_PRODUCT['soy-drink']).toBe('alternative-simple-soy');
  });

  it('parmesan: Euro (real Parmigiano Reggiano) = the default; Zanelli = milk + vegetable fat, named so; all carry two red labels', () => {
    const pm = INGREDIENT.get('parmesan')!;
    const list = productsOf(PRODUCTS, 'parmesan');
    expect(list.map((p) => p.id).sort()).toEqual(['euro-parmigiano', 'tnuva-geva-parmesan', 'zanelli-parmesano']);
    for (const p of list) {
      expect(redOf(p, pm), p.id).toEqual(['satFat', 'sodium']);
      expect(p.n.protein, p.id).toBe(32);
    }
    // The pack prints "רכיבי חלב ושומן צמחי" (8% olive oil): the name says it.
    expect(P('zanelli-parmesano').he).toContain('שומן צמחי');
    expect(P('zanelli-parmesano').ingHe).toContain('שמן זית');
    // Tnuva's flakes: 1020 mg sodium + three preservatives (incl. E252 nitrate).
    expect(addsOf(P('tnuva-geva-parmesan')).preservatives).toEqual(['E202', 'E235', 'E252']);
    expect(healthierThan(list, P('tnuva-geva-parmesan'), pm)?.id).toBe('zanelli-parmesano');
    expect(healthierThan(list, P('euro-parmigiano'), pm)).toBeNull();
    expect(DEFAULT_PRODUCT.parmesan).toBe('euro-parmigiano');
  });

  it('puff pastry: Yinon = the default (closest to MoH), Maadanot = the pick (less kcal + sat fat, fewer additives)', () => {
    const pp = INGREDIENT.get('puff-pastry')!;
    const list = productsOf(PRODUCTS, 'puff-pastry');
    expect(list.map((p) => p.id).sort()).toEqual(['maadanot-puff', 'yinon-puff']);
    for (const p of list) expect(redOf(p, pp), p.id).toEqual(['satFat']);
    // E170 calcium carbonate in Yinon's dough is not a colour.
    expect(addsOf(P('yinon-puff')).colors).toEqual([]);
    expect(healthierThan(list, P('yinon-puff'), pp)?.id).toBe('maadanot-puff');
    expect(whyBetter(P('maadanot-puff'), P('yinon-puff'), pp).map((w) => w.k)).toEqual(['kcal', 'sat', 'fewerAdds']);
    expect(healthierThan(list, P('maadanot-puff'), pp)).toBeNull();
    expect(DEFAULT_PRODUCT['puff-pastry']).toBe('yinon-puff');
  });

  it('a pick needs a real label difference, not a number that crosses a Nutri-Score step', () => {
    const cf = INGREDIENT.get('cornflakes')!;
    const te = P('telma-cornflakes');
    const rl = P('ramilevy-cornflakes');
    // Rami Levy scores 1.25 points better (protein 7.9 vs 7.0 crosses the 7.2 g
    // step; Telma's emulsifier), yet its label shows no real advantage: more
    // sugar, less fiber. So it is not offered as healthier.
    expect(healthPoints(te, cf) - healthPoints(rl, cf)).toBeCloseTo(1.25);
    expect(whyBetter(rl, te, cf).filter((w) => !w.k.startsWith('but') && w.k !== 'sameProtein')).toEqual([]);
    expect(healthierThan([te, rl], te, cf)).toBeNull();
  });

  it('differences inside the "low salt" / "low sugar" range are no reason (EU claims rules)', () => {
    const base = P('tnuva-cottage-5');
    const mk = (id: string, sodium: number, sugars: number): Product => ({ ...base, id, n: { ...base.n, sodium, sugars, carbs: Math.max(base.n.carbs, sugars) } });
    const why = (a: Product, b: Product) => whyBetter(a, b).map((w) => w.k);
    expect(why(mk('a', 40, 1), mk('b', 110, 4.8))).not.toContain('salt'); // both <= 120 mg, both <= 5 g
    expect(why(mk('a', 40, 1), mk('b', 110, 4.8))).not.toContain('sugar');
    expect(why(mk('a', 40, 1), mk('b', 140, 6.2))).toEqual(expect.arrayContaining(['salt', 'sugar']));
    expect(why(mk('a', 140, 6.2), mk('b', 40, 1))).toEqual(expect.arrayContaining(['butSalt', 'butSugar']));
  });

  it('a label without a fiber line gets no fiber points and no fiber reason (Har Bracha)', () => {
    const tahini = INGREDIENT.get('tahini')!;
    const hb = P('harbracha-tahini');
    const withFiber: Product = { ...hb, notPrinted: [] };
    expect(gradeOf(hb, tahini)!.score).toBeGreaterThan(gradeOf(withFiber, tahini)!.score);
    const why = whyBetter(P('baraka-tahini-whole'), hb, tahini);
    expect(why.some((w) => w.k === 'fiber')).toBe(false);
    expect(why).toContainEqual({ k: 'salt', a: 20, b: 220 });
  });

  it("plain dairy's lactose is not a sugar reason (mozzarella flakes 1.3 g = the milk's own)", () => {
    const mozz = INGREDIENT.get('mozzarella')!;
    const flakes = P('tnuva-mozzarella-22');
    const best = healthierThan(productsOf(PRODUCTS, 'mozzarella'), flakes, mozz);
    expect(best?.id).toBe('piraeus-mozzarella-22');
    const why = whyBetter(best!, flakes, mozz);
    expect(why.some((w) => w.k === 'sugar' || w.k === 'butSugar')).toBe(false);
    expect(why).toContainEqual({ k: 'salt', a: 200, b: 370 });
    // A sweetened dairy product still counts.
    const sweet: Product = { ...P('tnuva-yogurt-3'), id: 'sweet', n: { ...P('tnuva-yogurt-3').n, carbs: 13, sugars: 12 } };
    expect(whyBetter(P('tnuva-yogurt-3'), sweet, INGREDIENT.get('yogurt')!)).toContainEqual({ k: 'sugar', a: 4, b: 12 });
  });

  it('never gives a number that one of the packs does not print as a reason', () => {
    const old: Product = { ...P('tnuva-cottage-5'), notPrinted: ['satFat'] };
    const why = whyBetter(P('tnuva-cottage-3'), old);
    expect(why.some((w) => w.k === 'sat' || w.k === 'butSat')).toBe(false);
    expect(why).toContainEqual({ k: 'kcal', n: 18 });
  });

  it('says the trade-off too (Tara: no stabilizers, but more salt than Strauss)', () => {
    const why = whyBetter(P('tara-cottage-5'), P('strauss-cottage-5'));
    expect(why).toContainEqual({ k: 'fewerAdds', a: 0, b: 3 });
    expect(why).toContainEqual({ k: 'butSalt', a: 380, b: 320 });
  });

  it('plain milk has no red "high sugar" label (lactose; none of the packs has one), feta has "high sodium"', () => {
    for (const id of ['tnuva-milk-1', 'tnuva-milk-3', 'tara-milk-3', 'yotvata-milk-3']) {
      const p = P(id);
      const f = factsFor(INGREDIENT.get('milk')!, p);
      expect(redLabels(f.kind === 'drink' ? p.n : per100g(p), f)).toEqual([]);
    }
    const feta = P('piraeus-feta-5');
    expect(redLabels(per100g(feta), factsFor(INGREDIENT.get('feta')!, feta))).toEqual(['sodium']);
  });

  it('nothing is "healthier" than the healthiest one', () => {
    const best = P('tnuva-cottage-3');
    expect(healthierThan(productsOf(PRODUCTS, 'cottage'), best, INGREDIENT.get('cottage')!)).toBeNull();
  });
});

describe('product numbers in the dishes', () => {
  it('per 100 ml labels become per 100 g', () => {
    const p = { n: { kcal: 103, protein: 3.09, carbs: 5, sugars: 5, fat: 1, satFat: 0.6, sodium: 51.5, fiber: 0 }, perMl: 1.03 } as Pick<Product, 'n' | 'perMl'>;
    expect(per100g(p).kcal).toBeCloseTo(100, 5);
    expect(per100g(p).sodium).toBeCloseTo(50, 5);
  });

  it('the recipe uses your pick, else the default product, else the first one', () => {
    expect(productFor(PRODUCTS, DEFAULT_PRODUCT, undefined, 'cottage')?.id).toBe('tnuva-cottage-5');
    expect(productFor(PRODUCTS, DEFAULT_PRODUCT, { cottage: 'tara-cottage-5' }, 'cottage')?.id).toBe('tara-cottage-5');
    expect(productFor(PRODUCTS, DEFAULT_PRODUCT, { cottage: 'gone-product' }, 'cottage')?.id).toBe('tnuva-cottage-5');
    expect(productFor(PRODUCTS, DEFAULT_PRODUCT, undefined, 'onion')).toBeNull();
  });

  it('"Use it" changes the dish numbers by the product label and the amount', () => {
    const r = RECIPES.find((x) => x.ing.some(([id]) => id === 'cottage'))!;
    const g = r.ing.find(([id]) => id === 'cottage')![1];
    const base = recipeNutrition(db, r, withProducts(INGREDIENT, PRODUCTS, DEFAULT_PRODUCT)).total;
    const lighter = recipeNutrition(db, r, withProducts(INGREDIENT, PRODUCTS, DEFAULT_PRODUCT, { cottage: 'tnuva-cottage-3' })).total;
    // 95 -> 77 kcal per 100 g: 18 kcal less per 100 g of cottage in the dish.
    expect(Math.abs(base.kcal - lighter.kcal - (18 * g) / 100)).toBeLessThanOrEqual(1); // totals are rounded
    // Ingredients without products keep the Ministry of Health numbers.
    const plain = withProducts(INGREDIENT, PRODUCTS, DEFAULT_PRODUCT);
    expect(plain.get('onion')).toBe(INGREDIENT.get('onion'));
  });
});

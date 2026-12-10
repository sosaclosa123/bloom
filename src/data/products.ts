// Brand products of the Kitchen ingredients (owner, Dec 2026, phase 6): the
// main Israeli brands of each packaged ingredient. Every number is the
// product's own nutrition label (per 100 g, or per 100 ml when `perMl` is
// set), read from the package photo on Open Food Facts (openfoodfacts.org,
// ODbL) and checked by hand on the `checked` date - the volunteer-typed
// values there had mistakes (e.g. Tnuva cottage 3% saturated fat, Tara
// cottage sodium), so the photo always wins. Ingredients as printed; an
// empty list = no photo of it (then nothing is claimed about additives).
// Fortification (calcium, vitamins) is not counted as an additive.
// Logic: src/shared/products.ts. Drawings: src/data/productPics.ts.
import type { Product } from '../shared/products';

export const BRANDS: Record<string, { he: string; en: string }> = {
  tnuva: { he: 'תנובה', en: 'Tnuva' },
  strauss: { he: 'שטראוס', en: 'Strauss' },
  tara: { he: 'טרה', en: 'Tara' },
  piraeus: { he: 'פיראוס', en: 'Piraeus' },
};

const N = (kcal: number, protein: number, carbs: number, sugars: number, fat: number, satFat: number, sodium: number, fiber = 0) => ({ kcal, protein, carbs, sugars, fat, satFat, sodium, fiber });

export const PRODUCTS: Product[] = [
  // ---- cottage cheese (קוטג')
  {
    id: 'tnuva-cottage-5', ing: 'cottage', brand: 'tnuva', he: 'קוטג׳ 5%', en: 'Cottage cheese 5%', size: '250 g', code: '7290004127329',
    n: N(95, 11, 1.5, 1.5, 5, 3.25, 350),
    ingHe: 'חלב, מלח, תוסף תזונה: סידן (טריקלציום פוספט)', ingEn: 'Milk, salt, added calcium (tricalcium phosphate)', adds: [], checked: '2026-12-10',
  },
  {
    id: 'tnuva-cottage-3', ing: 'cottage', brand: 'tnuva', he: 'קוטג׳ 3%', en: 'Cottage cheese 3%', size: '250 g', code: '7290004127077',
    n: N(77, 11, 1.5, 1.5, 3, 1.8, 350),
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'tnuva-cottage-9', ing: 'cottage', brand: 'tnuva', he: 'קוטג׳ 9%', en: 'Cottage cheese 9%', size: '250 g', code: '7290004127336',
    n: N(128, 10.5, 1.2, 1.2, 9, 5.85, 350),
    ingHe: 'חלב, מלח, תוסף תזונה: סידן (טריקלציום פוספט)', ingEn: 'Milk, salt, added calcium (tricalcium phosphate)', adds: [], checked: '2026-12-10',
  },
  {
    id: 'strauss-cottage-5', ing: 'cottage', brand: 'strauss', he: 'קוטג׳ 5%', en: 'Cottage cheese 5%', size: '250 g', code: '7290011194246',
    n: N(97, 10.2, 2.4, 2.4, 5, 3, 320),
    ingHe: 'חלב מפוסטר, שמנת, מלח, מייצבים (קרגינן, לוקוסט-בין גאם מזרעי חרובים, גואר גאם)',
    ingEn: 'Pasteurized milk, cream, salt, stabilizers (carrageenan, locust bean gum, guar gum)', adds: ['E407', 'E410', 'E412'], checked: '2026-12-10',
  },
  {
    id: 'tara-cottage-5', ing: 'cottage', brand: 'tara', he: 'קוטג׳ 5%', en: 'Cottage cheese 5%', size: '250 g', code: '7290002868996',
    n: N(97, 10.1, 3, 3, 5, 3, 380),
    ingHe: 'חלב מפוסטר, רכיבי חלב, מלח', ingEn: 'Pasteurized milk, milk components, salt', adds: [], checked: '2026-12-10',
  },
  // ---- white cheese (גבינה לבנה)
  {
    id: 'tnuva-white-5', ing: 'white-cheese', brand: 'tnuva', he: 'גבינה לבנה 5%', en: 'White cheese 5%', size: '500 g', code: '7290004127800',
    n: N(98, 9, 4.3, 4.3, 5, 3, 200),
    ingHe: 'חלב, מלח', ingEn: 'Milk, salt', adds: [], checked: '2026-12-10',
  },
  // ---- feta (פטה)
  {
    id: 'piraeus-feta-5', ing: 'feta', brand: 'piraeus', he: 'פטה כבשים 5%', en: 'Sheep feta 5%', size: '250 g', code: '7290000055015',
    n: N(122, 18, 1.3, 1.3, 5, 3.25, 1600),
    ingHe: 'חלב כבשים (94.3%), מלח, חומר משמר (E-202)', ingEn: 'Sheep milk (94.3%), salt, preservative (E202, potassium sorbate)', adds: ['E202'], checked: '2026-12-10',
  },
];

/** The product a recipe uses when you haven't picked one (the brand the MoH values came from, else the market leader). */
export const DEFAULT_PRODUCT: Record<string, string> = {
  cottage: 'tnuva-cottage-5',
  'white-cheese': 'tnuva-white-5',
  feta: 'piraeus-feta-5',
};

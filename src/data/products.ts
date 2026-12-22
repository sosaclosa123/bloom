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
  danone: { he: 'דנונה', en: 'Danone' },
  yotvata: { he: 'יטבתה', en: 'Yotvata' },
  gilboa: { he: 'גלבוע', en: 'Gilboa' },
  emek: { he: 'עמק', en: 'Emek' },
  gad: { he: 'גד', en: 'Gad' },
  alarz: { he: 'אל ארז', en: 'Al Arz' },
  harbracha: { he: 'הר ברכה', en: 'Har Bracha' },
  achva: { he: 'אחוה', en: 'Achva' },
  baraka: { he: 'בארכה', en: 'Baraka' },
  shufersal: { he: 'שופרסל', en: 'Shufersal' },
  yadmordechai: { he: 'יד מרדכי', en: 'Yad Mordechai' },
  kaliatgat: { he: 'קליית גת', en: 'Kaliat Gat' },
  tzabar: { he: 'צבר', en: 'Tzabar' },
  shamir: { he: 'שמיר', en: 'Shamir' },
  skippy: { he: 'סקיפי', en: 'Skippy' },
  bd: { he: 'B&D', en: 'B&D' },
  shkedeitavor: { he: 'שקד תבור', en: 'Shkedei Tavor' },
  telma: { he: 'תלמה', en: 'Telma' },
  kelloggs: { he: 'קלוגס', en: 'Kellogg’s' },
  ramilevy: { he: 'רמי לוי', en: 'Rami Levy' },
  eichut: { he: 'איכות הפיתה', en: 'Eichut HaPita' },
  bernoli: { he: 'ברנולי', en: 'Bernoli' },
  dagan: { he: 'דגן', en: 'Dagan' },
  sugat: { he: 'סוגת', en: 'Sugat' },
  jacobs: { he: 'משק יעקבס', en: 'Jacobs Farm' },
  rama: { he: 'ראמה', en: 'Rama' },
  starkist: { he: 'סטארקיסט', en: 'StarKist' },
  viliger: { he: 'ויליגר', en: 'Viliger' },
  filtuna: { he: 'פילטונה', en: 'Filtuna' },
  duet: { he: 'דואט', en: 'Duet' },
  lachmenu: { he: 'לחמנו', en: 'Lachmenu' },
  jahshan: { he: "ג'השאן", en: 'Jahshan' },
  ybarra: { he: 'Ybarra', en: 'Ybarra' },
  taaman: { he: 'טעמן', en: 'Taaman' },
  neria: { he: 'נריה', en: 'Neria' },
  daawat: { he: 'דאוואט', en: 'Daawat' },
  sunwhite: { he: 'סאנוויט', en: 'Sunwhite' },
  shkedia: { he: 'שקדיה', en: 'Shkedia' },
  osem: { he: 'אסם', en: 'Osem' },
  barilla: { he: 'ברילה', en: 'Barilla' },
  molisana: { he: 'לה מוליסנה', en: 'La Molisana' },
  prinir: { he: 'פריניר', en: 'Pri-Nir' },
  mutti: { he: 'מוטי', en: 'Mutti' },
  mazon: { he: 'קוסקוס מזון', en: 'Couscous Mazon' },
  beithashita: { he: 'בית השיטה', en: 'Beit HaShita' },
  motola: { he: 'מוטולה', en: 'Motola' },
  willifood: { he: 'ויליפוד', en: 'Willi-Food' },
  etzhazait: { he: 'עץ הזית', en: 'Etz HaZait' },
  milomor: { he: 'מילומור', en: 'Milomor' },
  hellmanns: { he: 'הלמנס', en: "Hellmann's" },
  maille: { he: 'מאיי', en: 'Maille' },
  reinededijon: { he: 'רן דה דיז׳ון', en: 'Reine de Dijon' },
  masterchef: { he: 'מאסטר שף', en: 'Master Chef' },
  euro: { he: 'יורו', en: 'Euro' },
  alpro: { he: 'אלפרו', en: 'Alpro' },
  zanelli: { he: 'זנלי', en: 'Zanelli' },
  yinon: { he: 'ינון', en: 'Yinon' },
  maadanot: { he: 'מעדנות', en: 'Maadanot' },
  valio: { he: 'ואליו', en: 'Valio' },
  hanamal: { he: 'הנמל', en: 'HaNamal' },
  tasteofasia: { he: 'טעמי אסיה', en: 'Taste of Asia' },
  blueband: { he: 'בלובנד', en: 'Blue Band' },
  mazola: { he: 'מזולה', en: 'Mazola' },
  shimrit: { he: 'שמרית', en: 'Shimrit' },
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
  // ---- labneh (לבנה 5%). Both packs carry a full label + ingredient list on
  // their photos; Rama's tub has the red "high sodium" label printed on it.
  {
    id: 'jacobs-labneh', ing: 'labneh', brand: 'jacobs', he: 'לאבנה 5%', en: 'Labneh 5%', size: '500 g', code: '7290008866705',
    n: N(105, 12, 3, 1.5, 5, 3, 240), red: [],
    ingHe: 'חלב בקר מפוסטר, חלבוני חלב, מלח, חומר משמר (E202)', ingEn: 'Pasteurized cow milk, milk proteins, salt, preservative (E202)', adds: ['E202'], checked: '2026-12-11',
  },
  {
    id: 'rama-labneh', ing: 'labneh', brand: 'rama', he: 'לבנה אלהנא 5%', en: 'Labneh Al-Hana 5%', size: '800 g', code: '7290005318337',
    n: N(81, 8, 1, 0.5, 5, 3, 450), red: ['sodium'],
    ingHe: 'חלב בקר מפוסטר, מלח, חומר משמר (E202), מייצב (E1401)', ingEn: 'Pasteurized cow milk, salt, preservative (E202), stabilizer (E1401, acid-treated starch)', adds: ['E202', 'E1401'], checked: '2026-12-11',
  },
  // ---- yogurt (יוגורט 3%)
  {
    id: 'tnuva-yogurt-3', ing: 'yogurt', brand: 'tnuva', he: 'יוגורט ביו 3%', en: 'Bio yogurt 3%', size: '200 g', code: '7290000057149',
    n: N(64, 5.3, 4, 4, 3, 1.95, 50),
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'danone-bio-3', ing: 'yogurt', brand: 'danone', he: 'יוגורט ביו 3%', en: 'Bio yogurt 3%', size: '200 g', code: '7290000408316',
    n: N(70, 5.2, 4.5, 4.5, 3, 2, 48),
    ingHe: 'חלב מפוסטר, רכיבי חלב. בתוספת פרוביוטי Bifidus', ingEn: 'Pasteurized milk, milk components; probiotic Bifidus', adds: [], checked: '2026-12-10',
  },
  {
    id: 'danone-multi-3', ing: 'yogurt', brand: 'danone', he: 'יוגורט MULTI 3%', en: 'MULTI yogurt 3%', size: '200 g', code: '7290110558284',
    n: N(71, 6.5, 4.6, 4.5, 3, 1.8, 50),
    ingHe: 'חלב מפוסטר, רכיבי חלב, מינרלים [מגנזיום פוספט, סידן (טריקלציום פוספאט), ברזל, אבץ], ויטמין D. בתוספת חיידק פרוביוטי Bifidus',
    ingEn: 'Pasteurized milk, milk components, minerals (magnesium phosphate, calcium (tricalcium phosphate), iron, zinc), vitamin D; probiotic Bifidus', adds: [], checked: '2026-12-10',
  },
  // ---- milk (חלב; labels per 100 ml, milk = 1.03 g/ml)
  {
    id: 'tnuva-milk-1', ing: 'milk', brand: 'tnuva', he: 'חלב טרי 1%', en: 'Fresh milk 1%', size: '1 L', code: '7290000042435',
    // This (older) carton doesn't print saturated fat: 0.7 = MoH 11111029 (1% milk), used only to compare.
    n: N(43, 3.35, 5.1, 5.1, 1, 0.7, 50), perMl: 1.03, notPrinted: ['satFat'],
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'tnuva-milk-3', ing: 'milk', brand: 'tnuva', he: 'חלב טרי 3%', en: 'Fresh milk 3%', size: '1 L', code: '7290004131074',
    n: N(60, 3.3, 4.95, 4.95, 3, 1.95, 50), perMl: 1.03,
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'tara-milk-3', ing: 'milk', brand: 'tara', he: 'חלב 3%', en: 'Milk 3%', size: '2 L', code: '7290010945306',
    n: N(60, 3.3, 4.9, 4.9, 3, 1.8, 50), perMl: 1.03,
    ingHe: 'חלב מפוסטר', ingEn: 'Pasteurized milk', adds: [], checked: '2026-12-10',
  },
  {
    id: 'yotvata-milk-3', ing: 'milk', brand: 'yotvata', he: 'חלב מועשר 3%', en: 'Enriched milk 3%', size: '1 L', code: '7290107932080',
    n: N(60, 3.4, 4.9, 4.9, 3, 1.8, 41), perMl: 1.03,
    ingHe: 'חלב, סידן, מייצב (קרגינן), ויטמין D', ingEn: 'Milk, calcium, stabilizer (carrageenan), vitamin D', adds: ['E407'], checked: '2026-12-10',
  },
  // ---- feta (פטה)
  {
    id: 'piraeus-feta-5', ing: 'feta', brand: 'piraeus', he: 'פטה כבשים 5%', en: 'Sheep feta 5%', size: '250 g', code: '7290000055015',
    n: N(122, 18, 1.3, 1.3, 5, 3.25, 1600),
    ingHe: 'חלב כבשים (94.3%), מלח, חומר משמר (E-202)', ingEn: 'Sheep milk (94.3%), salt, preservative (E202, potassium sorbate)', adds: ['E202'], checked: '2026-12-10',
  },
  // ---- yellow cheese (גבינה צהובה, sliced; Gilboa and Emek are Tnuva's)
  {
    id: 'gilboa-yellow-5', ing: 'yellow-cheese', brand: 'gilboa', he: 'גבינה צהובה 5% פרוסות', en: 'Sliced yellow cheese 5%', size: '200 g', code: '7290110324872',
    n: N(177, 33, 0, 0, 5, 3.25, 491),
    ingHe: 'חלב בקר, מלח, צבע מאכל (אנאטו), חומר משמר (E202)', ingEn: 'Cow milk, salt, food colouring (annatto), preservative (E202)', adds: ['E160b', 'E202'], checked: '2026-12-10',
  },
  {
    id: 'emek-yellow-9', ing: 'yellow-cheese', brand: 'emek', he: 'גבינה צהובה 9% פרוסות', en: 'Sliced yellow cheese 9%', size: '400 g', code: '7290004137311',
    // Small label photo: 201 kcal, 491 mg sodium, 30 g protein and the zeros read clearly;
    // fat 9 and saturated 5.9 fit the pack's 9% and the kcal (30 x 4 + 9 x 9 = 201).
    n: N(201, 30, 0, 0, 9, 5.9, 491),
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'emek-yellow-15', ing: 'yellow-cheese', brand: 'emek', he: 'גבינה צהובה 15% פרוסות', en: 'Sliced yellow cheese 15%', size: '200 g', code: '7290000052311',
    n: N(255, 30, 0, 0, 15, 9.8, 499),
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  // ---- mozzarella
  {
    id: 'tnuva-mozzarella-22', ing: 'mozzarella', brand: 'tnuva', he: 'פתיתי מוצרלה 22%', en: 'Grated mozzarella 22%', size: '', code: '7290110324025',
    // The 1.3 g sugars are the milk's own (printed note).
    n: N(287, 21, 1.3, 1.3, 22, 14.3, 370),
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'piraeus-mozzarella-22', ing: 'mozzarella', brand: 'piraeus', he: 'כדור מוצרלה 22%', en: 'Mozzarella ball 22%', size: '100 g', code: '7290116936413',
    n: N(282, 21, 0, 0, 22, 14.3, 200),
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'gad-mozzarella-18', ing: 'mozzarella', brand: 'gad', he: 'מוצרלה בייבי 18%', en: 'Baby mozzarella 18%', size: '', code: '7290006492432',
    n: N(230, 17, 0, 0, 18, 12, 250),
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  // ---- tahini (טחינה גולמית). Hulled sesame is soaked in salt water before
  // grinding, so hulled tahini labels show 160-220 mg sodium; whole-sesame
  // tahini (and Shufersal's) about 10-20. All are 100% sesame: none of the
  // fronts has a red label except Har Bracha's (saturated fat).
  {
    id: 'alarz-tahini', ing: 'tahini', brand: 'alarz', he: 'טחינה', en: 'Tahini', size: '1 kg', code: '7290001216040',
    n: N(670, 24.6, 4, 1.5, 60, 10.5, 180, 8), red: [],
    ingHe: 'שומשום', ingEn: 'Sesame', adds: [], checked: '2026-12-10',
  },
  {
    id: 'harbracha-tahini', ing: 'tahini', brand: 'harbracha', he: 'טחינה', en: 'Tahini', size: '', code: '7290011723101',
    // No fiber line on the label (its 13.3 g carbohydrates hold the fiber): 11 = MoH 43103339 (raw tahini).
    n: N(699, 20.5, 13.3, 1, 62.8, 9.4, 220, 11), notPrinted: ['fiber'], red: ['satFat'],
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'achva-tahini', ing: 'tahini', brand: 'achva', he: 'טחינה גולמית', en: 'Raw tahini', size: '350 g', code: '7290017275345',
    n: N(667, 24, 2, 1, 60, 10, 160, 11.5), red: [],
    ingHe: '100% שומשום', ingEn: '100% sesame', adds: [], checked: '2026-12-10',
  },
  {
    id: 'baraka-tahini-whole', ing: 'tahini', brand: 'baraka', he: 'טחינה גולמית משומשום מלא', en: 'Whole-sesame raw tahini', size: '310 g', code: '7290016246445',
    n: N(647, 24, 4, 0.8, 57, 9.1, 20, 11), red: [],
    ingHe: 'שומשום', ingEn: 'Sesame', adds: [], checked: '2026-12-10',
  },
  {
    id: 'shufersal-tahini', ing: 'tahini', brand: 'shufersal', he: 'טחינה גולמית מעודנת', en: 'Refined raw tahini', size: '', code: '7296073405863',
    n: N(691, 23, 9.7, 0.9, 62, 10.7, 12, 1.3), red: [],
    ingHe: 'זרעי שומשום', ingEn: 'Sesame seeds', adds: [], checked: '2026-12-10',
  },
  // ---- silan (date syrup). 100% dates: neither front has a red label (Yad
  // Mordechai's has the green mark). Fat 0 on both labels, so saturated fat is 0.
  {
    id: 'yadmordechai-silan', ing: 'silan', brand: 'yadmordechai', he: 'סילאן טבעי', en: 'Natural silan', size: '630 g', code: '7290112351067',
    // No fiber line on the label: 0 = MoH 91302039 (silan).
    n: N(304, 0, 76, 64, 0, 0, 11, 0), notPrinted: ['fiber'], red: [],
    ingHe: 'תמרים מזן מג׳הול', ingEn: 'Medjool dates', adds: [], checked: '2026-12-10',
  },
  {
    id: 'kaliatgat-silan', ing: 'silan', brand: 'kaliatgat', he: 'סילאן 100% תמרים טבעי', en: 'Silan, 100% dates', size: '840 g', code: '7290111352508',
    n: N(304, 0, 75, 73, 0, 0, 0, 2), red: [],
    ingHe: 'תמרים (100%)', ingEn: 'Dates (100%)', adds: [], checked: '2026-12-10',
  },
  // ---- hummus (ready-made spread). Neither front has a red label (sodium
  // under 400 mg, saturated fat under 4 g). `fvl` = the cooked chickpeas'
  // share on the list (legumes count in the Nutri-Score).
  {
    id: 'tzabar-hummus', ing: 'hummus', brand: 'tzabar', he: 'חומוס מסעדה', en: 'Restaurant-style hummus', size: '700 g', code: '7290106576537',
    // No fiber line on the label: 6.4 = MoH 41205119 (hummus salad), for totals only.
    n: N(185, 7.9, 14, 0.6, 10.8, 1.9, 395, 6.4), notPrinted: ['fiber'], fvl: 69,
    ingHe: 'חומוס מבושל 69% (מים, חומוס, מווסת חומציות (סודיום ביקרבונט - סודה לשתייה)), טחינה גולמית 15% (מכיל שומשום), מים, מלח שולחן, חומצת מאכל (חומצת לימון), חומר משמר (פוטסיום סורבט), שום',
    ingEn: 'Cooked chickpeas 69% (water, chickpeas, acidity regulator (sodium bicarbonate, baking soda)), raw tahini 15% (contains sesame), water, table salt, food acid (citric acid), preservative (potassium sorbate), garlic',
    adds: ['E500', 'E330', 'E202'], checked: '2026-12-10',
  },
  {
    id: 'shamir-hummus', ing: 'hummus', brand: 'shamir', he: 'חומוס אבו גוש', en: 'Abu Gosh hummus', size: '200 g', code: '7290015282642',
    n: N(272, 6.6, 13.5, 2.6, 20.1, 3, 219, 4.7), fvl: 55,
    ingHe: 'חומוס מבושל 55% (מים, חומוס, מווסת חומציות (E500)), מים, שמן צמחי (סויה), טחינה 15% (מכיל שומשום), שמן זית, עמילן תירס, מלח שולחן, מווסת חומציות (חומצת לימון), שום, חומר משמר (פוטסיום סורבט), פטרוזיליה מיובשת',
    ingEn: 'Cooked chickpeas 55% (water, chickpeas, acidity regulator (E500)), water, vegetable oil (soy), tahini 15% (contains sesame), olive oil, corn starch, table salt, acidity regulator (citric acid), garlic, preservative (potassium sorbate), dried parsley',
    adds: ['E500', 'E330', 'E202'], checked: '2026-12-10',
  },
  // ---- peanut butter. Each label adds up by its own rule: Skippy counts fiber
  // as carbs (4 kcal, US style), B&D and Shufersal 2 kcal, Shkedei Tavor 0.
  // B&D and Shkedei Tavor are peanuts only (no red label, both fronts carry
  // the green mark); Shufersal's one red label shows at the jar's edge.
  {
    id: 'skippy-pb', ing: 'peanut-butter', brand: 'skippy', he: 'חמאת בוטנים קלאסית', en: 'Classic peanut butter', size: '454 g', code: '0037600309417',
    // Red label by the rules (saturated fat 9.4 > 4; sodium 400 is not above
    // 400): the only front photo (an older "new size" jar) shows none.
    n: N(593, 23, 15, 9.4, 46, 9.4, 400, 6.9),
    ingHe: 'בוטנים קלויים 91%, סוכר, שמן צמחי מוקשה (שמן כותנה, שמן לפתית), מלח',
    ingEn: 'Roasted peanuts 91%, sugar, hydrogenated vegetable oil (cottonseed oil, rapeseed oil), salt',
    adds: [], checked: '2026-12-10',
  },
  {
    id: 'bd-pb', ing: 'peanut-butter', brand: 'bd', he: 'חמאת בוטנים טבעית', en: 'Natural peanut butter', size: '350 g', code: '7290000446547',
    n: N(617, 28, 12.4, 5.1, 49, 7.1, 6, 7), red: [],
    ingHe: 'בוטנים (100%)', ingEn: 'Peanuts (100%)', adds: [], checked: '2026-12-10',
  },
  {
    id: 'tavor-pb', ing: 'peanut-butter', brand: 'shkedeitavor', he: 'חמאת בוטנים', en: 'Peanut butter', size: '1 kg', code: '7290018857885',
    n: N(598, 28.7, 12.4, 6.4, 48.1, 5.3, 32, 7.5), red: [],
    ingHe: 'בוטנים קלויים', ingEn: 'Roasted peanuts', adds: [], checked: '2026-12-10',
  },
  {
    id: 'shufersal-pb', ing: 'peanut-butter', brand: 'shufersal', he: 'חמאת בוטנים Let’s Go Nuts', en: 'Let’s Go Nuts peanut butter', size: '510 g', code: '7296073362739',
    // No photo of the ingredient list (salt and sugar are clearly added:
    // sodium 301 mg, sugars 9.5 g), so no claims about additives.
    n: N(642, 24.6, 26.3, 9.5, 46.2, 8.7, 301, 11.3), red: ['satFat'],
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },

  // ---- cornflakes (קורנפלקס). Every label adds up with fiber at 2 kcal
  // (Telma 7x4 + 83.3x4 + 0.9x9 + 3x2 = 375). Vitamins and iron are
  // fortification, not additives. Telma and Rami Levy print no saturated-fat
  // line: `n` holds the Ministry of Health value for Telma's cornflakes (0.4 g;
  // 0 Nutri-Score points either way), never shown as a reason.
  {
    id: 'telma-cornflakes', ing: 'cornflakes', brand: 'telma', he: 'קורנפלקס של אלופים', en: 'Cornflakes of Champions', size: '850 g', code: '7290112494351',
    n: N(375, 7, 83.3, 7, 0.9, 0.4, 375, 3), notPrinted: ['satFat'], red: [],
    ingHe: 'קמח תירס (89%), סוכר, תמצית לתת שעורה (מכיל גלוטן), מלח, מתחלב (E471), ויטמינים B3 (ניאצין), B6, B2 (ריבופלאבין), B1 (תיאמין), חומצה פולית, B12, ברזל',
    ingEn: 'Corn flour (89%), sugar, barley malt extract (contains gluten), salt, emulsifier (E471), vitamins B3 (niacin), B6, B2 (riboflavin), B1 (thiamin), folic acid, B12, iron',
    adds: ['E471'], checked: '2026-12-10',
  },
  {
    id: 'kelloggs-cornflakes', ing: 'cornflakes', brand: 'kelloggs', he: 'קורנפלקס', en: 'Corn Flakes', size: '750 g', code: '7290002543237',
    // Imported: the Hebrew sticker has the label (sodium 452: the red sodium
    // label is on the front); the list is printed in English only (Hebrew here
    // is its translation).
    n: N(378, 7, 84, 8, 0.9, 0.2, 452, 3), red: ['sodium'],
    ingHe: 'תירס, סוכר, חומר טעם מלתת שעורה, מלח. ויטמינים ומינרלים: ניאצין, ברזל, ויטמין B6, ויטמין B2 (ריבופלאבין), ויטמין B1 (תיאמין), חומצה פולית, ויטמין D, ויטמין B12',
    ingEn: 'Maize, sugar, barley malt flavouring, salt. Vitamins & minerals: niacin, iron, vitamin B6, vitamin B2 (riboflavin), vitamin B1 (thiamin), folic acid, vitamin D, vitamin B12',
    adds: [], checked: '2026-12-10',
  },
  {
    id: 'ramilevy-cornflakes', ing: 'cornflakes', brand: 'ramilevy', he: 'קורנפלקס', en: 'Cornflakes', size: '750 g', code: '7290016733532',
    // Sodium 400 mg is not above 400: no red label (none on the front).
    n: N(374, 7.9, 80.6, 9.2, 1.8, 0.4, 400, 1.8), notPrinted: ['satFat'], red: [],
    ingHe: 'גריסי תירס (91%), סוכר, מלח, לתת שעורה, תערובת ויטמינים [ניאצינאמיד (ויטמין B3), חומצה פנטותנית (ויטמין B5), ריבופלאבין (ויטמין B2), תיאמין מונוניטראט (ויטמין B1), חומצה פולית, ויטמין B12, מלטודקסטרין תפו״א ותירס כנשא], ברזל פומאראט',
    ingEn: 'Corn grits (91%), sugar, salt, barley malt, vitamin mix [niacinamide (B3), pantothenic acid (B5), riboflavin (B2), thiamine mononitrate (B1), folic acid, vitamin B12, potato and corn maltodextrin as carrier], ferrous fumarate',
    adds: [], checked: '2026-12-10',
  },

  // ---- white pita (bags of 10). Labels per 100 g as printed; neither
  // ingredient list is on the photos (ingHe '' = not known, so no additive
  // claims either way). A third bag (Merkaz HaPita "אסלית") was left out:
  // its label photo is too blurry to read the fat and sodium exactly.
  {
    id: 'eichut-pita', ing: 'pita-white', brand: 'eichut', he: 'פיתות', en: 'Pitas', size: '1000 g', code: '7290018527801',
    // Baked by Sasha Breads, Holon ("אופים מאז 1972"). No saturated-fat line
    // -> notPrinted (n holds the MoH homemade white pita's 0.3). Its fiber
    // line says 0.1 g: shown as printed.
    n: N(237, 7.7, 49.8, 2, 0.7, 0.3, 335, 0.1), notPrinted: ['satFat'], red: [],
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  {
    id: 'bernoli-pita', ing: 'pita-white', brand: 'bernoli', he: 'פיתות ישראליות', en: 'Israeli pitas', size: '', code: '7290015950008',
    // "About 110 g a pita", no total weight on the photos -> size ''. Allergens
    // as printed: wheat gluten and soy; may contain sesame and nuts.
    n: N(234, 6.8, 49.2, 1.4, 0.7, 0.1, 397, 1.8), red: [],
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-10',
  },
  // ---- white flour, 1 kg paper / plastic packs, both from the Stibel mills (Dagan is
  //      Stibel's own brand, Sugat's pack names "שטיבל בע״מ" as the maker). Numbers as
  //      printed; both add up to 347 kcal (protein + carbs x 4, fat x 9). Neither prints
  //      fiber or saturated fat -> notPrinted (n keeps the MoH flour's 2.7 g / 0.2 g, only
  //      for comparing). No healthier pick: the same food (protein 10.2 vs 10.8 g is less
  //      than the 1 g bar).
  {
    // "קמח חיטה לבן בהיר" (photos: front, label, ingredient line).
    id: 'dagan-flour', ing: 'flour', brand: 'dagan', he: 'קמח חיטה לבן בהיר', en: 'Light white wheat flour', size: '1 kg', code: '7290003107216',
    n: N(347, 10.2, 74.3, 0, 1, 0.2, 0, 2.7), notPrinted: ['satFat', 'fiber'], red: [],
    ingHe: 'קמח חיטה לבן בהיר (מכיל גלוטן).', ingEn: 'Light white wheat flour (contains gluten).', adds: [], checked: '2026-12-11',
  },
  {
    // "קמח חיטה לבן", "no need to sift while the pack is sealed" (photos: front + label with
    // the ingredient line; allergens: wheat gluten, may contain traces of soy).
    id: 'sugat-flour', ing: 'flour', brand: 'sugat', he: 'קמח חיטה לבן', en: 'White wheat flour', size: '1 kg', code: '7290100703625',
    n: N(347, 10.8, 73.7, 0, 1, 0.2, 0, 2.7), notPrinted: ['satFat', 'fiber'], red: [],
    ingHe: 'קמח חיטה לבן (מכיל גלוטן).', ingEn: 'White wheat flour (contains gluten).', adds: [], checked: '2026-12-11',
  },
  // ---- canned tuna in water / brine. Every label is per 100 g DRAINED (`drained`), the way
  //      the recipes weigh it ("drain the tuna well"). All four add up (protein x 4 + fat x 9
  //      + carbs x 4). No red labels (sodium < 400 mg, sat fat < 4 g; none on the fronts).
  //      OFF has Viliger's sodium as 180 mg: the label photo says 280.
  {
    // 4 x 160 g cans (112 g drained each), "24 g protein per 100 g drained", no preservative,
    // green mark on the front (photos: front, label, ingredient line).
    id: 'starkist-tuna', ing: 'tuna-can', brand: 'starkist', he: 'נתחי טונה בהירה במים', en: 'Light tuna chunks in water', size: '640 g', code: '7290005287251',
    n: N(104, 24.8, 0, 0, 0.6, 0.4, 170), drained: true, red: [],
    ingHe: 'טונה בהירה (70%), מים (29.5%), מלח.', ingEn: 'Light tuna (70%), water (29.5%), salt.', adds: [], checked: '2026-12-11',
  },
  {
    // 4 x 140 g cans (98 g drained each), "only 94 kcal per 100 g" on the front; marketed by
    // Neto (photos: front, label with the ingredient line).
    id: 'viliger-tuna', ing: 'tuna-can', brand: 'viliger', he: 'נתחי טונה בהירה במי מלח', en: 'Light tuna chunks in brine', size: '560 g', code: '7290002603016',
    n: N(94, 22, 0, 0, 0.6, 0.2, 280), drained: true, red: [],
    ingHe: 'נתחי טונה, מים ומלח.', ingEn: 'Tuna chunks, water and salt.', adds: [], checked: '2026-12-11',
  },
  {
    // One can (photos: the lid and the label; no photo of the ingredient line or the weight).
    id: 'filtuna-tuna', ing: 'tuna-can', brand: 'filtuna', he: 'נתחי טונה בהירה במי מלח', en: 'Light tuna chunks in brine', size: '', code: '7290016096651',
    n: N(98, 23.2, 0.1, 0, 0.5, 0.3, 395), drained: true, red: [],
    ingHe: '', ingEn: '', adds: [], checked: '2026-12-11',
  },
  {
    // 4 x 160 g cans (112 g drained each), "27 g protein per 100 g drained", no preservatives;
    // the label prints two decimals (sodium 197.72 mg) (photos: front, label, ingredient line).
    id: 'ramilevy-tuna', ing: 'tuna-can', brand: 'ramilevy', he: 'נתחי טונה בהירה במי מלח', en: 'Light tuna chunks in brine', size: '640 g', code: '7290119670482',
    n: N(123, 27.7, 1.57, 0, 0.61, 0.24, 197.72), drained: true, red: [],
    ingHe: 'נתחי טונה (70%), מים (29.13%), מלח (0.87%).', ingEn: 'Tuna chunks (70%), water (29.13%), salt (0.87%).', adds: [], checked: '2026-12-11',
  },
  // ---- whole wheat bread (sliced loaves in bags). Labels per 100 g as printed.
  {
    // Duet "לחם מלא אמיתי נורווגי" on natural sourdough (photos: the bag, the red label strip).
    // "About 650 g". Adds up with fiber at 2 kcal (244). Sodium 399 mg is not ABOVE 400: no red label.
    id: 'duet-bread-ww', ing: 'bread-ww', brand: 'duet', he: 'לחם מלא אמיתי נורווגי', en: 'Norwegian real whole wheat bread', size: '650 g', code: '7290011142384',
    n: N(244, 8.3, 37, 0, 6.4, 0.3, 399, 2.4), red: [],
    ingHe: 'קמח חיטה מלאה (94% מהקמחים, 45% מהלחם) (מכיל גלוטן), מים, זרעי פשתן 6%, זרעי שיפון 3%, שיבולת שועל 3% (גלוטן), זרעי חמניות 3%, פרג 1%, שומשום 1%, מחמצת טבעית, גלוטן חיטה (גלוטן), מלח שולחן, שמן חמניות, חומר משמר E-282, שמרים.',
    ingEn: 'Whole wheat flour (94% of the flours, 45% of the bread) (contains gluten), water, flax seeds 6%, rye kernels 3%, oats 3% (gluten), sunflower seeds 3%, poppy seeds 1%, sesame 1%, natural sourdough, wheat gluten, table salt, sunflower oil, preservative (E282), yeast.',
    adds: ['E282'], checked: '2026-12-11',
  },
  {
    // Lachmenu "לחם 100% קמח מלא", "ללא תוספת סוכר" (photos: the bag, its printed panel). Packed
    // weight 600 g. No sugars line -> notPrinted (n keeps the MoH whole wheat bread's 2.5 g, only
    // for comparing). Its energy adds up with fiber at 0 kcal (4 x protein + 4 x carbs + 9 x fat =
    // 174). Sodium 495 mg is above the 400 mg line, yet the printed panel (a 2025 photo) carries no
    // red label: red [] as printed.
    id: 'lachmenu-bread-ww', ing: 'bread-ww', brand: 'lachmenu', he: 'לחם 100% קמח מלא', en: '100% whole wheat bread', size: '600 g', code: '7290001009277',
    n: N(172, 14.1, 21.4, 2.5, 3.6, 0.6, 495, 13.1), notPrinted: ['sugars'], red: [],
    ingHe: 'מים, קמח חיטה מלא (גלוטן) (33.4% ממשקל הלחם, 100% ממשקל הקמחים), גלוטן חיטה, סיבים תזונתיים (שיבולת שועל), שמרים, גרעיני פשתן, דגנים (3%), מלח, חומרים משמרים (E-282, E-202), קמח סויה, מווסת חומציות (E-330), מתחלבים (E-471, E-472e), אנזימים, חומר מעכב חמצון (E-300).',
    ingEn: 'Water, whole wheat flour (gluten) (33.4% of the bread, 100% of the flours), wheat gluten, dietary fiber (oat), yeast, flax seeds, grains (3%), salt, preservatives (E282, E202), soy flour, acidity regulator (E330), emulsifiers (E471, E472e), enzymes, antioxidant (E300).',
    adds: ['E282', 'E202', 'E330', 'E471', 'E472e', 'E300'], checked: '2026-12-11',
  },
  // ---- olive oil (שמן זית). Every label is per 100 ml: perMl 0.915 = olive oil at 20 °C
  // (Codex Alimentarius: relative density 0.910-0.916). Fat x 9 = the printed energy. One
  // ingredient each, no red label on any front (a single-ingredient oil), no fiber line
  // (notPrinted; the MoH olive oil has none either). The five differ only a little in
  // saturated fat (13-14.6 g per 100 ml): the same Nutri-Score, so no "healthier" pick.
  {
    // Jahshan, Maghar (Galilee) "since 1863": 1 litre tin. Back panel (photos 1, 9-11): no sugars
    // line -> notPrinted.
    id: 'jahshan-olive-oil', ing: 'olive-oil', brand: 'jahshan', he: 'שמן זית כתית מעולה', en: 'Extra virgin olive oil', size: '1 L', code: '7290002407812',
    n: N(828, 0, 0, 0, 92, 13, 0, 0), perMl: 0.915, notPrinted: ['sugars', 'fiber'], red: [],
    ingHe: 'שמן זית כתית מעולה', ingEn: 'Extra virgin olive oil', adds: [], checked: '2026-12-11',
  },
  {
    // Ybarra Clásico ("Aceites Ybarra, Sevilla, España" on the front): green square glass 750 ml.
    id: 'ybarra-olive-oil', ing: 'olive-oil', brand: 'ybarra', he: 'שמן זית כתית מעולה', en: 'Extra virgin olive oil', size: '750 ml', code: '0048327203513',
    n: N(824, 0, 0, 0, 91.6, 13.7, 0, 0), perMl: 0.915, notPrinted: ['fiber'], red: [],
    ingHe: 'שמן זית כתית מעולה', ingEn: 'Extra virgin olive oil', adds: [], checked: '2026-12-11',
  },
  {
    // Taaman "טעם קלאסי", made by Sovena España (Seville): dark olive-green square glass 750 ml.
    id: 'taaman-olive-oil', ing: 'olive-oil', brand: 'taaman', he: 'שמן זית כתית מעולה', en: 'Extra virgin olive oil', size: '750 ml', code: '7290005437212',
    n: N(822, 0, 0, 0, 91, 13, 0, 0), perMl: 0.915, notPrinted: ['fiber'], red: [],
    ingHe: 'שמן זית כתית מעולה (100%)', ingEn: 'Extra virgin olive oil (100%)', adds: [], checked: '2026-12-11',
  },
  {
    // Shufersal, made by Olificio Salvadori (Florence): clear square glass 750 ml. No sugars line.
    id: 'shufersal-olive-oil', ing: 'olive-oil', brand: 'shufersal', he: 'שמן זית כתית מעולה', en: 'Extra virgin olive oil', size: '750 ml', code: '7296073223009',
    n: N(822, 0, 0, 0, 91.3, 13.6, 0, 0), perMl: 0.915, notPrinted: ['sugars', 'fiber'], red: [],
    ingHe: 'שמן זית כתית מעולה', ingEn: 'Extra virgin olive oil', adds: [], checked: '2026-12-11',
  },
  {
    // Neria (Shufersal's own, bottled in Italy from EU and Tunisian oil): dark square glass 750 ml.
    // Open Food Facts had its saturated fat as 0.4: the label says 14.6.
    id: 'neria-olive-oil', ing: 'olive-oil', brand: 'neria', he: 'שמן זית כתית מעולה', en: 'Extra virgin olive oil', size: '750 ml', code: '7296073703785',
    n: N(824, 0, 0, 0, 91.6, 14.6, 0, 0), perMl: 0.915, notPrinted: ['fiber'], red: [],
    ingHe: 'שמן זית כתית מעולה', ingEn: 'Extra virgin olive oil', adds: [], checked: '2026-12-11',
  },
  // ---- white rice (dry). Labels per 100 g UNCOOKED, read from the official GS1 Israel pack
  //      photos (the 360° spin on Victory's online shop; the typed text there is old: Sugat's
  //      says 347 kcal, the pack 336). Packs with only a cooked label (Daawat basmati, Shkedia's
  //      other jasmine) are left out: the recipes weigh dry rice. One ingredient each, no red
  //      label (sodium <= 9 mg), no sat-fat line on any of them (notPrinted).
  {
    // Sugat "אורז פרסי קלאסי" Classic Persian Rice, black bag with a clear strip (photos: the spin,
    // label on frame 31). Carbs 78.6 "of which fiber 3.0"; adds up with fiber at 0 kcal. No sugars line.
    id: 'sugat-rice', ing: 'rice', brand: 'sugat', he: 'אורז פרסי קלאסי', en: 'Classic Persian rice', size: '1 kg', code: '7290000211442',
    n: N(336, 6.9, 78.6, 0.1, 0.6, 0.2, 9, 3), notPrinted: ['sugars', 'satFat'], red: [],
    ingHe: 'אורז לבן ארוך', ingEn: 'Long white rice', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  {
    // Daawat Persian Rice (LT Foods, India; imported by Willi-Food): silver bag (label on frame 11,
    // "uncooked"). No fiber or sat-fat line.
    id: 'daawat-rice', ing: 'rice', brand: 'daawat', he: 'אורז פרסי', en: 'Persian rice', size: '1 kg', code: '7290108509700',
    n: N(350, 8.7, 78, 0, 0.5, 0.2, 6.75, 1.3), notPrinted: ['satFat', 'fiber'], red: [],
    ingHe: '100% אורז לבן ארוך', ingEn: '100% long white rice', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  {
    // Sunwhite Calrose (medium-grain, Australia; imported by George Shukha): clear pillow bag with a
    // blue print (label on frame 21). Cholesterol < 2.5 mg. No sugars or sat-fat line.
    id: 'sunwhite-rice', ing: 'rice', brand: 'sunwhite', he: 'אורז קלרוז', en: 'Calrose rice', size: '1 kg', code: '7290002954460',
    n: N(347, 7, 78.5, 0.1, 0.6, 0.2, 1, 0.5), notPrinted: ['sugars', 'satFat'], red: [],
    ingHe: 'אורז לבן', ingEn: 'White rice', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  {
    // Shkedia Plus "אורז יסמין" (Thailand): blue bag with a gold band (label on frame 21). Prints
    // 358 kcal although its macros add up to 348 (fat 0). No fiber or sat-fat line.
    id: 'shkedia-rice', ing: 'rice', brand: 'shkedia', he: 'אורז יסמין', en: 'Jasmine rice', size: '1 kg', code: '7290117907740',
    n: N(358, 8.5, 78.4, 0, 0, 0, 0, 1.3), notPrinted: ['satFat', 'fiber'], red: [],
    ingHe: '100% אורז לבן', ingEn: '100% white rice', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  // ---- dry pasta (durum wheat). Labels per 100 g DRY ("per 100 g food" next to a cooked
  //      column; the recipes weigh dry pasta), read from the GS1 pack photos. The shape does not
  //      change the numbers, so the name is the brand's durum pasta, not the shape in the photo (a
  //      recipe for penne must not say "spaghetti"). No sat-fat line on any of them (notPrinted).
  {
    // Osem "פסטה צינורות" (made in Italy for Osem): red / yellow gingham bag with a window
    // (photos: the spin; label frame 21, ingredients frame 26). Adds up with fiber at 2 kcal.
    id: 'osem-pasta', ing: 'pasta', brand: 'osem', he: 'פסטה מחיטת דורום', en: 'Durum wheat pasta', size: '500 g', code: '7290107871990',
    n: N(349, 11, 71, 4, 1.5, 0.3, 0, 3.5), notPrinted: ['satFat'], red: [],
    ingHe: 'קמח – סמולינה מחיטת דורום (מכיל גלוטן).', ingEn: 'Flour - durum wheat semolina (contains gluten).', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  {
    // Barilla Spaghetti n.5 (Italy): the long blue box; Hebrew sticker on its end (frame 36).
    id: 'barilla-pasta', ing: 'pasta', brand: 'barilla', he: 'פסטה מחיטת דורום', en: 'Durum wheat pasta', size: '500 g', code: '8076800195057',
    n: N(359, 13, 71, 3.5, 2, 0.3, 0, 3), notPrinted: ['satFat'], red: [],
    ingHe: '100% סמולינה חיטת דורום (מכיל גלוטן).', ingEn: '100% durum wheat semolina (contains gluten).', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  {
    // La Molisana Spaghetti No. 15 (Campobasso, Italy), bronze-drawn: tall white bag with a
    // window (label + ingredients on frame 21). Adds up with fiber at 2 kcal.
    id: 'molisana-pasta', ing: 'pasta', brand: 'molisana', he: 'פסטה מחיטת דורום', en: 'Durum wheat pasta', size: '500 g', code: '8004690051573',
    n: N(351, 14, 70, 4, 1, 0.3, 8, 3), notPrinted: ['satFat'], red: [],
    ingHe: 'קמח דורום סמולינה (גלוטן).', ingEn: 'Durum wheat semolina (gluten).', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  // ---- canned crushed / finely chopped tomatoes. Labels per 100 g as printed (GS1 pack photos).
  //      Bella Italia "Polpa Fine" is left out: its label is hidden under the sleeve on every photo.
  {
    // Pri-Nir "עגבניות מרוסקות" 800 g can (label frame 31): diced tomatoes 91%, tomato concentrate
    // 7%, sugar, salt, citric acid. No fiber or sat-fat line.
    id: 'prinir-crushed', ing: 'crushed-tomatoes', brand: 'prinir', he: 'עגבניות מרוסקות', en: 'Crushed tomatoes', size: '800 g', code: '7290002019763',
    n: N(27, 1.4, 4.7, 4, 0, 0, 349, 1.9), notPrinted: ['satFat', 'fiber'], red: [],
    ingHe: 'קוביות עגבניות (91%), תרכיז עגבניות (7%), סוכר לבן, מלח שולחן, מווסת חומציות (חומצת לימון).',
    ingEn: 'Diced tomatoes (91%), tomato concentrate (7%), white sugar, table salt, acidity regulator (citric acid).', adds: ['E330'], checked: '2026-12-15', photos: 'gs1',
  },
  {
    // Mutti Polpa (Parma, Italy) 3 x 400 g sleeve, Hebrew "עגבניות חתוכות דק" (label on the back of
    // the sleeve, frame 21): tomatoes 99.8%, salt 0.2%. No fiber or sat-fat line.
    id: 'mutti-crushed', ing: 'crushed-tomatoes', brand: 'mutti', he: 'עגבניות חתוכות דק', en: 'Finely chopped tomatoes', size: '1200 g', code: '8005110170300',
    n: N(26, 1.2, 3.9, 2.8, 0.2, 0, 120, 1.9), notPrinted: ['satFat', 'fiber'], red: [],
    ingHe: 'עגבניות (99.8%), מלח (0.2%).', ingEn: 'Tomatoes (99.8%), salt (0.2%).', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  // ---- whole wheat couscous (dry). Labels per 100 g dry as printed (GS1 pack photos); one
  //      ingredient each (whole wheat semolina), no sat-fat line (notPrinted).
  {
    // Couscous Mazon "קוסקוס מלא" Whole Wheat Couscous 350 g (label + ingredients frame 21). Adds up
    // with fiber at 0 kcal. (An older label on Open Food Facts said 360 kcal: the GS1 photo wins.)
    id: 'mazon-couscous-ww', ing: 'couscous-ww', brand: 'mazon', he: 'קוסקוס מלא', en: 'Whole wheat couscous', size: '350 g', code: '7290002040088',
    n: N(357, 11.6, 73.8, 0, 1.6, 0, 5, 8.2), notPrinted: ['satFat'], red: [],
    ingHe: 'סולת חיטה מלאה (מכיל גלוטן) 100%.', ingEn: 'Whole wheat semolina (contains gluten) 100%.', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  {
    // Sugat "קוסקוס מלא מהיר הכנה" Instant couscous, whole wheat 350 g (made by Asif; label frame
    // 21). Carbs 77.3 "of which" fiber 6.7: adds up with fiber at 0 kcal inside the carbs.
    id: 'sugat-couscous-ww', ing: 'couscous-ww', brand: 'sugat', he: 'קוסקוס מלא מהיר הכנה', en: 'Instant whole wheat couscous', size: '350 g', code: '7290100702284',
    n: N(338, 10.1, 77.3, 1.6, 1.7, 0, 5, 6.7), notPrinted: ['satFat'], red: [],
    ingHe: 'סולת חיטה מלאה - מכיל גלוטן.', ingEn: 'Whole wheat semolina - contains gluten.', adds: [], checked: '2026-12-15', photos: 'gs1',
  },
  // ---- green olives in cans (owner chose green olives, Dec 16: the only olives with readable
  //      labels). Every label is per 100 g DRAINED (the recipes weigh drained olives too); no fiber
  //      line (notPrinted; `n` keeps the MoH olives' 3.2 for comparison only). All three fronts
  //      carry the red "high sodium" label.
  {
    // Motola "זיתים ירוקים נטולי גלעין" Pitted green olives, 560 g, drained 275 g (label frame 16).
    id: 'motola-olives', ing: 'olives', brand: 'motola', he: 'זיתים ירוקים נטולי גלעין', en: 'Pitted green olives', size: '560 g', code: '7290002317081',
    n: N(117, 0.6, 6.1, 0, 10, 2.3, 1200, 3.2), drained: true, notPrinted: ['fiber'], red: ['sodium'],
    ingHe: 'זיתים (49%), מים, מלח, חומצת מאכל (חומצה אצטית, חומצה ציטרית), תבלינים.', ingEn: 'Olives (49%), water, salt, acidity regulators (acetic acid, citric acid), spices.', adds: ['E260', 'E330'], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Beit HaShita "זיתים ירוקים שלמים בינוניים" Whole medium green olives, 560 g, drained 340 g (label frame 16, list frame 26).
    id: 'beithashita-olives', ing: 'olives', brand: 'beithashita', he: 'זיתים ירוקים שלמים', en: 'Whole green olives', size: '560 g', code: '7290113192324',
    n: N(174, 1.3, 4, 0, 17, 4, 1200, 3.2), drained: true, notPrinted: ['fiber'], red: ['sodium'],
    ingHe: 'זיתים, מים, מלח, חומצת מאכל (חומצה אצטית), מיצוי פלפל אדום חריף, מיצוי שום.', ingEn: 'Olives, water, salt, acidity regulator (acetic acid), hot red pepper extract, garlic extract.', adds: ['E260'], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Pri-Nir "זיתים ירוקים נטולי גלעין" Pitted green olives, 560 g, drained 275 g (label frame 31).
    id: 'prinir-olives', ing: 'olives', brand: 'prinir', he: 'זיתים ירוקים נטולי גלעין', en: 'Pitted green olives', size: '560 g', code: '7290013284112',
    n: N(162, 1.3, 4.2, 0, 15.5, 3.5, 1100, 3.2), drained: true, notPrinted: ['fiber'], red: ['sodium'],
    ingHe: 'זיתים, מים, מלח שולחן, מווסת חומציות (חומצה אצטית), תבלינים.', ingEn: 'Olives, water, table salt, acidity regulator (acetic acid), spices.', adds: ['E260'], checked: '2026-12-16', photos: 'gs1',
  },
  // ---- canola oil (refined, 1 L bottles). Labels per 100 ml as printed (GS1 pack photos;
  //      `perMl` 0.915 like olive oil: canola at 20 °C is 0.914-0.92 g/ml); no fiber line.
  {
    // Milomor (Shemen Industries, Haifa; "תוצרת ישראל") "שמן קנולה מזוכך" 1 L (label frame 1):
    // no sugars line; cholesterol "less than 2.5". Only canola oil.
    id: 'milomor-canola', ing: 'canola-oil', brand: 'milomor', he: 'שמן קנולה מזוכך', en: 'Refined canola oil', size: '1 L', code: '7290002374312',
    n: N(828, 0, 0, 0, 92, 6, 0, 0), perMl: 0.915, notPrinted: ['sugars', 'fiber'], red: [],
    ingHe: 'שמן קנולה מזוכך.', ingEn: 'Refined canola oil.', adds: [], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Etz HaZait "קנולה מועשר בויטמין E" 1 L (label frame 31): vitamin E 30 mg (from soy).
    id: 'etzhazait-canola', ing: 'canola-oil', brand: 'etzhazait', he: 'שמן קנולה מזוכך מועשר בויטמין E', en: 'Refined canola oil with vitamin E', size: '1 L', code: '7290002692393',
    n: N(828, 0, 0, 0, 92, 6, 0, 0), perMl: 0.915, notPrinted: ['fiber'], red: [],
    ingHe: 'שמן קנולה מזוכך, ויטמין E (ממקור סויה).', ingEn: 'Refined canola oil, vitamin E (from soy).', adds: [], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Willi-Food "קנולה" 1 L, made in Ukraine (Delta Wilmar) (label frame 21): sat fat 7, trans fat 1.4.
    id: 'willifood-canola', ing: 'canola-oil', brand: 'willifood', he: 'שמן קנולה מזוכך', en: 'Refined canola oil', size: '1 L', code: '7290010259977',
    n: N(824, 0, 0, 0, 91.6, 7, 0, 0), perMl: 0.915, notPrinted: ['fiber'], red: [],
    ingHe: 'שמן לפתית מזוכך (קנולה).', ingEn: 'Refined rapeseed (canola) oil.', adds: [], checked: '2026-12-16', photos: 'gs1',
  },
  // ---- Dijon mustard (smooth, glass jars, all made in France). Labels per 100 g as printed (GS1
  //      pack photos); every front carries the red "high sodium" label. Master Chef (7290105439581)
  //      is NOT used: its label prints fiber 13 g and sugars 5.9 of 6 g carbs, impossible from 30%
  //      mustard seeds (~12 g fiber per 100 g seeds -> ~3.7 g; the other three print 3.8-4.4).
  {
    // Reine de Dijon "Moutarde de Dijon" 370 g (label + list frame 28). Imported by Diplomat.
    id: 'reine-mustard', ing: 'mustard', brand: 'reinededijon', he: 'חרדל דיז׳ון', en: 'Dijon mustard', size: '370 g', code: '7290003054657',
    n: N(150, 7.2, 1.8, 1.8, 11, 0.8, 2400, 4.4), red: ['sodium'],
    ingHe: 'מים, זרעי חרדל 29%, חומץ, מלח, חומצה ציטרית, חומר משמר, סולפית E224.', ingEn: 'Water, mustard seeds 29%, vinegar, salt, citric acid, preservative: sulfite E224.', adds: ['E330', 'E224'], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Maille "L'Originale, moutarde fine de Dijon" 360 g (label frame 18, list frame 24). Imported by Sides.
    id: 'maille-mustard', ing: 'mustard', brand: 'maille', he: 'חרדל דיז׳ון', en: 'Dijon mustard', size: '360 g', code: '8720182556738',
    n: N(143, 7.6, 2.6, 2, 10, 0.7, 2000, 3.8), red: ['sodium'],
    ingHe: 'מים, זרעי חרדל (26%), חומץ, מלח, חומצה (חומצת לימון), חומר משמר [E224 (סולפיט)].', ingEn: 'Water, mustard seeds (26%), vinegar, salt, acid (citric acid), preservative [E224 (sulfite)].', adds: ['E330', 'E224'], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Hellmann's "Dijon" 350 g (Unilever; label frame 11, list frame 28): no fiber line. Its list says
    // "antioxidant (sulfite)" without a number: every sulfite (E220-E228) is a preservative by law.
    // `n` keeps the MoH mustard's fiber 5.2 for comparison only.
    id: 'hellmanns-mustard', ing: 'mustard', brand: 'hellmanns', he: 'חרדל דיז׳ון', en: 'Dijon mustard', size: '350 g', code: '7290112490582',
    n: N(140, 7.6, 4.4, 2.2, 10.2, 0.8, 2400, 5.2), notPrinted: ['fiber'], red: ['sodium'],
    ingHe: 'מים, זרעי חרדל (29.7%), חומץ, מלח, חומצת מאכל (חומצת לימון), מעכב חמצון (סולפיט).', ingEn: 'Water, mustard seeds (29.7%), vinegar, salt, food acid (citric acid), antioxidant (sulfite).', adds: ['E330', 'sulfite'], checked: '2026-12-16', photos: 'gs1',
  },
  // ---- light mayonnaise ("reduced calorie spread"). Labels per 100 g as printed (GS1 pack photos).
  {
    // Hellmann's LIGHT 424 g (Unilever; label frame 26, list frame 13): the Ministry of Health light
    // mayonnaise entry is this one (238 kcal). Red sodium label on the front; no fiber line.
    id: 'hellmanns-mayo-light', ing: 'mayo-light', brand: 'hellmanns', he: 'מיונז לייט', en: 'Light mayonnaise', size: '424 g', code: '7290000120874',
    n: N(240, 0, 8.3, 3.4, 23, 3.5, 740, 0), notPrinted: ['fiber'], red: ['sodium'],
    ingHe: 'מים, שמן צמחי, עמילן מעובד (E1442), סוכר, חומץ, מלח, חלמון ביצה (1.3%), חלבון ביצה (0.6%), מיץ לימון מרוכז, חומר משמר (E200), חומרי טעם וריח, מעכבי חמצון (E385, אלפא-טוקופרול).',
    ingEn: 'Water, vegetable oil, modified starch (E1442), sugar, vinegar, salt, egg yolk (1.3%), egg white (0.6%), lemon juice concentrate, preservative (E200), flavourings, antioxidants (E385, alpha-tocopherol).',
    adds: ['E1442', 'E200', 'flavor', 'E385', 'E307'], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Master Chef "ממרח מופחת קלוריות" (cream with a mayonnaise taste, light) 522 g, made in Holland
    // (label + list frame 26): no fiber line; no red label (sugars 9.5 is not ABOVE 10).
    id: 'masterchef-mayo-light', ing: 'mayo-light', brand: 'masterchef', he: 'ממרח מיונז לייט', en: 'Light mayonnaise spread', size: '522 g', code: '7290105439505',
    n: N(286, 0.5, 14, 9.5, 25, 1.8, 391, 0), notPrinted: ['fiber'], red: [],
    ingHe: 'מים, שמן קנולה מזוכך, סירופ גלוקוז-פרוקטוז, חומץ, סוכר לבן, עמילן תירס, עמילן חיטה (מכיל גלוטן), ביצה וחלמון ביצה, מלח שולחן, מחזק טעם (אשלגן כלוריד), תבלין (זרעי חרדל טחונים), עמילן מעובד (E1422), מסמיכים (גואר גאם, קסנטן גאם), חומצה (חומצה ציטרית), משמר (E202), חומר טעם וריח, צבע מאכל (בטא קרוטן), מעכב חמצון (E385).',
    ingEn: 'Water, refined canola oil, glucose-fructose syrup, vinegar, white sugar, corn starch, wheat starch (gluten), egg and egg yolk, table salt, flavour enhancer (potassium chloride), spice (ground mustard seeds), modified starch (E1422), thickeners (guar gum, xanthan gum), acid (citric acid), preservative (E202), flavouring, colour (beta-carotene), antioxidant (E385).',
    adds: ['E508', 'E1422', 'E412', 'E415', 'E330', 'E202', 'flavor', 'E160a', 'E385'], checked: '2026-12-16', photos: 'gs1',
  },
  // ---- breadcrumbs. Labels per 100 g as printed (GS1 pack photos); no red labels.
  {
    // Osem "פירורית" 350 g (label frame 18, list frames 26 + 31): the Ministry of Health breadcrumbs
    // entry is Osem's. No sat-fat or fiber line (`n` keeps the MoH 0.2 / 5.8 for comparison only).
    id: 'osem-breadcrumbs', ing: 'breadcrumbs', brand: 'osem', he: 'פירורי לחם', en: 'Breadcrumbs', size: '350 g', code: '7290100680728',
    n: N(372, 12, 77, 4.3, 1.8, 0.2, 210, 5.8), notPrinted: ['satFat', 'fiber'], red: [],
    ingHe: 'קמח חיטה (מכיל גלוטן), מלח, שמרים.', ingEn: 'Wheat flour (gluten), salt, yeast.', adds: [], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Sugat "פירורי לחם מוזהבים" 200 g (label + list frame 21): fiber 3.7 printed (counted inside carbs:
    // the energy adds up with it at 0 kcal).
    id: 'sugat-breadcrumbs', ing: 'breadcrumbs', brand: 'sugat', he: 'פירורי לחם מוזהבים', en: 'Golden breadcrumbs', size: '200 g', code: '7290100700075',
    n: N(384, 10.3, 79.2, 4.2, 2.9, 1.1, 390, 3.7), red: [],
    ingHe: 'קמח חיטה לבן (מכיל גלוטן), שמן דקלים מזוכך, שמרים, מלח שולחן, מים, צבע מאכל (תמצית פפריקה).',
    ingEn: 'White wheat flour (gluten), refined palm oil, yeast, table salt, water, colour (paprika extract).', adds: ['E160c'], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Master Chef "פירורי לחם מוזהבים" 320 g (made by Mana; label + list frame 21): no sat-fat or fiber line.
    id: 'masterchef-breadcrumbs', ing: 'breadcrumbs', brand: 'masterchef', he: 'פירורי לחם מוזהבים', en: 'Golden breadcrumbs', size: '320 g', code: '7290013358356',
    n: N(350, 10, 74, 4, 1.4, 0.2, 260, 5.8), notPrinted: ['satFat', 'fiber'], red: [],
    ingHe: 'קמח חיטה (מכיל גלוטן), שמרים, מלח שולחן, שמן צמחי מזוכך, צבע מאכל (מיצוי פפריקה).',
    ingEn: 'Wheat flour (gluten), yeast, table salt, refined vegetable oil, colour (paprika extract).', adds: ['E160c'], checked: '2026-12-16', photos: 'gs1',
  },
  // BUTTER (Dec 16, GS1 photos on Victory; per 100 g as printed, no fiber line on any pack).
  {
    // Tnuva "חמאה" 200 g (label frame 11, upside down): the closest to the Ministry of Health butter
    // (717 kcal, sat fat 51.4). Red sat-fat label on the front.
    id: 'tnuva-butter', ing: 'butter', brand: 'tnuva', he: 'חמאה', en: 'Butter', size: '200 g', code: '7290116932033',
    n: N(734, 0.5, 0.8, 0.8, 81, 52.7, 8, 0), notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'שמנת מפוסטרת (חלב).', ingEn: 'Pasteurised cream (milk).', adds: [], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Euro "חמאה משמנת מפוסטרת" 200 g, made in Belgium (label frame 21, upside down). Red sat-fat label on the front.
    id: 'euro-butter', ing: 'butter', brand: 'euro', he: 'חמאה בלגית', en: 'Belgian butter', size: '200 g', code: '7290015039130',
    n: N(748, 1, 0.5, 0.5, 82, 60, 0, 0), notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'שמנת מפוסטרת, תרבית לקטית.', ingEn: 'Pasteurised cream, lactic culture.', adds: [], checked: '2026-12-16', photos: 'gs1',
  },
  {
    // Valio unsalted butter 200 g, made in Finland (imported by Gold Frost; label frame 21): no sugars or
    // fiber line; no red label anywhere on the pack (the red oval on the back is the importer's logo).
    id: 'valio-butter', ing: 'butter', brand: 'valio', he: 'חמאה ללא תוספת מלח', en: 'Unsalted butter', size: '200 g', code: '7290008175173',
    n: N(731, 0.6, 0.8, 0.1, 82, 48, 8, 0), notPrinted: ['sugars', 'fiber'], red: [],
    ingHe: 'שמנת מפוסטרת, תרבית לקטית.', ingEn: 'Pasteurised cream, lactic culture.', adds: [], checked: '2026-12-16', photos: 'gs1',
  },
  // QUINOA (Dec 17, GS1 photos; per 100 g dry, neither prints a sugars line).
  {
    // HaNamal "קינואה יבשה" 500 g (Hebrew label frame 11; the English panel on the back says sat fat 1:
    // the Israeli label, 0.7, is used). Fiber listed outside the carbs (counts 2 kcal). Closest to the MoH quinoa.
    id: 'hanamal-quinoa', ing: 'quinoa', brand: 'hanamal', he: 'קינואה יבשה', en: 'Dried quinoa', size: '500 g', code: '0835811008743',
    n: N(380, 14, 64, 0, 6, 0.7, 5, 7), notPrinted: ['sugars'], red: [],
    ingHe: 'קינואה יבשה.', ingEn: 'Dried quinoa.', adds: [], checked: '2026-12-17', photos: 'gs1',
  },
  {
    // Sugat "קינואה" 500 g (label frame 11): carbs 70.3 "of which" fiber 8.3 (fiber inside the carbs, 0 kcal).
    id: 'sugat-quinoa', ing: 'quinoa', brand: 'sugat', he: 'קינואה', en: 'Quinoa', size: '500 g', code: '7290100700273',
    n: N(352, 11.5, 70.3, 0, 6.4, 0.8, 0, 8.3), notPrinted: ['sugars'], red: [],
    ingHe: 'קינואה.', ingEn: 'Quinoa.', adds: [], checked: '2026-12-17', photos: 'gs1',
  },
  // COCONUT CREAM (Dec 17, GS1 photos; every label is per 100 ml, none prints a fiber line: `n` keeps
  // the MoH coconut milk's 2.2 for comparison only). perMl 1.0: worked out from the parts (water 1.0,
  // coconut fat 0.92, solids ~1.5 g/ml) for both 9% and 18% fat; the MoH cup of coconut milk is 240 g.
  // Red sat-fat label on all three fronts.
  {
    // Master Chef "קרם קוקוס 17-18% שומן" 250 ml carton (Thai Coconut, marketed by Mana; label frame 6):
    // coconut extract (75%) and water only, "ללא חומרים משמרים". Closest to the MoH coconut milk (230).
    id: 'masterchef-coconut', ing: 'coconut-milk', brand: 'masterchef', he: 'קרם קוקוס 17-18% שומן', en: 'Coconut cream 17-18% fat', size: '250 ml', code: '7290117381199',
    n: N(177, 1.8, 3, 1.8, 17.5, 15, 17, 2.2), perMl: 1, notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'מיצוי קוקוס (75%), מים.', ingEn: 'Coconut extract (75%), water.', adds: [], checked: '2026-12-17', photos: 'gs1',
  },
  {
    // Taste of Asia "קרם קוקוס" 400 ml can (Asiatic Agro, Thailand; label frame 21, list frame 13).
    id: 'tasteofasia-coconut', ing: 'coconut-milk', brand: 'tasteofasia', he: 'קרם קוקוס', en: 'Coconut cream', size: '400 ml', code: '7290012911477',
    n: N(174, 0, 2.9, 1, 18, 15, 17.7, 2.2), perMl: 1, notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'תמצית אגוזי קוקוס 68%, מים, מייצב: גואר גאם (E412), מתחלב: פוליאוקסיאתילן סורביטן מונוסטאראט (E435), חומר משמר סולפיט (E223).',
    ingEn: 'Coconut extract 68%, water, stabiliser: guar gum (E412), emulsifier: polysorbate 60 (E435), preservative sulfite (E223).',
    adds: ['E412', 'E435', 'E223'], checked: '2026-12-17', photos: 'gs1',
  },
  {
    // Master Chef "קרם קוקוס לייט" 400 ml can (Thai Coconut; label frame 21): "reduced fat and calories",
    // 8.9% fat. Its list says "preservative (sulfite)" without a number.
    id: 'masterchef-coconut-light', ing: 'coconut-milk', brand: 'masterchef', he: 'קרם קוקוס לייט', en: 'Light coconut cream', size: '400 ml', code: '7290114604925',
    n: N(86, 0, 1.1, 0, 8.9, 6.9, 18, 2.2), perMl: 1, notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'תמצית קוקוס (55%) (קוקוס 75%, מים), מים, מייצבים (גואר גם, קרגינן, קרבוקסי מתיל צלולוזה, קסנטן גם), מתחלב 435, מסמיך (חרובים גם), משמר (סולפיט).',
    ingEn: 'Coconut extract (55%) (coconut 75%, water), water, stabilisers (guar gum, carrageenan, carboxymethyl cellulose, xanthan gum), emulsifier 435, thickener (locust bean gum), preservative (sulfite).',
    adds: ['E412', 'E407', 'E466', 'E415', 'E435', 'E410', 'sulfite'], checked: '2026-12-17', photos: 'gs1',
  },
  // MARGARINE (parve bricks for baking and cooking; Dec 22, GS1 photos; per 100 g as printed, no fiber line).
  {
    // Blue Band "מחמאה" 200 g (Upfield, made by Unilever Israel; label frame 21): the Ministry of Health
    // margarine entry is this line (an older 60% fat tub). Red sat-fat label on the front.
    id: 'blueband-mahmaa', ing: 'margarine', brand: 'blueband', he: 'מחמאה – מרגרינה בטעם חמאה', en: "Mahma'a butter-flavoured margarine", size: '200 g', code: '8719200998018',
    n: N(720, 0, 0, 0, 80, 35.5, 76, 0), notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'שמנים צמחיים ושמנים צמחיים מוקשים, מים, מלח, מתחלבים (לציטין סויה, E435, E471), חומרי טעם וריח, חומצת מאכל (חומצת לימון).',
    ingEn: 'Vegetable oils and hardened vegetable oils, water, salt, emulsifiers (soy lecithin, E435, E471), flavourings, food acid (citric acid).',
    adds: ['E322', 'E435', 'E471', 'flavor', 'E330'], checked: '2026-12-22', photos: 'gs1',
  },
  {
    // Mazola "מרגרינה בטעם טבעי ללא תוספת מלח לאפייה ובישול" 200 g (Upfield; label frame 21): 28.6% canola oil,
    // trans fat 0.7 printed (not scored). Red sat-fat label on the front.
    id: 'mazola-margarine', ing: 'margarine', brand: 'mazola', he: 'מרגרינה בטעם טבעי ללא תוספת מלח', en: 'Natural-taste margarine, no added salt', size: '200 g', code: '8719200998094',
    n: N(720, 0, 0, 0, 80, 30.8, 11, 0), notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'שמנים צמחיים, שמן קנולה (28.6%), מים, מתחלבים (לציטין סויה, E471, E435), חומצת מאכל (חומצת לימון), חומרי טעם וריח.',
    ingEn: 'Vegetable oils, canola oil (28.6%), water, emulsifiers (soy lecithin, E471, E435), food acid (citric acid), flavourings.',
    adds: ['E322', 'E471', 'E435', 'E330', 'flavor'], checked: '2026-12-22', photos: 'gs1',
  },
  {
    // Shimrit "מרגרינה בטעם חמאה לאפייה ובישול" 200 g (made in Denmark for Paka; label frame 21): no sugars or
    // fiber line; "ללא שומן מוקשה", "ללא חומרים משמרים". No red label anywhere on the pack (all 40 frames).
    id: 'shimrit-margarine', ing: 'margarine', brand: 'shimrit', he: 'מרגרינה בטעם חמאה', en: 'Butter-flavoured margarine', size: '200 g', code: '7290000453897',
    n: N(720, 0, 0, 0, 80, 36, 80, 0), notPrinted: ['sugars', 'fiber'], red: [],
    ingHe: 'שמנים צמחיים, שמן קנולה (34%) מזוכך, מים, מתחלבים (E322, E471), מלח, חומצת מאכל (חומצת לימון), חומרי טעם וריח.',
    ingEn: 'Vegetable oils, refined canola oil (34%), water, emulsifiers (E322, E471), salt, food acid (citric acid), flavourings.',
    adds: ['E322', 'E471', 'E330', 'flavor'], checked: '2026-12-22', photos: 'gs1',
  },
  // ── Soy drink (labels per 100 ml; a soy drink weighs about 1.03 g/ml, like milk). Calcium carbonate is
  // listed as a nutrient ("תוסף תזונה" / calcium), not counted as an additive. Tnuva's GO is a protein
  // drink (13 g protein), not a plain soy drink: not added.
  {
    // Tnuva "Alternative" soy drink 1 L (label frame 31).
    id: 'alternative-soy', ing: 'soy-drink', brand: 'tnuva', he: 'אלטרנטיב – משקה סויה', en: 'Alternative soy drink', size: '1 L', code: '7290004125578',
    n: N(46, 3.3, 4, 3.8, 1.6, 0.3, 50, 1), perMl: 1.03, red: [],
    ingHe: 'מיצוי פולי סויה (94%) (מים, פולי סויה 6.4%), סוכר, תוסף תזונה: סידן קרבונט, מווסתי חומציות (E500, E452, E450), חומרי טעם, מלח, מייצב: ג׳לאן גאם, ויטמינים B2, B12, D.',
    ingEn: 'Soybean extract (94%) (water, soybeans 6.4%), sugar, nutrient: calcium carbonate, acidity regulators (E500, E452, E450), flavourings, salt, stabiliser: gellan gum, vitamins B2, B12, D.',
    adds: ['E500', 'E452', 'E450', 'flavor', 'E418'], checked: '2026-12-22', photos: 'gs1',
  },
  {
    // Tnuva "Alternative SIMPLE" soy drink, no sugars, 1 L (label frame 31): water, soybeans, salt.
    id: 'alternative-simple-soy', ing: 'soy-drink', brand: 'tnuva', he: 'אלטרנטיב SIMPLE – משקה סויה ללא סוכרים', en: 'Alternative Simple soy drink, no sugars', size: '1 L', code: '7290116936116',
    n: N(32, 3.3, 0.5, 0, 1.7, 0.3, 30, 0.5), perMl: 1.03, red: [],
    ingHe: 'מיצוי פולי סויה (מים, פולי סויה 6.4%), מלח.',
    ingEn: 'Soybean extract (water, soybeans 6.4%), salt.',
    adds: [], checked: '2026-12-22', photos: 'gs1',
  },
  {
    // Alpro "Barista" soy drink, chilled, 1 L (label frame 21). No fiber line although inulin is listed.
    id: 'alpro-barista-soy', ing: 'soy-drink', brand: 'alpro', he: 'משקה סויה בריסטה', en: 'Barista soy drink', size: '1 L', code: '7290119385607',
    n: N(46, 3.3, 2.7, 2.5, 2.1, 0.2, 43, 0), perMl: 1.03, notPrinted: ['fiber'], red: [],
    ingHe: 'מיצוי סויה (מים, פולי סויה קלופים (8.3%)), סוכר לבן, סיבים תזונתיים (אינולין), סידן (קלציום קרבונט), מווסת חומציות (דיפוטסיום פוספט), מלח, חומרי טעם וריח, מייצב (ג׳לן גאם), ויטמינים (B2, D2, B12).',
    ingEn: 'Soy base (water, hulled soybeans (8.3%)), sugar, dietary fibre (inulin), calcium (calcium carbonate), acidity regulator (dipotassium phosphate), salt, flavourings, stabiliser (gellan gum), vitamins (B2, D2, B12).',
    adds: ['E340', 'flavor', 'E418'], checked: '2026-12-22', photos: 'gs1',
  },
  // ── Parmesan (per 100 g). All three carry the red sat-fat + sodium labels on the front.
  {
    // Euro "Parmigiano Reggiano" 150 g (made by Zanetti, Italy; label sticker frame 21): milk, salt, rennet.
    id: 'euro-parmigiano', ing: 'parmesan', brand: 'euro', he: 'פרמג׳אנו רג׳אנו – גבינה קשה 30%', en: 'Parmigiano Reggiano, hard cheese 30%', size: '150 g', code: '7290108506709',
    n: N(402, 32, 0, 0, 30, 20, 650, 0), notPrinted: ['fiber'], red: ['satFat', 'sodium'],
    ingHe: 'חלב פרה, מלח, מקריש.',
    ingEn: 'Cow’s milk, salt, rennet.',
    adds: [], checked: '2026-12-22', photos: 'gs1',
  },
  {
    // Tnuva "השף הלבן" Geva parmesan flakes 100 g (Israeli hard cheese, grated; label frame 21).
    id: 'tnuva-geva-parmesan', ing: 'parmesan', brand: 'tnuva', he: 'פתיתי גבע פרמזן – גבינה קשה מגוררת 23%', en: 'Geva parmesan flakes, grated hard cheese 23%', size: '100 g', code: '7290004122119',
    n: N(335, 32, 0, 0, 23, 15, 1020, 0), notPrinted: ['fiber'], red: ['satFat', 'sodium'],
    ingHe: 'חלב בקר, מלח, מונע התגבשות (תאית), חומרים משמרים (E202, E235, E252).',
    ingEn: 'Cow’s milk, salt, anti-caking agent (cellulose), preservatives (E202, E235, E252).',
    adds: ['E460', 'E202', 'E235', 'E252'], checked: '2026-12-22', photos: 'gs1',
  },
  {
    // Zanelli "פרמז׳נו" 200 g (made by Zanetti, Italy; label on the front). Printed under the table:
    // "רכיבי חלב ושומן צמחי" = a cheese made with vegetable fat (8% olive oil), not a real Parmesan.
    id: 'zanelli-parmesano', ing: 'parmesan', brand: 'zanelli', he: 'פרמז׳נו – רכיבי חלב ושומן צמחי', en: 'Parmesano (milk and vegetable fat)', size: '200 g', code: '7290001482094',
    n: N(393, 32, 0, 0, 29, 19, 600, 0), notPrinted: ['fiber'], red: ['satFat', 'sodium'],
    ingHe: 'חלב פרה מפוסטר, שמן זית 8%, מלח, מקריש.',
    ingEn: 'Pasteurised cow’s milk, olive oil 8%, salt, rennet.',
    adds: [], checked: '2026-12-22', photos: 'gs1',
  },
  // ── Puff pastry, parve, frozen 1 kg (per 100 g). Red sat-fat label on both fronts; no fiber line.
  {
    // Yinon "בצק עלים מרודד" 1 kg (label frames 16-21; Victory's typed sat fat 16.4 is not on the pack: 11.9).
    id: 'yinon-puff', ing: 'puff-pastry', brand: 'yinon', he: 'בצק עלים מרודד', en: 'Rolled puff pastry', size: '1 kg', code: '7290002735007',
    n: N(392, 4.9, 35.4, 1.8, 25.7, 11.9, 379, 0), notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'קמח חיטה לבן, מרגרינה (תערובת שמנים ושומנים צמחיים, מים, מתחלבים (E471, E322 לציטין סויה), מלח, סוכר, מווסת חומציות (E330), חומר משמר (E202)), מים, שמן סויה, סוכר, חומץ 5%, מלח, חומר תפיחה (אבקת אפייה (סודיום ביקרבונט, פירופוספט)), קלציום קרבונט (E170), חומר טיפול בקמח (E920).',
    ingEn: 'White wheat flour, margarine (vegetable oils and fats, water, emulsifiers (E471, E322 soy lecithin), salt, sugar, acidity regulator (E330), preservative (E202)), water, soy oil, sugar, vinegar 5%, salt, raising agent (baking powder (sodium bicarbonate, pyrophosphate)), calcium carbonate (E170), flour treatment agent (E920).',
    adds: ['E471', 'E322', 'E330', 'E202', 'E500', 'E450', 'E170', 'E920'], checked: '2026-12-22', photos: 'gs1',
  },
  {
    // Maadanot "בצק עלים מרודד" 1 kg (label on the back; its top rows read on frame 27).
    id: 'maadanot-puff', ing: 'puff-pastry', brand: 'maadanot', he: 'בצק עלים מרודד', en: 'Rolled puff pastry', size: '1 kg', code: '7290000238029',
    n: N(364, 6.3, 38.9, 2.3, 20.3, 10.8, 375, 0), notPrinted: ['fiber'], red: ['satFat'],
    ingHe: 'קמח חיטה, מרגרינה (מכיל חומר משמר E200), מים, סוכר, מלח, מווסת חומציות (חומצת לימון), חומר משמר (E202).',
    ingEn: 'Wheat flour, margarine (contains preservative E200), water, sugar, salt, acidity regulator (citric acid), preservative (E202).',
    adds: ['E200', 'E330', 'E202'], checked: '2026-12-22', photos: 'gs1',
  },
];

export const DEFAULT_PRODUCT: Record<string, string> = {
  cottage: 'tnuva-cottage-5',
  'white-cheese': 'tnuva-white-5',
  // Closest to the Ministry of Health labneh 5% (kcal, salt).
  labneh: 'jacobs-labneh',
  // Closest to the Ministry of Health coconut milk (230 kcal); nothing added.
  'coconut-milk': 'masterchef-coconut',
  // The Ministry of Health margarine entry is the "מחמאה" line.
  margarine: 'blueband-mahmaa',
  // The MoH soy drink is an unsweetened one (35 kcal): Alternative Simple is the closest.
  'soy-drink': 'alternative-simple-soy',
  // The MoH parmesan is Gad's grated Grana Padano: Euro is the real Parmesan of the three.
  parmesan: 'euro-parmigiano',
  // Closest to the MoH puff pastry (377 kcal, fat 24.8, sat 9.7, sodium 353).
  'puff-pastry': 'yinon-puff',
  feta: 'piraeus-feta-5',
  yogurt: 'tnuva-yogurt-3',
  milk: 'tnuva-milk-1',
  'yellow-cheese': 'gilboa-yellow-5',
  mozzarella: 'tnuva-mozzarella-22',
  tahini: 'alarz-tahini',
  silan: 'yadmordechai-silan',
  hummus: 'tzabar-hummus',
  'peanut-butter': 'skippy-pb',
  // The Ministry of Health's cornflakes entry is Telma's.
  cornflakes: 'telma-cornflakes',
  // Closest to the Ministry of Health white pita (kcal, salt).
  'pita-white': 'eichut-pita',
  // The classic Israeli flour pack; closest to the MoH white flour's protein / carbs.
  flour: 'dagan-flour',
  // Closest to the Ministry of Health tuna in water (kcal, protein, salt).
  'tuna-can': 'viliger-tuna',
  // Closest to the Ministry of Health whole wheat bread (kcal, fat, salt).
  'bread-ww': 'duet-bread-ww',
  // The one made in Israel; per 100 g its saturated fat (13 / 0.915 = 14.2) is the closest to the MoH olive oil's 13.8.
  'olive-oil': 'jahshan-olive-oil',
  // The classic Israeli long-grain ("Persian") rice; the MoH white rice is long-grain too and
  // Sugat is the closest in protein, fat and carbs (its kcal is lower: its 3 g fiber counts 0).
  rice: 'sugat-rice',
  // Closest to the Ministry of Health dry pasta (kcal, protein, fat, carbs) on every number.
  pasta: 'barilla-pasta',
  // Sold as "עגבניות מרוסקות" and closest to the MoH canned crushed tomatoes (kcal, sugars).
  'crushed-tomatoes': 'prinir-crushed',
  // Closest to the MoH whole wheat couscous in protein, carbs and fiber.
  'couscous-ww': 'mazon-couscous-ww',
  // Closest to the MoH olives (124 kcal, fat 12.1): Motola 117 / 10.
  olives: 'motola-olives',
  // Made in Israel, only canola oil (all three labels are within 1 g of the MoH canola oil).
  'canola-oil': 'milomor-canola',
  // Closest to the Ministry of Health Dijon mustard (180 kcal, fat 10.7, fiber 5.2).
  mustard: 'reine-mustard',
  // The Ministry of Health light mayonnaise is Hellmann's.
  'mayo-light': 'hellmanns-mayo-light',
  // The Ministry of Health breadcrumbs entry is Osem's.
  breadcrumbs: 'osem-breadcrumbs',
  // Closest to the Ministry of Health butter (kcal, sat fat, salt).
  butter: 'tnuva-butter',
  // Closest to the Ministry of Health quinoa (fiber, sat fat, salt).
  quinoa: 'hanamal-quinoa',
};

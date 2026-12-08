// What a food's NAME says: meat, dairy, parve. Used by the Kitchen's kosher
// clock (foodKosher) and the automatic food tags (dairy, red meat).
//
// Words are matched whole. A Hebrew word may carry one or two prefix letters
// (ב ו ה ש מ: "בחלב" = with milk, "ועוף" = and chicken) but not ל ("for":
// "תבלין לעוף", "בצק לפיצה") or כ ("as / like": "כקציצה"), and must end there:
// "בקרם" (in cream) is not "בקר" (beef), "חלבון" (protein) is not "חלב"
// (milk), "חלבה" is halva, "שוקולד" is not "שוקו". Phrases that only look
// like meat or dairy are taken out first ("שניצל תירס", "המבורגר צמחי",
// "בטעם עוף", "סירופ כבד" = heavy syrup, "חלב סויה", "חמאת בוטנים",
// "גבינת כבשים" = sheep's cheese). Checked against every built-in food name
// (MoH + Open Food Facts Israel).

const he = (w: string) => String.raw`(?<![א-ת])[בוהשמ]{0,2}(?:${w})(?![א-ת])`;
const en = (w: string) => String.raw`\b(?:${w})\b`;
const one = (...p: string[]) => new RegExp(p.join('|'), 'i');
const every = (...p: string[]) => new RegExp(p.join('|'), 'gi');

// ---- meat
/** Usually meat, but also made of fish, vegetables, legumes or plants ("קציצות דגים"). */
const SHAPED_HE = String.raw`(?:שניצל|קציצ|המבורגר|בורגר|קבב|סטייק|נאגטס|שווארמ)[א-ת]*|קובה|קובות`;
const MEAT_HE = String.raw`בשר|בשרי|בשרית|בשריים|בשריות|עוף|עופות|הודו|פרגית|פרגיות|בקר|כבש|טלה|כבד|כבדים|כבדי|אנטריקוט|פסטרמה|סלמי|קבנוס|מרגז|אסאדו|גולאש|בולונז|חזיר|ברווז|אווז|צ['׳]?יקן|צ['׳]?יזבורגר|נקניק[א-ת]*|מעורב ירושלמי|${SHAPED_HE}`;
const SHAPED_EN = String.raw`steaks?|schnitzels?|(?:ham|cheese)?burgers?|meatballs?|nuggets?|patty|patties|kebabs?|kababs?|shawarma|kubbeh|kibbeh`;
const MEAT_EN = String.raw`chicken|beef|turkey|meats?|sausages?|salami|pastrami|lamb|veal|pork|ham|bacon|duck|goose|brisket|pepperoni|chorizo|goulash|bolognese|frankfurters?|hot ?dogs?|${SHAPED_EN}`;
const PLANT_HE = String.raw`סויה|צמחי[א-ת]*|צמחוני[א-ת]*|טבעוני[א-ת]*|מן הצומח|סייטן|טופו|טמפה`;
const NOT_MEAT_HE = String.raw`${PLANT_HE}|דג[א-ת]*|טונה|סלמון|אמנון|נסיכת|בקלה|מוסר|לברק|דניס|בורי|סרדינ[א-ת]*|ירק[א-ת]*|תירס|טירס|עדשים|חומוס|פלאפל|תפו["״]?א|תפוחי|ברוקולי|כרובית|כרוב|כרישה|תרד|חציל[א-ת]*|פטרי[א-ת]*|קינואה|בטטה|גזר|דלעת|סלק|קישוא[א-ת]*|ביצ[א-ת]*|גבינ[א-ת]*|שעועית|אפונה|כוסמת|אורז`;
const PLANT_EN = String.raw`soy|soya|tofu|seitan|tempeh|veggie|vegan|vegetarian|plant[- ]based|meatless|meat[- ]free|beyond|impossible`;
const NOT_MEAT_EN = String.raw`${PLANT_EN}|veg|vegetables?|fish|tuna|salmon|cod|hake|tilapia|sardines?|corn|lentils?|chickpeas?|falafel|potato(?:es)?|broccoli|cauliflower|cabbage|leeks?|spinach|eggplant|aubergine|mushrooms?|portobello|quinoa|beans?|peas?|zucchini|squash|pumpkin|beets?|carrots?|cheese|semolina|bulgur|rice|oats?|matz[ao]h?|bread`;
/** A word between "שניצל" and what it is made of ("המבורגר מק דג", "שניצל לקט ירקות"), never "עם" or a meat word. */
const SKIP_HE = String.raw`(?:\s+(?!(?:עם|ועם|בתוספת|ליד|או)(?![א-ת]))(?![בוהשמ]{0,2}(?:${MEAT_HE})(?![א-ת]))[^\s,]+){0,2}`;
const SKIP_EN = String.raw`(?:[\s,]+(?!(?:and|with|&)\b)(?!(?:${MEAT_EN})\b)[a-z'-]+){0,2}`;

/** Never meat, whatever else the name says (vegetarian brands; Israeli crisps are flavoured only). */
const NOT_MEAT = one(String.raw`פרווה|parve|pareve|טבעונ|צמחונ|טבעול|tivall|טבע דלי|teva deli|redefine meat|vgarden|סייטן|seitan|טמפה|tempeh|\bvegan|\bvegetarian|plant[- ]?based|\bmeatless|meat[- ]free|ללא בשר|מן הצומח|תחליף\s+(?:בשר|עוף)|meat\s+(?:substitute|alternative|analogue)|\blay'?s\b|\bcrisps\b|תפוצ['׳]?יפס|ביסלי|bissli|doritos|דוריטוס|pringles|פרינגלס`);
const MEAT_LOOKALIKE = every(
  String.raw`\([^)]*\)`, // notes in brackets: "חלב קוקוס (נוזל המופק מטחינת הבשר ...)"
  he(String.raw`(?:${MEAT_HE})\s+(?:של\s+)?ה?(?:${PLANT_HE})`), // "בשר סויה", "המבורגר צמחי"
  he(String.raw`(?:${SHAPED_HE})${SKIP_HE}\s+(?:של\s+)?ה?(?:${NOT_MEAT_HE})`), // "קציצות דגים", "שניצל תירס", "סטייק טונה"
  he(String.raw`(?:בטעם|בסגנון|כמו|דמוי)\s+ה?(?:${MEAT_HE}|גריל|ברביקיו)(?:\s*/\s*[א-ת]+)*`), // "מרק בטעם עוף", "בסגנון סלמי"
  he(String.raw`(?:תבלין|תבלינים|תיבול|ציפוי|פירורי לחם|פירורי|מרינדה|מרינדת|לחמני[א-ת]*|רוטב)\s+(?:${MEAT_HE})`), // "תבלין עוף", "לחמניות המבורגר", "רוטב סטייק"
  he(String.raw`אגוז[א-ת]*\s+הודו|מהודו`), // coconut; "from India"
  he(String.raw`קוקוס[\s,]+ה?בשר|בשר\s+ה?קוקוס`), // coconut flesh
  he(String.raw`(?:סירופ|רוטב)\s+כבד`), // heavy syrup
  he(String.raw`כבד[א-ת]*[\s,]+(?:של\s+)?(?:דג[א-ת]*|בקלה|קוד|שיבוט)`), // fish liver
  he(String.raw`ביצ[א-ת]*[\s,]+(?:של\s+)?(?:תרנגול[א-ת]*\s+)?(?:הודו|אווז|ברווז)`), // turkey / goose eggs
  he(String.raw`(?:חלב|גבינ[א-ת]*|יוגורט|לבנה|לאבנה|פטה|חמא[הת]|שמנת|קפיר|לבן)[\s,]+(?:(?:עיזים|עזים|פרה)\s+(?:או\s+)?)?ו?(?:כבש|כבשים|כבשה|עיזים|עזים|בקר|פרה|פרות)`), // sheep's / cow's milk
  en(String.raw`(?:${PLANT_EN})\s*-?\s*(?:${MEAT_EN})`), // "soy chicken", "veggie burger"
  en(String.raw`(?:${NOT_MEAT_EN})${SKIP_EN}[\s,]+(?:${SHAPED_EN})`), // "fish patties", "Fish, hake, patties", "tuna steak"
  en(String.raw`(?:[a-z]+\s*/\s*)*(?:chicken|beef|meat|turkey|bacon|bbq|barbecue|smoky|butter)(?:\s*/\s*[a-z]+)*\s*-?\s*flavou?r(?:ed|s)?`),
  en(String.raw`(?:chicken|meat|beef|steak|turkey|poultry|burgers?|hamburgers?|schnitzels?|hot ?dogs?)\s+(?:seasoning|spices?|rub|coating|marinade|buns?|rolls?)|steak\s+sauce`),
  en(String.raw`(?:buns?|rolls?|bread)[\s,]+(?:for\s+)?(?:hamburgers?|burgers?|hot ?dogs?)`),
  en(String.raw`for\s+(?:the\s+)?(?:${MEAT_EN}|poultry)`), // "sauce for chicken", "mix for chicken"
  en(String.raw`coconut meat|cod liver|eggs?[\s,]+(?:of\s+)?(?:turkey|duck|goose)|(?:turkey|duck|goose)\s+eggs?`),
);
const MEAT = one(he(MEAT_HE), en(MEAT_EN));
const RED_MEAT = one(he(String.raw`בקר|כבש|טלה|אנטריקוט|אסאדו|סטייק[א-ת]*|המבורגר[א-ת]*|קבב[א-ת]*`), en(String.raw`beef|lamb|veal|mutton|steaks?|hamburgers?|kebabs?|brisket`));

// ---- dairy
const PLANT_MILK_HE = String.raw`סויה|שקדים|אורז|שיבולת(?:\s+שועל)?|קוקוס|אגוז[א-ת]*|כוסמין|קשיו|לוז|אפונה|בוטנים|שומשום|טחינה|גרעיני[א-ת]*|גרעינים|פיסטוק|קקאו|תמרים|טופו|שרבט|סורבה|סורבט|צמחי[א-ת]*|טבעוני[א-ת]*|אם`;
const PLANT_MILK_EN = String.raw`soy|soya|tofu|almond|rice|oat|coconut|cashew|nuts?|hazelnut|pea|plant|peanut|cocoa|cacao|apple|shea|sunflower|seed|sesame|pistachio|breast`;
/** Plant "milks", creams and butters ("חלב סויה", "שמנת צמחית", "חמאת בוטנים", "coconut milk"), breast milk. */
const PLANT_MILK = every(
  he(String.raw`(?:חלב|משקה|שוקו|יוגורט|מעדן|גבינ[א-ת]*|גליד[א-ת]*|שמנת|קצפת|חמא[הת]|מטרנה|קרם)[\s,]+(?:של\s+)?(?:${PLANT_MILK_HE})`),
  he(String.raw`(?:שקדים|סויה|שיבולת שועל|קוקוס|אגוזי לוז)\s+חלב`), // "שקדים חלב"
  en(String.raw`(?:${PLANT_MILK_EN})\s*-?\s*(?:milk|drink|yogh?urt|cheese|cream|ice ?cream|butter|creamer)s?`),
  en(String.raw`(?:soy|soya|tofu|coconut|almond|oat|cashew)\s*-?\s*(?:puddings?|desserts?)`), // not "rice pudding" (milk)
);
/** Never dairy, whatever else the name says (מחמאה = a margarine, Tofutti = a parve brand). */
const NOT_DAIRY = one(String.raw`פרווה|parve|pareve|non[- ]?dairy|dairy[- ]free|milk[- ]free|לא חלבי|ללא\s+(?:חלב|גבינ[א-ת]*|מוצרי חלב|פרמזן|חמאה|שמנת)(?![א-ת])|\b(?:without|not|no)\s+(?:(?:parmesan|added)\s+)?(?:milk|cheese|dairy|butter|cream)\b|על בסיס\s+(?:סויה|שקדים|קוקוס|שיבולת|צמחי)|טבעונ|\bvegan|plant[- ]?based|מרגרינה|מחמאה|margarine|טופוטי|tofutti|תחליף\s+(?:חלב|שמנת)|(?:milk|cream|dairy)\s+(?:substitute|alternative)`);
const DAIRY_LOOKALIKE = every(
  String.raw`(?:בטעם|בסגנון)\s+(?:חמאה|גבינ[א-ת]*\s+לבנה|שמנת)(?![א-ת])`, // butter-flavoured margarine, "cream-cheese style" soy spread
  he(String.raw`מעדן\s+(?:פרי|פירות|תפוח[א-ת]*)`), // fruit spreads and purée cups
  he(String.raw`(?:בצק|רוטב|תבלין|בסיס|קמח|מגש)\s+ה?(?:פיצה|פיצות)`), // pizza dough / sauce
  en(String.raw`butter\s+beans?|cream\s+(?:soda|of tartar|crackers?)|butter[- ]flavou?r(?:ed)?|pizza\s+(?:dough|sauce|base|crust|seasoning|flour)|(?:dough|sauce|base|crust|seasoning|flour)\s+for\s+pizza`),
);
const DAIRY = one(
  he(String.raw`חלב|חלבי|חלבית|חלביים|חלביות|גבינ[א-ת]*|יוגורט[א-ת]*|שמנת[א-ת]*|קצפת|חמאה|חמאת|קוטג['׳]?|גלידה|גלידת|גלידות|פטה|מוצרלה|פרמזן|ריקוטה|מסקרפונה|חלומי|בולגרית|צפתית|קשקבל|לאבנה|קפיר|לאטה|קפוצ['׳]?ינו|מקיאטו|הפוך|מילקשייק|מילקי|מלבי|פודינג|סחלב|צזיקי|פיצה|פיצות`),
  en(String.raw`milks?|cheeses?|yogh?urts?|creams?|butter|cottage|labane|labneh|leben|kefir|ice cream|lattes?|cappuccinos?|macchiato|milkshakes?|buttermilk|cheesecakes?|feta|mozzarella|parmesan|ricotta|mascarpone|halloumi|cheddar|gouda|camembert|paneer|ghee|whey|casein|puddings?|tzatziki|pizzas?|dairy`),
);
/**
 * Only as the first word: "לבנה" / "לבן" also mean "white" ("פיתה לבנה",
 * "אורז לבן"), "שוקו" also starts other names. ("מעדן" alone means "delicacy":
 * jam, honey, jelly, fish; MoH puddings are dairy by their food group.)
 */
const FIRST_DAIRY = /^\s*[וה]?(?:לבנה|לבן|אשל|שוקו)(?![א-ת])/;

export type NameKind = 'meat' | 'dairy' | 'parve' | 'plant' | null;

/**
 * What the name says: 'meat', 'dairy', 'parve' (marked parve / margarine /
 * vegan), 'plant' (a plant milk / cream / butter) or null (nothing either way).
 */
export function nameKind(text: string, product = ''): NameKind {
  const name = `${text} ${product}`;
  if (!NOT_MEAT.test(name) && MEAT.test(name.replace(MEAT_LOOKALIKE, ' '))) return 'meat';
  if (NOT_DAIRY.test(name)) return 'parve';
  const rest = name.replace(PLANT_MILK, ' ');
  const first = (s: string) => FIRST_DAIRY.test(s.replace(PLANT_MILK, ' '));
  if (DAIRY.test(rest.replace(DAIRY_LOOKALIKE, ' ')) || first(text) || first(product)) return 'dairy';
  return rest !== name ? 'plant' : null;
}

/** Red meat (beef, lamb, veal) by name; not "סטייק טונה", "המבורגר צמחי", "גבינת כבשים". */
export function redMeatName(name: string): boolean {
  return !NOT_MEAT.test(name) && RED_MEAT.test(name.replace(MEAT_LOOKALIKE, ' '));
}

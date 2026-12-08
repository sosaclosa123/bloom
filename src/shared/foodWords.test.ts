import { describe, expect, it } from 'vitest';
import { nameKind, redMeatName } from './foodWords';
import { foodKosher } from './kitchen';
import { autoTags } from './food';

const kosher = (text: string, productId?: string, tags: string[] = []) => foodKosher({ text, productId, tags });

describe('meat / dairy / parve from the food name (kosher clock)', () => {
  it('meat, also when vegetables, soy sauce or a flavour are mentioned', () => {
    for (const n of ['שניצל', 'עוף ברוטב סויה', 'שניצל עם ירקות', 'חזה עוף בטעם לימון', 'קציצות עוף וירקות', 'מרק עוף', 'אורז וקציצות', 'שומן עוף', 'נקניקיות', 'Chicken with vegetables', 'Beef burger', 'Spaghetti bolognese'])
      expect([n, kosher(n)]).toEqual([n, 'meat']);
  });
  it('fish, vegetable and plant "meat" are parve', () => {
    for (const n of ['קציצות דגים', 'שניצל תירס', 'המבורגר צמחי', 'בשר סויה', 'שניצל לקט ירקות', 'סטייק טונה', 'Veggie burger', 'Fish patties', 'Fish, hake, patties', 'Tuna steak', 'Corn nuggets', 'Vegan sausages'])
      expect([n, kosher(n)]).toEqual([n, 'parve']);
  });
  it('words that only look like meat are parve', () => {
    for (const n of [
      'מרק בטעם עוף', // flavour only (soup powder)
      'פופקורן בקרמל', // "בקר" inside "בקרמל"
      'עוגה בקרם וניל',
      'אגוז הודו', // coconut
      'קוקוס, בשר, טרי', // coconut flesh
      'משמש בסירופ כבד', // heavy syrup, not liver
      'לחמניות המבורגר',
      'תבלין לעוף',
      'רוטב סטייק',
      'Chicken flavour noodles',
      'Sauce for chicken',
      'Lays Grilled Bacon',
    ])
      expect([n, kosher(n)]).toEqual([n, 'parve']);
  });
  it('dairy, with prefixes and inside dishes', () => {
    for (const n of ['גבינה לבנה 5%', 'אורז בחלב', 'לבנה', 'קוטג׳ 5%', 'פיצה', 'קפה הפוך', 'חמאת שום', 'גבינת כבשים', 'Oatmeal with milk', 'Rice pudding', 'Milkshake', 'Cheesecake', 'Whey protein'])
      expect([n, kosher(n)]).toEqual([n, 'dairy']);
  });
  it('plant milks, margarine and dairy-looking words are parve', () => {
    for (const n of ['שמנת צמחית', 'חלב סויה', 'משקה שקדים', 'חמאת בוטנים', 'מרגרינה', 'פיתה לבנה', 'אורז לבן', 'חלבון ביצה', 'חלבה', 'שוקולד מריר', 'בצק לפיצה', 'Peanut butter', 'Butternut squash', 'Coconut milk', 'Oat milk', 'Banana', 'Popcorn without butter'])
      expect([n, kosher(n)]).toEqual([n, 'parve']);
  });
  it('MoH food groups decide first, but a plant or parve name wins in the dairy groups', () => {
    expect(kosher('חזה עוף', 'il:24123130')).toBe('meat');
    expect(kosher('Cottage', 'il:14201019')).toBe('dairy');
    expect(kosher('Butter, salted', 'il:81101009')).toBe('dairy');
    expect(kosher('מרגרינה בלובנד', 'il:81102009')).toBe('parve'); // 811 is not only butter
    expect(kosher('קצפת צמחית 25% שומן', 'il:12210309')).toBe('parve');
    expect(kosher('מוס שוקולד פרווה עם קצפת צמחית', 'il:13250008')).toBe('parve');
    expect(kosher('Fish, hake, patties, fried in canola oil', 'il:26100238')).toBe('parve');
    // A tag you set yourself counts when the name says nothing.
    expect(kosher('Toast', undefined, ['dairy'])).toBe('dairy');
    expect(kosher('חלב סויה', undefined, ['dairy'])).toBe('parve');
  });
  it('name kinds', () => {
    expect(nameKind('חלב סויה')).toBe('plant');
    expect(nameKind('שוקולד פרווה')).toBe('parve');
    expect(nameKind('תפוח')).toBeNull();
  });
});

describe('automatic dairy / red meat tags use whole words', () => {
  const tags = (name: string) => autoTags({ name, nameAlt: '', fat: 0, sugars: 0, fiber: 0 });
  it('dairy', () => {
    expect(tags('יוגורט')).toContain('dairy');
    expect(tags('Milk 3%')).toContain('dairy');
    for (const n of ['חלבון ביצה', 'פיתה לבנה', 'Peanut butter', 'שוקולד מריר', 'חלב סויה']) expect([n, tags(n)]).not.toContainEqual(expect.arrayContaining(['dairy']));
  });
  it('red meat', () => {
    expect(redMeatName('סטייק')).toBe(true);
    expect(redMeatName('Beef stew')).toBe(true);
    expect(tags('המבורגר')).toContain('redmeat');
    for (const n of ['סטייק טונה', 'המבורגר צמחי', 'גבינת כבשים', 'פופקורן בקרמל', 'Chicken breast']) {
      expect([n, redMeatName(n)]).toEqual([n, false]);
      expect([n, tags(n).includes('redmeat')]).toEqual([n, false]);
    }
  });
});

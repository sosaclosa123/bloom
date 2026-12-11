import { describe, expect, it } from 'vitest';
import { markParts, normSearch, phraseRank, searchWords, whyMatched, whyRank, type SearchField } from './recipeSearch';

const toast: SearchField[] = [
  { kind: 'name', text: "טוסט קוטג' עם ירקות Cottage cheese toast with vegetables", label: '' },
  { kind: 'ing', text: 'קוטג׳ 5% Cottage cheese 5%', label: 'Cottage cheese 5%' },
  { kind: 'ing', text: 'עגבנייה Tomato', label: 'Tomato' },
  { kind: 'tag', text: 'חלבי Dairy', label: 'Dairy' },
  { kind: 'tag', text: 'בוקר Breakfast', label: 'Breakfast' },
];
const pancakes: SearchField[] = [
  { kind: 'name', text: 'פנקייק חלבון עם בננה Banana protein pancakes', label: '' },
  { kind: 'ing', text: 'קוטג׳ 5% Cottage cheese 5%', label: 'Cottage cheese 5%' },
  { kind: 'tag', text: 'בוקר Breakfast', label: 'Breakfast' },
];
const chraime: SearchField[] = [
  { kind: 'name', text: 'חריימה Chraime (spicy fish in tomato sauce)', label: '' },
  { kind: 'ing', text: 'פילה דג Fish fillet', label: 'Fish fillet' },
  { kind: 'tag', text: 'חריף Hot spicy', label: 'Hot' },
  { kind: 'tag', text: 'ערב Dinner', label: 'Dinner' },
];

describe('Recipe search: why it matched (owner, demo E)', () => {
  it('the name first, then an ingredient, then a label', () => {
    expect(whyMatched(toast, searchWords('cottage'))).toEqual({ name: true, ing: [], tags: [] });
    expect(whyMatched(pancakes, searchWords('cottage'))).toEqual({ name: false, ing: ['Cottage cheese 5%'], tags: [] });
    expect(whyMatched(chraime, searchWords('hot dinner'))).toEqual({ name: false, ing: [], tags: ['Hot', 'Dinner'] });
    // every word must match something
    expect(whyMatched(pancakes, searchWords('cottage dinner'))).toBeNull();
    expect(whyMatched(toast, searchWords(''))).toBeNull();
  });
  it('Hebrew: geresh and apostrophe are the same; either language finds it', () => {
    expect(normSearch("קוטג'")).toBe(normSearch('קוטג׳'));
    expect(whyMatched(pancakes, searchWords("קוטג'"))?.ing).toEqual(['Cottage cheese 5%']);
    expect(whyMatched(chraime, searchWords('חריף'))?.tags).toEqual(['Hot']);
  });
  it('rank: name, ingredient, label', () => {
    expect(whyRank(whyMatched(toast, ['cottage'])!)).toBe(0);
    expect(whyRank(whyMatched(pancakes, ['cottage'])!)).toBe(1);
    expect(whyRank(whyMatched(chraime, ['dinner'])!)).toBe(2);
  });
  it('the search as the whole name first, then as a phrase in a name, then the rest', () => {
    expect(phraseRank(['סלט טונה', 'Tuna salad'], 'tuna salad')).toBe(0);
    expect(phraseRank(['סלט טונה', 'Tuna salad'], 'סלט  טונה')).toBe(0);
    expect(phraseRank(['סלט טונה ים תיכוני', 'Mediterranean tuna salad'], 'Tuna Salad')).toBe(1);
    expect(phraseRank(['סלט פסטה וטונה', 'Tuna pasta salad'], 'tuna salad')).toBe(2);
  });

  it('highlights the searched words (any case, overlapping words merged)', () => {
    expect(markParts('Cottage cheese toast', ['cottage'])).toEqual([
      { s: 'Cottage', m: true },
      { s: ' cheese toast', m: false },
    ]);
    expect(markParts('קוטג׳ 5%', ["קוטג'"])).toEqual([
      { s: 'קוטג׳', m: true },
      { s: ' 5%', m: false },
    ]);
    expect(markParts('pancakes', ['pan', 'cake'])).toEqual([
      { s: 'pancake', m: true },
      { s: 's', m: false },
    ]);
    expect(markParts('Tomato', ['egg'])).toEqual([{ s: 'Tomato', m: false }]);
  });
});

// Recipe search (owner, Dec 2026, demo E): every word must match something
// about the dish, and each result says why it showed up: "In the name",
// "Has: cottage cheese 5%", or labels such as "Hot · Dinner". Pure, tested
// (recipeSearch.test.ts). The app builds the fields of each dish in both
// languages, so a word in either language finds it.

export interface SearchField {
  kind: 'name' | 'ing' | 'tag';
  /** Text searched (both languages). */
  text: string;
  /** Shown in the reason: the ingredient / label in the app's language. */
  label: string;
}

export interface SearchWhy {
  /** A word was found in the dish's name. */
  name: boolean;
  /** Ingredients a word was found in (their shown names). */
  ing: string[];
  /** Other reasons: Hot, Dinner, Italian, Dairy, Soups… */
  tags: string[];
}

/** Lower case, one kind of apostrophe (geresh ׳ and ' are the same), single spaces. */
export const normSearch = (s: string) =>
  s
    .toLowerCase()
    .replace(/[׳״'’`"]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

export const searchWords = (q: string) => normSearch(q).split(' ').filter(Boolean);

/**
 * Why a dish matches all the words (null = it doesn't). Each word counts
 * where it fits best: the name, then an ingredient, then a label.
 */
export function whyMatched(fields: SearchField[], words: string[]): SearchWhy | null {
  if (!words.length) return null;
  const why: SearchWhy = { name: false, ing: [], tags: [] };
  for (const w of words) {
    const has = (kind: SearchField['kind']) => fields.find((x) => x.kind === kind && normSearch(x.text).includes(w));
    const f = has('name') ?? has('ing') ?? has('tag');
    if (!f) return null;
    if (f.kind === 'name') why.name = true;
    else if (f.kind === 'ing') {
      if (!why.ing.includes(f.label)) why.ing.push(f.label);
    } else if (!why.tags.includes(f.label)) why.tags.push(f.label);
  }
  return why;
}

/** Name matches first, then ingredients, then labels only. */
export const whyRank = (w: SearchWhy) => (w.name ? 0 : w.ing.length ? 1 : 2);

/**
 * Among dishes found the same way: the search as the whole name first, then
 * the search as one phrase inside a name ("tuna salad" -> "Tuna salad",
 * then "Mediterranean tuna salad", then "Tuna pasta salad").
 */
export function phraseRank(names: string[], q: string): number {
  const p = normSearch(q);
  const ns = names.map(normSearch);
  if (!p) return 2;
  if (ns.includes(p)) return 0;
  return ns.some((n) => n.includes(p)) ? 1 : 2;
}

/** Text cut into plain and matched parts, to highlight the searched words. */
export function markParts(text: string, words: string[]): { s: string; m: boolean }[] {
  // Same length as `text` (one character for one), so the places line up.
  const low = text.toLowerCase().replace(/[׳״'’`"]/g, "'");
  const hits: [number, number][] = [];
  for (const w of words) {
    if (!w) continue;
    for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + 1)) hits.push([i, i + w.length]);
  }
  if (!hits.length || low.length !== text.length) return [{ s: text, m: false }];
  hits.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const h of hits) {
    const last = merged[merged.length - 1];
    if (last && h[0] <= last[1]) last[1] = Math.max(last[1], h[1]);
    else merged.push([...h]);
  }
  const out: { s: string; m: boolean }[] = [];
  let at = 0;
  for (const [a, b] of merged) {
    if (a > at) out.push({ s: text.slice(at, a), m: false });
    out.push({ s: text.slice(a, b), m: true });
    at = b;
  }
  if (at < text.length) out.push({ s: text.slice(at), m: false });
  return out;
}

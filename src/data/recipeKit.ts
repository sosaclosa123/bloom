// Shared helper for writing recipes compactly (used by the recipe lists).
import type { Recipe } from './recipes';

type M = Omit<Recipe, 'id' | 'he' | 'en' | 'ing' | 'steps'>;
export const R = (id: string, he: string, en: string, m: M, ing: [string, number][], steps: [string, string, number?][]): Recipe => ({
  id,
  he,
  en,
  ...m,
  ing,
  steps: steps.map(([h, e, min]) => (min ? { he: h, en: e, min } : { he: h, en: e })),
});

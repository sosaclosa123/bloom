import { describe, expect, it } from 'vitest';
import { autoPic, DISH_PICS, dishPic, hasPic } from './dishPics';
import { INGREDIENT } from './ingredients';
import { RECIPES } from './recipes';

/** Checks that an SVG fragment is well-formed: tags balance, attributes are
 *  name="value", numbers are real, no ids or url() (many pictures share a page). */
function problems(svg: string): string[] {
  const out: string[] = [];
  if (/undefined|NaN|Infinity|\[object/.test(svg)) out.push('bad value');
  if (/\sid=|url\(/.test(svg)) out.push('id or url()');
  const stack: string[] = [];
  const tag = /<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z-]+="[^"<>]*")*)\s*(\/?)>/g;
  let last = 0;
  for (let m = tag.exec(svg); m; m = tag.exec(svg)) {
    if (svg.slice(last, m.index).trim()) out.push(`text between tags: ${svg.slice(last, m.index).slice(0, 30)}`);
    last = tag.lastIndex;
    const [, close, name, attrs, self] = m;
    for (const d of attrs.matchAll(/\sd="([^"]*)"/g)) if (!/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/.test(d[1])) out.push(`bad path ${d[1].slice(0, 30)}`);
    if (close) {
      if (stack.pop() !== name) out.push(`unbalanced </${name}>`);
    } else if (!self) stack.push(name);
  }
  if (svg.slice(last).trim()) out.push('text after the last tag');
  if (stack.length) out.push(`not closed: ${stack.join(',')}`);
  if (svg.replace(tag, '').trim()) out.push('broken tag');
  return out;
}

describe('dish pictures', () => {
  it('every built-in recipe has its own picture, and every picture a recipe', () => {
    expect(RECIPES.filter((r) => !hasPic(r.id)).map((r) => r.id)).toEqual([]);
    const ids = new Set(RECIPES.map((r) => r.id));
    expect(Object.keys(DISH_PICS).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('every picture is a well-formed SVG fragment of a sensible size', () => {
    for (const r of RECIPES) {
      const svg = dishPic(r, INGREDIENT);
      expect(problems(svg), r.id).toEqual([]);
      expect(svg.length, r.id).toBeGreaterThan(300);
      expect(svg.length, r.id).toBeLessThan(16_000);
    }
  });

  it('own recipes get a picture from their ingredients', () => {
    const mine = { id: 'my:1', art: 'plate' as const, ing: [['chicken-breast', 300], ['rice', 150], ['tomato', 100], ['cucumber', 100]] as [string, number][] };
    const svg = dishPic(mine, INGREDIENT);
    expect(problems(svg)).toEqual([]);
    expect(svg).toBe(autoPic(mine, INGREDIENT));
    // Nothing we know: still a plate, never empty.
    expect(problems(dishPic({ id: 'my:2', art: 'plate', ing: [['zzz', 10]] }, INGREDIENT))).toEqual([]);
    expect(dishPic({ id: 'my:2', art: 'plate', ing: [] }, INGREDIENT).length).toBeGreaterThan(100);
  });
});

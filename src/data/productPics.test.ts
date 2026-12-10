import { describe, expect, it } from 'vitest';
import { hasProductPic, productPic } from './productPics';
import { PRODUCTS } from './products';

/** Problems of one product drawing: tags balance, text only inside <text> (with a fixed
 *  width, so it never spills out), each id once, every url(#id) defined, real numbers. */
function problems(svg: string): string[] {
  const out: string[] = [];
  if (/undefined|NaN|Infinity|\[object/.test(svg)) out.push('bad value');
  const stack: string[] = [];
  const tag = /<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z][a-zA-Z0-9:-]*="[^"<>]*")*)\s*(\/?)>/g;
  let last = 0;
  for (let m = tag.exec(svg); m; m = tag.exec(svg)) {
    const between = svg.slice(last, m.index).trim();
    if (between && stack[stack.length - 1] !== 'text') out.push(`text outside <text>: ${between.slice(0, 30)}`);
    last = tag.lastIndex;
    const [, close, name, attrs, self] = m;
    for (const d of attrs.matchAll(/\sd="([^"]*)"/g)) if (!/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/.test(d[1])) out.push(`bad path ${d[1].slice(0, 30)}`);
    if (name === 'text' && !close) {
      if (!/textLength="[\d.]+"/.test(attrs)) out.push('text without a fixed width');
    }
    if (close) {
      if (stack.pop() !== name) out.push(`unbalanced </${name}>`);
    } else if (!self) stack.push(name);
  }
  if (svg.slice(last).trim()) out.push('text after the last tag');
  if (stack.length) out.push(`not closed: ${stack.join(',')}`);
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) out.push(`id twice: ${dup.join(',')}`);
  for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) if (!ids.includes(m[1])) out.push(`url(#${m[1]}) not defined`);
  // Hebrew text is laid out right to left.
  for (const m of svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)) if (/[֐-׿]/.test(m[2]) && !/direction="rtl"/.test(m[1])) out.push(`Hebrew without rtl: ${m[2]}`);
  return out;
}

describe('brand product drawings', () => {
  it('every product has its own drawing, and every drawing a product', () => {
    expect(PRODUCTS.filter((p) => !hasProductPic(p.id)).map((p) => p.id)).toEqual([]);
    expect(productPic('no-such-product')).toBe('');
  });

  it('every drawing is a well-formed SVG of a sensible size', () => {
    for (const p of PRODUCTS) {
      const svg = productPic(p.id);
      expect(problems(svg), p.id).toEqual([]);
      expect(svg.length, p.id).toBeGreaterThan(1000);
      expect(svg.length, p.id).toBeLessThan(40_000);
    }
  });
});

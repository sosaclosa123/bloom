// Ingredient stickers for the Kitchen (owner approved "demo 1", Dec 2026): a
// small drawing next to every ingredient, in the same pastel sticker style as
// stickerDesigns.ts / the dish pictures (64×64, soft brown outline, shared sticker
// filter). Each ingredient has its own picture; anything new falls back to
// its group's picture. Drawn for Bloom.
import type { IngGroup } from '../data/ingredients';

const L = '#6b4f43';
const C = {
  clay: '#c99b7e', sand: '#ecd7b4', cream: '#f8efe2', rose: '#e8b4b5', blush: '#f3cfc7', sage: '#a9c4a0', moss: '#8fae86',
  mustard: '#e9c77f', sky: '#a9c4d9', lav: '#c4b6da', choco: '#9b7563', white: '#fffaf3', terra: '#e3a587',
  red: '#e68a7e', leaf: '#86ad78', lime: '#c9db8f', yellow: '#f2d878', orange: '#f0ae76', plum: '#a88bbf', berry: '#8597c9',
  wine: '#b8707f', bean: '#c98a6b', grain: '#ead6a6', dark: '#7d6a5f', pink: '#f2bdb2', salmon: '#f3a88e', grey: '#d6d0cc', olive: '#9aa66a',
};
const s = (extra = ''): string => `stroke="${L}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" ${extra}`;
const thin = s('stroke-width="1.6"');

// ---------------------------------------------------------------- containers
const jar = (cont: string, lid = C.clay, label = C.white) =>
  `<rect x="21" y="8" width="22" height="9" rx="2.5" fill="${lid}" ${s()}/><rect x="16" y="17" width="32" height="40" rx="8" fill="${cont}" ${s()}/><rect x="20" y="29" width="24" height="14" rx="3" fill="${label}" ${thin}/>`;
const shaker = (cont: string, cap = C.white) =>
  `<rect x="22" y="7" width="20" height="10" rx="3" fill="${cap}" ${s()}/><circle cx="27.5" cy="12" r="1.1" fill="${L}"/><circle cx="32" cy="12" r="1.1" fill="${L}"/><circle cx="36.5" cy="12" r="1.1" fill="${L}"/>` +
  `<path d="M20 17h24v35a5 5 0 0 1-5 5H25a5 5 0 0 1-5-5z" fill="${C.white}" ${s()}/><path d="M22.2 30h19.6v21a3.6 3.6 0 0 1-3.6 3.6H25.8a3.6 3.6 0 0 1-3.6-3.6z" fill="${cont}"/>`;
const bottle = (cont: string, cap = C.clay, label = C.white) =>
  `<rect x="27" y="4" width="10" height="7" rx="2" fill="${cap}" ${s()}/><path d="M28 11h8v8l6 7v27a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V26l6-7z" fill="${cont}" ${s()}/><rect x="25" y="33" width="14" height="13" rx="2.5" fill="${label}" ${thin}/>`;
const carton = (band: string, top = C.white) =>
  `<path d="M24 6h16v6H24z" fill="${top}" ${s()}/><path d="M18 24l6-12h16l6 12v33H18z" fill="${C.white}" ${s()}/><path d="M18 24h28" ${s()}/><path d="M18 33h28v14H18z" fill="${band}" ${thin}/>`;
const can = (label: string, top = C.grey) =>
  `<path d="M14 18v32c0 4 8 7 18 7s18-3 18-7V18" fill="${label}" ${s()}/><path d="M14 28c0 4 8 7 18 7s18-3 18-7M14 42c0 4 8 7 18 7s18-3 18-7" fill="none" ${thin}/><ellipse cx="32" cy="18" rx="18" ry="6" fill="${top}" ${s()}/>`;
const tub = (lid: string, body = C.white, label = lid) =>
  `<path d="M14 24l4 27c0 3 6 6 14 6s14-3 14-6l4-27" fill="${body}" ${s()}/><ellipse cx="32" cy="24" rx="18" ry="6" fill="${lid}" ${s()}/><rect x="21" y="35" width="22" height="10" rx="3" fill="${label}" ${thin}/>`;
const bag = (color: string, mark: string) =>
  `<path d="M17 15h30l-2 42H19z" fill="${color}" ${s()}/><path d="M17 15l3-7h24l3 7" fill="${color}" ${s()}/><rect x="22" y="27" width="20" height="18" rx="3" fill="${C.white}" ${thin}/>${mark}`;
const bowl = (body: string, mound: string, top = '') =>
  `<path d="M11 33c1-9 10-14 21-14s20 5 21 14z" fill="${mound}" ${s()}/>${top}<path d="M8 33h48a24 21 0 0 1-48 0z" fill="${body}" ${s()}/><path d="M25 54h14" ${s()}/>`;
const plateUnder = `<ellipse cx="32" cy="46" rx="27" ry="10" fill="${C.white}" ${s()}/>`;

// little marks
const dots = (pts: [number, number][], fill: string, r = 1.6) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
const wheat = (x = 32, y = 36) =>
  `<path d="M${x} ${y + 8}v-14" ${thin}/><path d="M${x} ${y - 2}c-3-1-4-3-4-5 3 0 4 2 4 5zM${x} ${y - 2}c3-1 4-3 4-5-3 0-4 2-4 5zM${x} ${y + 3}c-3-1-4-3-4-5 3 0 4 2 4 5zM${x} ${y + 3}c3-1 4-3 4-5-3 0-4 2-4 5z" fill="${C.mustard}" ${s('stroke-width="1.3"')}/>`;
const steam = `<path d="M26 14c-2-3 2-5 0-8M38 14c-2-3 2-5 0-8" fill="none" ${thin}/>`;

// ---------------------------------------------------------------- produce shapes
const sprig = (leaf: string, kind: 'flat' | 'round' | 'feather' | 'big') => {
  const stem = `<path d="M32 58V20M32 44l-10-10M32 36l10-10M32 50l9-7" ${s()}/>`;
  if (kind === 'feather')
    return `<path d="M32 58V14" ${s()}/>` + [18, 26, 34, 42].map((y) => `<path d="M32 ${y + 6}l-12-8M32 ${y + 6}l12-8M26 ${y + 2}l-2-6M38 ${y + 2}l2-6" fill="none" stroke="${C.leaf}" stroke-width="2.6" stroke-linecap="round"/>`).join('');
  const lf = (cx: number, cy: number, rot: number) =>
    kind === 'round'
      ? `<ellipse cx="${cx}" cy="${cy}" rx="7.5" ry="5.5" transform="rotate(${rot} ${cx} ${cy})" fill="${leaf}" ${s()}/><path d="M${cx - 4} ${cy}h8" transform="rotate(${rot} ${cx} ${cy})" ${s('stroke-width="1.2"')}/>`
      : kind === 'big'
        ? `<path d="M${cx - 9} ${cy}c3-8 15-8 18 0-3 8-15 8-18 0z" transform="rotate(${rot} ${cx} ${cy})" fill="${leaf}" ${s()}/><path d="M${cx - 7} ${cy}h14" transform="rotate(${rot} ${cx} ${cy})" ${s('stroke-width="1.2"')}/>`
        : `<path d="M${cx} ${cy + 7}c-6-1-10-6-8-10 1-2 3-3 5-1-1-4 1-7 3-7s4 3 3 7c2-2 4-1 5 1 2 4-2 9-8 10z" transform="rotate(${rot} ${cx} ${cy})" fill="${leaf}" ${s('stroke-width="1.8"')}/><path d="M${cx} ${cy + 6}v-8" transform="rotate(${rot} ${cx} ${cy})" ${s('stroke-width="1.1"')}/>`;
  return stem + lf(20, 31, -30) + lf(44, 23, 30) + lf(32, 14, 0) + lf(43, 41, 20);
};
const bulb = (fill: string, lines = true) =>
  `<path d="M32 10c2 6 18 14 18 30 0 10-8 16-18 16s-18-6-18-16c0-16 16-24 18-30z" fill="${fill}" ${s()}/>` +
  (lines ? `<path d="M32 14c-4 10-8 18-8 28M32 14c4 10 8 18 8 28" fill="none" ${thin}/>` : '') +
  `<path d="M28 56l-2 4M32 56v4M36 56l2 4" ${thin}/>`;
const pepper = (fill: string) =>
  `<path d="M32 18c-14-6-22 6-20 18 2 14 8 22 14 20 3-1 4-3 6-3s3 2 6 3c6 2 12-6 14-20 2-12-6-24-20-18z" fill="${fill}" ${s()}/><path d="M32 18v-6c0-3 2-5 5-6" fill="none" stroke="${C.leaf}" stroke-width="4" stroke-linecap="round"/><path d="M32 18v-6c0-3 2-5 5-6" fill="none" ${s('stroke-width="1"')}/><path d="M26 24c-3 6-3 18 0 26M38 24c3 6 3 18 0 26" fill="none" ${thin}/>`;
const leafy = (fill: string, vein = C.white) =>
  `<path d="M32 58c-16-6-24-20-20-34 3-10 12-16 20-16s17 6 20 16c4 14-4 28-20 34z" fill="${fill}" ${s()}/><path d="M32 58V20M32 32l-9-6M32 32l9-6M32 44l-11-7M32 44l11-7" fill="none" stroke="${vein}" stroke-width="1.8" stroke-linecap="round"/>`;
const whole = (body: string, fin = body, eye = true) =>
  `<path d="M8 32c8-12 30-14 42 0-12 14-34 12-42 0z" fill="${body}" ${s()}/><path d="M50 32l8-8v16z" fill="${fin}" ${s()}/><path d="M24 22c4 2 8 2 12 0" fill="none" ${thin}/>` +
  (eye ? `<circle cx="17" cy="30" r="1.8" fill="${L}"/>` : '') +
  `<path d="M22 30c2 3 2 6 0 8" fill="none" ${thin}/>`;
const fillet = (fill: string, lines = C.white) =>
  `<path d="M8 36c4-12 20-16 34-12 8 2 14 6 14 10s-8 12-24 12S6 44 8 36z" fill="${fill}" ${s()}/><path d="M20 30c-2 4-2 8 0 12M30 27c-2 5-2 11 0 16M40 28c-2 4-2 9 0 13" fill="none" stroke="${lines}" stroke-width="1.8" stroke-linecap="round"/>`;
const minced = (fill: string, spot: string) =>
  `${plateUnder}<path d="M14 42c-2-10 8-16 18-16s20 6 18 16c-4 5-32 5-36 0z" fill="${fill}" ${s()}/><path d="M20 36c2 1 4 0 5-2M29 33c2 1 4 0 5-2M38 37c2 1 4 0 5-2M25 40c2 1 4 0 5-2M34 41c2 1 4 0 5-2" fill="none" stroke="${spot}" stroke-width="1.6" stroke-linecap="round"/>`;
const pile = (fill: string, pts: [number, number][], r = 4.2) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${s('stroke-width="1.6"')}/>`).join('');
const PILE: [number, number][] = [[20, 46], [29, 47], [38, 47], [46, 45], [24, 39], [33, 39], [42, 39], [28, 32], [37, 32], [32, 25]];
const beans = (fill: string) => PILE.slice(0, 8).map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="3.8" transform="rotate(${(i * 37) % 60 - 30} ${x} ${y})" fill="${fill}" ${s('stroke-width="1.6"')}/>`).join('');
const nutPile = (one: (x: number, y: number, r: number) => string) => [[20, 44, -20], [34, 46, 15], [46, 40, -40], [27, 32, 30], [40, 30, -10]].map(([x, y, r]) => one(x, y, r)).join('');
const cut = (rind: string, flesh: string, seeds = '') =>
  `<circle cx="32" cy="34" r="22" fill="${rind}" ${s()}/><circle cx="32" cy="34" r="17" fill="${flesh}" ${thin}/>${seeds}`;

// ---------------------------------------------------------------- the stickers
export const ING_ART: Record<string, string> = {
  // poultry, meat
  'chicken-breast': fillet(C.pink, C.blush),
  'chicken-thigh': `<path d="M12 34c0-12 14-20 26-16 10 3 16 12 12 20-4 9-18 12-28 10S12 42 12 34z" fill="${C.pink}" ${s()}/><path d="M22 30c4-4 12-5 18-1M20 40c6 2 14 2 20-2" fill="none" stroke="${C.blush}" stroke-width="1.8" stroke-linecap="round"/>`,
  'turkey-breast': fillet(C.salmon, C.blush),
  'turkey-thigh': `<path d="M14 26c4-12 20-14 28-6 6 6 6 16 0 22l-8 6c-12 4-24-8-20-22z" fill="${C.pink}" ${s()}/><path d="M38 44l10 10" ${s('stroke-width="6"')}/><path d="M38 44l10 10" stroke="${C.white}" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="52" r="3" fill="${C.white}" ${s('stroke-width="1.6"')}/><circle cx="53" cy="56" r="3" fill="${C.white}" ${s('stroke-width="1.6"')}/>`,
  'chicken-ground': minced(C.pink, C.wine),
  'turkey-ground': minced(C.salmon, C.wine),
  'chicken-liver': `${plateUnder}<path d="M14 40c-2-8 6-12 12-10 4-6 14-6 16 0 6-2 10 4 8 10-6 6-30 6-36 0z" fill="${C.wine}" ${s()}/><path d="M24 34c2 3 6 4 9 2M36 36c2 2 5 2 7 0" fill="none" stroke="${C.rose}" stroke-width="1.6" stroke-linecap="round"/>`,
  'chicken-whole': `<path d="M12 36c0-12 10-20 22-20s20 8 20 18c0 12-10 18-22 18S12 46 12 36z" fill="${C.blush}" ${s()}/><path d="M48 44l6 6M16 44l-6 6" ${s('stroke-width="5"')}/><path d="M48 44l6 6M16 44l-6 6" stroke="${C.white}" stroke-width="2" stroke-linecap="round"/><path d="M22 28c4-4 10-5 16-3" fill="none" ${thin}/>`,
  'beef-ground': minced(C.red, C.wine),
  'lamb-ground': minced(C.wine, C.dark),
  'beef-sirloin': `<path d="M10 32c2-12 20-18 34-14 10 3 14 10 12 18-2 10-14 16-26 14S8 42 10 32z" fill="${C.red}" ${s()}/><path d="M12 36c4 8 16 12 26 10" fill="none" stroke="${C.white}" stroke-width="3.5" stroke-linecap="round"/><path d="M26 28c4-2 9-2 13 0" fill="none" stroke="${C.wine}" stroke-width="1.8" stroke-linecap="round"/>`,
  'beef-chuck': `${plateUnder}<rect x="12" y="30" width="14" height="12" rx="3" fill="${C.red}" ${s()}/><rect x="28" y="26" width="14" height="13" rx="3" fill="${C.red}" ${s()}/><rect x="38" y="36" width="14" height="11" rx="3" fill="${C.wine}" ${s()}/><path d="M16 34h6M32 30h6M42 40h6" stroke="${C.white}" stroke-width="1.8" stroke-linecap="round"/>`,
  // fish
  salmon: fillet(C.salmon),
  tilapia: fillet(C.white, C.sand),
  cod: fillet(C.cream, C.sand),
  'sea-bream': whole(C.grey, C.sky),
  bass: whole(C.sky, C.grey),
  mullet: whole(C.pink, C.salmon),
  'tuna-can': can(C.sky) + `<path d="M22 40c4-5 12-5 16 0-4 5-12 5-16 0z" fill="${C.white}" ${thin}/><path d="M38 40l4-3v6z" fill="${C.white}" ${thin}/>`,
  // eggs
  egg: `<ellipse cx="32" cy="34" rx="16" ry="21" fill="${C.cream}" ${s()}/><path d="M24 24c2-5 5-7 8-8" fill="none" stroke="${C.white}" stroke-width="3" stroke-linecap="round"/>`,
  'egg-white': `<path d="M8 42c0-8 10-12 22-11 12-2 26 2 26 10 0 8-12 13-24 13S8 50 8 42z" fill="${C.white}" ${s()}/><path d="M16 40c3-3 8-4 12-3" fill="none" stroke="${C.sky}" stroke-width="2.4" stroke-linecap="round"/><path d="M30 12a12 13 0 0 0 24 2l-4 3-3-4-4 4-4-4-4 4-3-4z" transform="rotate(-25 42 18)" fill="${C.cream}" ${s()}/>`,
  // dairy
  cottage: tub(C.sky, C.white, C.white) + dots([[27, 40], [32, 39], [37, 41]], C.sky, 1.6),
  'white-cheese': tub(C.lav, C.white, C.white),
  labneh: tub(C.sage, C.white, C.white),
  yogurt: tub(C.white, C.white, C.mustard),
  'yogurt-0': tub(C.white, C.white, C.sky),
  'sour-cream': tub(C.rose, C.white, C.white),
  ricotta: tub(C.cream, C.white, C.sand),
  milk: carton(C.sky),
  'soy-drink': carton(C.sage, C.sand),
  feta: `<path d="M10 30l20-8 24 6v14l-22 8-22-8z" fill="${C.white}" ${s()}/><path d="M10 30l22 8 22-10M32 38v12" fill="none" ${s()}/><circle cx="20" cy="40" r="1.4" fill="${C.sand}"/><circle cx="44" cy="40" r="1.4" fill="${C.sand}"/>`,
  'yellow-cheese': `<path d="M8 44l42-24 8 10v16L16 58z" fill="${C.yellow}" ${s()}/><path d="M8 44l8 14M50 20l8 10" fill="none" ${s()}/><circle cx="28" cy="42" r="3" fill="${C.mustard}" ${thin}/><circle cx="42" cy="38" r="2.2" fill="${C.mustard}" ${thin}/><circle cx="38" cy="48" r="2" fill="${C.mustard}" ${thin}/>`,
  mozzarella: `${plateUnder}<circle cx="32" cy="34" r="15" fill="${C.white}" ${s()}/><path d="M24 30c3-4 8-6 12-5" fill="none" stroke="${C.cream}" stroke-width="3" stroke-linecap="round"/><path d="M40 20c4-2 8 0 9 3" fill="none" stroke="${C.leaf}" stroke-width="4" stroke-linecap="round"/>`,
  parmesan: `<path d="M10 46l40-28 6 8-2 20-34 10z" fill="${C.grain}" ${s()}/><path d="M50 18l6 8M10 46l10 10" fill="none" ${s()}/><path d="M14 47l36-25" fill="none" stroke="${C.mustard}" stroke-width="3" stroke-linecap="round"/>`,
  butter: `<path d="M10 40l16-14h28l-16 14z" fill="${C.white}" ${s()}/><path d="M10 40h28v10H10zM38 40l16-14v10L38 50" fill="${C.yellow}" ${s()}/><path d="M18 34h14" stroke="${C.mustard}" stroke-width="2" stroke-linecap="round"/>`,
  margarine: tub(C.yellow, C.white, C.yellow),
  // oils, other
  'olive-oil': bottle(C.olive, C.moss, C.white) + `<ellipse cx="32" cy="39.5" rx="3" ry="4" fill="${C.olive}" ${thin}/>`,
  'canola-oil': bottle(C.yellow, C.mustard),
  'coconut-milk': can(C.white, C.grey) + `<circle cx="32" cy="40" r="6" fill="${C.choco}" ${thin}/><circle cx="32" cy="40" r="3.5" fill="${C.white}"/>`,
  'baking-powder': `<rect x="18" y="16" width="28" height="40" rx="4" fill="${C.sky}" ${s()}/><path d="M18 24h28" ${s()}/><rect x="22" y="30" width="20" height="16" rx="3" fill="${C.white}" ${thin}/>` + dots([[28, 38], [32, 36], [36, 39]], C.sky, 1.6),
  yeast: `<path d="M14 14h36v38l-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4z" fill="${C.mustard}" ${s()}/><path d="M14 22h36" ${thin}/><rect x="20" y="28" width="24" height="14" rx="3" fill="${C.white}" ${thin}/>`,
  // legumes
  'chickpeas-dry': bag(C.grain, pile(C.grain, [[28, 37], [36, 37], [32, 33]], 3.4)),
  'chickpeas-cooked': `${bowl(C.sky, C.grain)}${pile(C.grain, [[22, 28], [30, 25], [38, 26], [44, 30], [26, 31], [35, 31]], 3.6)}`,
  lentils: bag(C.sand, dots([[27, 34], [32, 32], [37, 34], [29, 39], [35, 39]], C.bean, 2.2)),
  'red-lentils': bag(C.blush, dots([[27, 34], [32, 32], [37, 34], [29, 39], [35, 39]], C.orange, 2.2)),
  'white-beans-dry': bag(C.sand, `<ellipse cx="28" cy="36" rx="4" ry="2.8" fill="${C.white}" ${thin}/><ellipse cx="36" cy="37" rx="4" ry="2.8" fill="${C.white}" ${thin}/><ellipse cx="32" cy="32" rx="4" ry="2.8" fill="${C.white}" ${thin}/>`),
  'white-beans-cooked': `${plateUnder}${beans(C.white)}`,
  'kidney-beans': can(C.wine) + `<ellipse cx="28" cy="40" rx="4" ry="2.8" fill="${C.red}" ${thin}/><ellipse cx="36" cy="41" rx="4" ry="2.8" fill="${C.red}" ${thin}/>`,
  fava: `${plateUnder}${beans(C.lime)}`,
  tofu: `<path d="M12 28l18-8 22 6v18l-18 8-22-6z" fill="${C.white}" ${s()}/><path d="M12 28l22 6 18-8M34 34v18" fill="none" ${s()}/>`,
  hummus: `${bowl(C.sky, C.grain, `<path d="M20 27c4-4 18-5 24 0" fill="none" stroke="${C.mustard}" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="25" r="2.4" fill="${C.olive}"/>${dots([[24, 30], [40, 30], [28, 23]], C.red, 1.2)}`)}`,
  // nuts, seeds
  tahini: jar(C.grain, C.choco),
  'peanut-butter': jar(C.bean, C.red),
  almonds: nutPile((x, y, r) => `<path d="M${x - 7} ${y}c2-6 12-6 14 0-2 6-12 6-14 0z" transform="rotate(${r} ${x} ${y})" fill="${C.bean}" ${s('stroke-width="1.8"')}/>`),
  walnuts: nutPile((x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 7} ${y}a7 6 0 0 1 14 0 7 6 0 0 1-14 0z" fill="${C.sand}" ${s('stroke-width="1.8"')}/><path d="M${x} ${y - 6}v12M${x - 4} ${y - 3}c2 2 2 4 0 6M${x + 4} ${y - 3}c-2 2-2 4 0 6" fill="none" ${s('stroke-width="1.2"')}/></g>`),
  'pine-nuts': nutPile((x, y, r) => `<path d="M${x} ${y - 6}c3 0 4 8 0 12-4-4-3-12 0-12z" transform="rotate(${r} ${x} ${y})" fill="${C.cream}" ${s('stroke-width="1.6"')}/>`),
  sesame: `${plateUnder}` + [[22, 40], [28, 44], [34, 41], [40, 45], [44, 39], [30, 37], [37, 36], [25, 46]].map(([x, y], i) => `<path d="M${x} ${y - 3}c2 1 2 5 0 6-2-1-2-5 0-6z" transform="rotate(${i * 40} ${x} ${y})" fill="${C.cream}" ${s('stroke-width="1.2"')}/>`).join(''),
  pistachio: nutPile((x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 7} ${y}c2-6 12-6 14 0-2 6-12 6-14 0z" fill="${C.sand}" ${s('stroke-width="1.8"')}/><path d="M${x - 3} ${y}c1-3 5-3 6 0-1 2-5 2-6 0z" fill="${C.lime}"/></g>`),
  cashew: nutPile((x, y, r) => `<path d="M${x - 6} ${y - 4}c-2 8 6 12 12 8 2-2 0-4-2-3-3 2-6 0-5-4 0-3-4-4-5-1z" transform="rotate(${r} ${x} ${y})" fill="${C.cream}" ${s('stroke-width="1.6"')}/>`),
  chia: `${bowl(C.sage, C.grey)}${dots([[22, 28], [27, 25], [32, 27], [37, 24], [42, 28], [30, 30], [36, 30]], C.dark, 1.3)}`,
  'coconut-flakes': `${bowl(C.sand, C.white)}<path d="M20 28l4-3M28 25l4 2M36 24l3 3M42 28l-3 2M30 30l3-2" ${thin}/>`,
  // grains, bread
  rice: `${bowl(C.sky, C.white)}<path d="M20 28l3-1M26 25l3 1M33 24l3-1M39 27l3 1M30 29l3-1M24 30l2 1M44 30l-2 1" ${thin}/>`,
  'brown-rice': `${bowl(C.sky, C.grain)}<path d="M20 28l3-1M26 25l3 1M33 24l3-1M39 27l3 1M30 29l3-1M24 30l2 1M44 30l-2 1" stroke="${C.bean}" stroke-width="1.6" stroke-linecap="round"/>`,
  quinoa: `${bowl(C.sage, C.cream)}${dots([[20, 29], [25, 26], [30, 24], [36, 25], [41, 27], [45, 30], [28, 30], [34, 29], [39, 31]], C.mustard, 1.4)}`,
  bulgur: `${bowl(C.sky, C.grain)}${dots([[22, 28], [27, 25], [33, 24], [39, 26], [43, 29], [30, 30], [36, 30]], C.bean, 1.2)}`,
  'couscous-ww': `${bowl(C.lav, C.mustard)}${dots([[22, 28], [27, 25], [33, 24], [39, 26], [43, 29], [30, 30], [36, 30]], C.bean, 1)}`,
  ptitim: `${bowl(C.sky, C.cream)}${pile(C.grain, [[22, 29], [28, 26], [34, 25], [40, 27], [44, 30], [31, 30], [37, 30]], 2.4)}`,
  pasta: `${plateUnder}` + [[16, 40, -30], [28, 44, 20], [40, 38, -10], [24, 33, 40], [36, 30, -40], [46, 44, 10]].map(([x, y, r]) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 7} ${y - 3}l12-2 2 6-12 2z" fill="${C.yellow}" ${s('stroke-width="1.6"')}/></g>`).join(''),
  'pasta-ww': `${plateUnder}` + [[16, 40, -30], [28, 44, 20], [40, 38, -10], [24, 33, 40], [36, 30, -40], [46, 44, 10]].map(([x, y, r]) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 7} ${y - 3}l12-2 2 6-12 2z" fill="${C.bean}" ${s('stroke-width="1.6"')}/></g>`).join(''),
  oats: `${bowl(C.sky, C.grain)}<path d="M20 28c2-2 4-2 5 0M28 25c2-2 4-2 5 0M36 25c2-2 4-2 5 0M24 31c2-2 4-2 5 0M33 30c2-2 4-2 5 0M41 30c2-2 4-2 5 0" fill="none" ${thin}/>`,
  flour: bag(C.white, wheat(32, 36)),
  'flour-ww': bag(C.sand, wheat(32, 36)),
  'rice-flour': bag(C.white, dots([[28, 34], [32, 37], [36, 34], [30, 40], [34, 41]], C.sky, 1.4)),
  semolina: bag(C.yellow, dots([[28, 34], [32, 37], [36, 34], [30, 40], [34, 41]], C.mustard, 1.4)),
  'matza-flour': bag(C.cream, `<rect x="26" y="31" width="12" height="10" rx="1" fill="${C.grain}" ${thin}/>${dots([[29, 34], [32, 34], [35, 34], [29, 38], [32, 38], [35, 38]], C.choco, 0.8)}`),
  breadcrumbs: `${bowl(C.sky, C.mustard)}${dots([[22, 28], [27, 25], [33, 24], [39, 26], [43, 29], [30, 30], [36, 30]], C.bean, 1.3)}`,
  cornflakes: `${bowl(C.sky, C.yellow)}<path d="M20 27l5-2 2 4-5 1zM30 23l5 1-1 4-5-1zM38 26l5-1 1 4-5 1zM26 30l4-2 2 3-4 2z" fill="${C.mustard}" ${s('stroke-width="1.2"')}/>`,
  'pita-white': `<path d="M8 38c0-10 10-18 24-18s24 8 24 18-10 16-24 16S8 48 8 38z" fill="${C.grain}" ${s()}/><path d="M16 38c2-6 8-10 16-10" fill="none" stroke="${C.white}" stroke-width="2" stroke-linecap="round"/>`,
  'pita-ww': `<path d="M8 38c0-10 10-18 24-18s24 8 24 18-10 16-24 16S8 48 8 38z" fill="${C.bean}" ${s()}/><path d="M16 38c2-6 8-10 16-10" fill="none" stroke="${C.sand}" stroke-width="2" stroke-linecap="round"/>`,
  'tortilla-ww': `<circle cx="32" cy="34" r="22" fill="${C.sand}" ${s()}/>${dots([[24, 28], [38, 26], [42, 40], [28, 42], [33, 34]], C.bean, 2)}`,
  'bread-ww': `<path d="M12 30c0-10 8-14 20-14s20 4 20 14c0 3-2 5-4 5v19H16V35c-2 0-4-2-4-5z" fill="${C.bean}" ${s()}/><path d="M18 34v16h28V34" fill="${C.grain}" ${thin}/>${dots([[24, 40], [32, 44], [38, 39]], C.bean, 1.3)}`,
  'bun-ww': `<path d="M10 40c0-14 10-22 22-22s22 8 22 22z" fill="${C.bean}" ${s()}/><rect x="10" y="40" width="44" height="10" rx="5" fill="${C.grain}" ${s()}/>${dots([[24, 30], [32, 26], [40, 31]], C.cream, 1.4)}`,
  challah: `<path d="M8 40c0-8 6-12 12-12 2-6 8-8 12-8s10 2 12 8c6 0 12 4 12 12 0 6-6 10-12 10H20c-6 0-12-4-12-10z" fill="${C.orange}" ${s()}/><path d="M20 28c4 6 4 14 0 22M32 20c4 8 4 22 0 30M44 28c-4 6-4 14 0 22" fill="none" ${thin}/>${dots([[26, 32], [38, 30], [30, 42], [40, 42]], C.cream, 1.2)}`,
  phyllo: `<path d="M10 46l8-20h38l-8 20z" fill="${C.cream}" ${s()}/><path d="M12 42l8-20h36" fill="none" ${thin}/><path d="M14 38l8-20h36l-2 4" fill="${C.white}" ${s()}/>`,
  'puff-pastry': `<rect x="12" y="22" width="40" height="28" rx="4" fill="${C.grain}" ${s()}/><path d="M12 30h40M12 38h40M12 44h40" fill="none" stroke="${C.mustard}" stroke-width="1.6"/>`,
  // vegetables
  potato: `<path d="M12 36c-2-12 10-20 22-20 12 0 20 8 18 18-2 12-12 18-22 18S14 46 12 36z" fill="${C.sand}" ${s()}/>${dots([[24, 30], [36, 26], [40, 40], [26, 42]], C.choco, 1.4)}`,
  'sweet-potato': `<path d="M8 38c4-12 18-20 32-18 10 2 16 8 14 14-2 8-14 14-28 14S6 46 8 38z" fill="${C.salmon}" ${s()}/><path d="M18 34c4-2 8-3 12-2M30 42c4 0 8-1 11-3" fill="none" ${thin}/>`,
  tomato: `<circle cx="32" cy="36" r="19" fill="${C.red}" ${s()}/><path d="M32 18l-4-4M32 18l5-4M32 18l-7 2M32 18l7 2" stroke="${C.leaf}" stroke-width="3" stroke-linecap="round"/><path d="M22 30c1-4 4-6 7-7" fill="none" stroke="${C.blush}" stroke-width="2.6" stroke-linecap="round"/>`,
  'crushed-tomatoes': can(C.red) + `<circle cx="32" cy="40" r="5.5" fill="${C.white}" ${thin}/><circle cx="32" cy="40" r="3.2" fill="${C.red}"/>`,
  'tomato-paste': `<path d="M18 26v22c0 3 6 5 14 5s14-2 14-5V26" fill="${C.red}" ${s()}/><ellipse cx="32" cy="26" rx="14" ry="5" fill="${C.grey}" ${s()}/><rect x="22" y="34" width="20" height="9" rx="2" fill="${C.white}" ${thin}/>`,
  cucumber: `<path d="M12 48c-4-4 0-10 6-14l22-16c6-4 12-2 12 4 0 4-4 8-8 10L22 46c-4 3-8 4-10 2z" fill="${C.leaf}" ${s()}/><path d="M20 40l20-14" stroke="${C.lime}" stroke-width="2.4" stroke-linecap="round"/>${dots([[22, 44], [30, 37], [38, 31], [44, 25]], C.lime, 1.1)}`,
  onion: bulb(C.sand),
  shallot: bulb(C.plum),
  garlic: `<path d="M32 10c0 8 20 12 20 28 0 10-9 16-20 16S12 48 12 38c0-16 20-20 20-28z" fill="${C.white}" ${s()}/><path d="M32 18c-6 8-10 16-10 30M32 18c6 8 10 16 10 30M32 22v30" fill="none" ${thin}/><path d="M28 54l-2 4M32 54v4M36 54l2 4" ${thin}/>`,
  'spring-onion': `<path d="M30 58V30c0-8-6-16-10-22M34 58V28c0-8 4-14 10-20M32 30V8" fill="none" stroke="${C.leaf}" stroke-width="5" stroke-linecap="round"/><path d="M30 58V30c0-8-6-16-10-22M34 58V28c0-8 4-14 10-20M32 30V8" fill="none" ${s('stroke-width="1"')}/><ellipse cx="32" cy="52" rx="6" ry="7" fill="${C.white}" ${s()}/>`,
  leek: `<path d="M26 58V34h12v24z" fill="${C.white}" ${s()}/><path d="M26 34l-8-26h8l6 18 6-18h8l-8 26z" fill="${C.leaf}" ${s()}/><path d="M28 34h8" ${thin}/>`,
  'red-pepper': pepper(C.red),
  'yellow-pepper': pepper(C.yellow),
  chili: `<path d="M44 14c-4 2-4 6-2 8-8 6-18 18-26 30-2 4 2 6 6 2 12-10 22-22 24-30 2-2 0-8-2-10z" fill="${C.red}" ${s()}/><path d="M44 14c2-4 6-6 10-6" fill="none" stroke="${C.leaf}" stroke-width="4" stroke-linecap="round"/><path d="M44 14c2-4 6-6 10-6" fill="none" ${s('stroke-width="1"')}/>`,
  zucchini: `<path d="M10 46c-2-4 2-8 8-12l24-16c6-4 12-2 12 2 0 4-4 8-8 11L20 48c-4 2-8 2-10-2z" fill="${C.moss}" ${s()}/><path d="M48 16l6-6" ${s('stroke-width="4"')}/><path d="M18 42l26-18" stroke="${C.lime}" stroke-width="2" stroke-linecap="round"/>`,
  eggplant: `<path d="M40 22c10 4 14 16 8 26-6 10-20 12-28 6s-6-16 2-22c6-4 8-10 18-10z" fill="${C.plum}" ${s()}/><path d="M38 20c2-4 6-8 10-8M34 22c4-2 10-2 12 2" fill="${C.leaf}" ${s()}/><path d="M24 40c2-4 6-8 10-9" fill="none" stroke="${C.lav}" stroke-width="2.4" stroke-linecap="round"/>`,
  carrot: `<path d="M38 22l-26 32c-2 2 0 4 2 3l34-24c4-4 2-10-2-12-3-1-6-1-8 1z" fill="${C.orange}" ${s()}/><path d="M44 20c0-6 2-10 6-12M46 22c4-4 8-6 12-5M44 20c-3-4-4-8-2-12" fill="none" stroke="${C.leaf}" stroke-width="3" stroke-linecap="round"/><path d="M26 40l4 3M32 33l4 3" ${thin}/>`,
  broccoli: `<path d="M28 58l2-16h6l2 16z" fill="${C.lime}" ${s()}/><circle cx="22" cy="30" r="9" fill="${C.leaf}" ${s()}/><circle cx="42" cy="30" r="9" fill="${C.leaf}" ${s()}/><circle cx="32" cy="22" r="10" fill="${C.leaf}" ${s()}/><circle cx="32" cy="36" r="8" fill="${C.leaf}" ${s()}/>`,
  cauliflower: `<path d="M10 40c4 10 14 14 22 14s18-4 22-14c-4-2-8 0-10 2H20c-2-2-6-4-10-2z" fill="${C.leaf}" ${s()}/><circle cx="22" cy="32" r="9" fill="${C.cream}" ${s()}/><circle cx="42" cy="32" r="9" fill="${C.cream}" ${s()}/><circle cx="32" cy="24" r="10" fill="${C.cream}" ${s()}/><circle cx="32" cy="38" r="8" fill="${C.cream}" ${s()}/>`,
  mushrooms: `<path d="M26 34h12l2 18c0 3-4 5-8 5s-8-2-8-5z" fill="${C.cream}" ${s()}/><path d="M8 36c0-14 10-22 24-22s24 8 24 22z" fill="${C.clay}" ${s()}/>${dots([[22, 26], [34, 22], [44, 30]], C.sand, 2.2)}`,
  spinach: leafy(C.leaf, C.lime),
  kale: `<path d="M32 58c-14-6-22-18-20-30l4 2 0-6 5 2 1-6 5 3 3-6 3 6 5-3 1 6 5-2v6l4-2c2 12-6 24-20 30z" fill="${C.moss}" ${s()}/><path d="M32 58V22M32 34l-8-6M32 34l8-6M32 46l-10-6M32 46l10-6" fill="none" stroke="${C.lime}" stroke-width="1.8" stroke-linecap="round"/>`,
  lettuce: `<path d="M12 38c-4-10 4-20 12-20 2-6 14-8 18-2 8-2 14 8 10 16 4 6 0 16-8 18H22c-8-2-12-6-10-12z" fill="${C.lime}" ${s()}/><path d="M22 30c4 4 4 12 0 18M32 24c4 6 4 18 0 26M42 30c-4 4-4 12 0 18" fill="none" stroke="${C.leaf}" stroke-width="1.8" stroke-linecap="round"/>`,
  cabbage: `<circle cx="32" cy="34" r="21" fill="${C.lime}" ${s()}/><path d="M20 22c-4 8-4 20 2 28M44 22c4 8 4 20-2 28M32 13c-6 8-8 26 0 42" fill="none" stroke="${C.leaf}" stroke-width="1.8" stroke-linecap="round"/>`,
  'red-cabbage': `<circle cx="32" cy="34" r="21" fill="${C.plum}" ${s()}/><path d="M20 22c-4 8-4 20 2 28M44 22c4 8 4 20-2 28M32 13c-6 8-8 26 0 42" fill="none" stroke="${C.lav}" stroke-width="1.8" stroke-linecap="round"/>`,
  'green-beans': [[-20, 0], [0, 0], [20, 0]].map(([d]) => `<path d="M${18 + d / 2} 54c4-14 10-28 22-40" transform="translate(${d / 2} 0)" fill="none" stroke="${C.leaf}" stroke-width="6" stroke-linecap="round"/><path d="M${18 + d / 2} 54c4-14 10-28 22-40" transform="translate(${d / 2} 0)" fill="none" ${s('stroke-width="1"')}/>`).join(''),
  peas: `<path d="M8 40c6-14 22-22 40-22 6 0 8 4 4 8-8 10-22 18-36 18-6 0-10-2-8-4z" fill="${C.leaf}" ${s()}/>${pile(C.lime, [[20, 36], [28, 32], [36, 28], [44, 25]], 4)}`,
  corn: `<path d="M24 54c-6-10-6-30 8-44 14 14 14 34 8 44z" fill="${C.yellow}" ${s()}/><path d="M26 20h12M24 28h16M23 36h18M24 44h16M32 12v42M27 14v38M37 14v38" fill="none" stroke="${C.mustard}" stroke-width="1.4"/><path d="M24 54c-8-6-12-18-10-28 6 6 10 16 10 28zM40 54c8-6 12-18 10-28-6 6-10 16-10 28z" fill="${C.leaf}" ${s()}/>`,
  pumpkin: `<path d="M32 18c-16-2-24 8-24 20s10 18 24 18 24-6 24-18-8-22-24-20z" fill="${C.orange}" ${s()}/><path d="M22 22c-4 8-4 24 2 32M42 22c4 8 4 24-2 32M32 18v38" fill="none" ${thin}/><path d="M32 18c0-6 2-9 6-11" fill="none" stroke="${C.moss}" stroke-width="4" stroke-linecap="round"/>`,
  beet: `<path d="M32 24c12 0 18 8 16 18-2 8-8 12-16 18-8-6-14-10-16-18-2-10 4-18 16-18z" fill="${C.wine}" ${s()}/><path d="M28 24c-4-6-10-10-14-10 2 6 8 10 14 10zM36 24c4-8 10-12 14-12-2 6-8 12-14 12zM32 24V8" fill="${C.leaf}" ${s()}/>`,
  celery: `<path d="M20 58l4-38M30 58V18M40 58l-4-38" fill="none" stroke="${C.lime}" stroke-width="7" stroke-linecap="round"/><path d="M20 58l4-38M30 58V18M40 58l-4-38" fill="none" ${s('stroke-width="1"')}/><path d="M24 18c-4-4-6-10-4-12 4 2 6 8 4 12zM30 16c0-6 2-10 6-12 2 4 0 10-6 12zM36 18c4-4 8-6 12-4-2 4-8 6-12 4z" fill="${C.leaf}" ${s()}/>`,
  olives: `<ellipse cx="22" cy="36" rx="9" ry="12" transform="rotate(-20 22 36)" fill="${C.olive}" ${s()}/><ellipse cx="40" cy="34" rx="9" ry="12" transform="rotate(15 40 34)" fill="${C.dark}" ${s()}/><circle cx="24" cy="33" r="2.4" fill="${C.red}"/><path d="M40 22c2-6 6-10 12-12" fill="none" ${thin}/>`,
  okra: `<path d="M38 12c4 0 6 2 6 6-2 14-10 28-18 36-2 2-4 0-4-2 0-14 6-30 12-38 1-1 2-2 4-2z" fill="${C.leaf}" ${s()}/><path d="M38 18c-4 10-8 22-12 32M42 20c-4 10-8 20-14 30" fill="none" stroke="${C.lime}" stroke-width="1.6" stroke-linecap="round"/><path d="M40 12l4-6" ${s('stroke-width="3"')}/>`,
  artichoke: `<path d="M32 54c-12-2-20-12-20-22 6 2 10 6 12 10 0-10 4-18 8-24 4 6 8 14 8 24 2-4 6-8 12-10 0 10-8 20-20 22z" fill="${C.sage}" ${s()}/><path d="M24 42c4 4 6 8 8 12M40 42c-4 4-6 8-8 12" fill="none" ${thin}/><path d="M32 54v6" ${s('stroke-width="3"')}/>`,
  kohlrabi: `<circle cx="32" cy="38" r="17" fill="${C.lime}" ${s()}/><path d="M26 22l-6-14M32 21V6M38 22l6-14" fill="none" stroke="${C.leaf}" stroke-width="3" stroke-linecap="round"/><path d="M22 36c2-4 4-6 8-7" fill="none" stroke="${C.white}" stroke-width="2.4" stroke-linecap="round"/>`,
  // fruit
  avocado: `<path d="M32 8c10 0 16 14 18 26 2 14-6 22-18 22s-20-8-18-22c2-12 8-26 18-26z" fill="${C.moss}" ${s()}/><path d="M32 14c7 0 11 11 12 20 1 10-4 16-12 16s-13-6-12-16c1-9 5-20 12-20z" fill="${C.lime}" ${thin}/><circle cx="32" cy="38" r="7" fill="${C.choco}" ${s()}/>`,
  banana: `<path d="M12 18c-2 18 10 34 34 32 4 0 6-4 2-6-18-2-28-12-29-28 0-3-6-3-7 2z" fill="${C.yellow}" ${s()}/><path d="M12 18l-2-6" ${s('stroke-width="4"')}/><path d="M18 26c2 10 10 18 22 21" fill="none" stroke="${C.mustard}" stroke-width="1.6" stroke-linecap="round"/>`,
  apple: `<path d="M32 20c-6-4-20-4-20 12 0 14 10 24 16 22 2-1 6-1 8 0 6 2 16-8 16-22 0-16-14-16-20-12z" fill="${C.red}" ${s()}/><path d="M32 20c0-6 2-10 4-12" fill="none" ${s()}/><path d="M34 14c4-6 10-6 12-4-2 4-8 6-12 4z" fill="${C.leaf}" ${s()}/><path d="M20 30c1-4 4-6 6-6" fill="none" stroke="${C.blush}" stroke-width="2.6" stroke-linecap="round"/>`,
  strawberries: `<path d="M32 56c-10-6-20-18-18-28 2-6 8-8 18-6 10-2 16 0 18 6 2 10-8 22-18 28z" fill="${C.red}" ${s()}/><path d="M20 22c4-6 8-6 12-2 4-4 8-4 12 2-6 2-18 2-24 0z" fill="${C.leaf}" ${s()}/>${dots([[24, 32], [32, 30], [40, 32], [28, 40], [36, 40], [32, 48]], C.yellow, 1.3)}`,
  blueberries: `${pile(C.berry, [[22, 40], [42, 40], [32, 28], [32, 46]], 9)}${[[22, 40], [42, 40], [32, 28], [32, 46]].map(([x, y]) => `<path d="M${x - 2} ${y - 2}l4 4M${x + 2} ${y - 2}l-4 4" ${s('stroke-width="1.4"')}/>`).join('')}`,
  lemon: `<path d="M10 34c0-4 2-6 4-6 4-8 12-12 18-12s14 4 18 12c2 0 4 2 4 6s-2 6-4 6c-4 8-12 12-18 12s-14-4-18-12c-2 0-4-2-4-6z" fill="${C.yellow}" ${s()}/><path d="M20 30c2-4 6-6 10-6" fill="none" stroke="${C.white}" stroke-width="2.4" stroke-linecap="round"/>`,
  'lemon-juice': cut(C.yellow, C.cream, [0, 60, 120, 180, 240, 300].map((a) => `<path d="M32 34L${(32 + 15 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(34 + 15 * Math.sin((a * Math.PI) / 180)).toFixed(1)}" stroke="${C.yellow}" stroke-width="1.8"/>`).join('')),
  orange: `<circle cx="32" cy="36" r="19" fill="${C.orange}" ${s()}/><path d="M32 17c2-4 6-6 10-5-2 4-6 6-10 5z" fill="${C.leaf}" ${s()}/>${dots([[24, 30], [38, 28], [40, 42], [28, 44]], C.terra, 1.2)}`,
  mango: `<path d="M18 46c-8-10-4-26 10-32 12-4 24 2 24 14 0 16-18 30-34 18z" fill="${C.orange}" ${s()}/><path d="M18 46c-6-8-4-20 4-26" fill="none" stroke="${C.yellow}" stroke-width="4" stroke-linecap="round"/><path d="M40 14c2-4 6-6 10-5-2 4-6 6-10 5z" fill="${C.leaf}" ${s()}/>`,
  pomegranate: `<circle cx="32" cy="36" r="19" fill="${C.wine}" ${s()}/><path d="M26 18l2-8 4 4 4-4 2 8z" fill="${C.wine}" ${s()}/>${dots([[26, 32], [34, 30], [40, 38], [30, 42], [24, 40]], C.rose, 2)}`,
  dates: `<ellipse cx="22" cy="36" rx="9" ry="14" transform="rotate(-20 22 36)" fill="${C.choco}" ${s()}/><ellipse cx="42" cy="34" rx="9" ry="14" transform="rotate(15 42 34)" fill="${C.bean}" ${s()}/><path d="M20 28c2 4 2 10 0 14M42 26c-2 4-2 10 0 14" fill="none" stroke="${C.sand}" stroke-width="1.4" stroke-linecap="round"/>`,
  raisins: `${plateUnder}${PILE.slice(0, 7).map(([x, y]) => `<path d="M${x - 4} ${y}c0-3 2-4 4-4s4 1 4 4-2 4-4 4-4-1-4-4z" fill="${C.plum}" ${s('stroke-width="1.4"')}/>`).join('')}`,
  cranberries: `${plateUnder}${PILE.slice(0, 7).map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3.2" fill="${C.red}" ${s('stroke-width="1.4"')}/>`).join('')}`,
  // herbs
  parsley: sprig(C.leaf, 'flat'),
  cilantro: sprig(C.lime, 'flat'),
  mint: sprig(C.moss, 'round'),
  dill: sprig(C.leaf, 'feather'),
  basil: sprig(C.leaf, 'big'),
  // spices
  ginger: `<path d="M10 38c0-6 6-8 10-6 2-6 8-8 12-4 4-4 12-2 12 4 6 0 10 6 8 12-2 4-6 6-10 4-4 4-12 4-14 0-6 2-12 0-14-4-2 0-4-2-4-6z" fill="${C.grain}" ${s()}/><path d="M22 36c2-2 4-2 6 0M36 34c2-2 4-2 6 0" fill="none" ${thin}/>`,
  nutmeg: shaker(C.bean),
  vanilla: bottle(C.choco, C.dark, C.cream),
  salt: shaker(C.white, C.sky),
  pepper: `<path d="M24 6h16l-2 10H26z" fill="${C.dark}" ${s()}/><path d="M22 16h20l-2 38c0 2-2 4-4 4h-8c-2 0-4-2-4-4z" fill="${C.choco}" ${s()}/>${dots([[29, 30], [34, 36], [30, 44], [35, 48]], C.dark, 1.6)}`,
  paprika: shaker(C.red),
  turmeric: shaker(C.mustard),
  cinnamon: `<path d="M12 44l32-28c3-3 8 2 5 5L17 49c-3 3-8-2-5-5z" fill="${C.bean}" ${s()}/><path d="M20 50l32-28c3-3 8 2 5 5L25 55c-3 3-8-2-5-5z" fill="${C.choco}" ${s()}/>`,
  oregano: shaker(C.olive),
  thyme: shaker(C.moss),
  'garlic-powder': shaker(C.cream),
  'onion-powder': shaker(C.sand),
  cumin: shaker(C.clay),
  'chili-flakes': shaker(C.terra) + dots([[27, 38], [35, 42], [30, 48], [37, 50]], C.red, 1.4),
  sumac: shaker(C.wine),
  zaatar: shaker(C.olive) + dots([[27, 38], [35, 42], [30, 48], [37, 50]], C.cream, 1.3),
  baharat: shaker(C.choco),
  hawaij: shaker(C.mustard) + dots([[27, 38], [35, 42], [30, 48], [37, 50]], C.bean, 1.2),
  // sweet
  honey: jar(C.mustard, C.clay) + `<path d="M30 36h4" stroke="${C.mustard}" stroke-width="3" stroke-linecap="round"/>`,
  silan: bottle(C.choco, C.bean, C.grain),
  cocoa: can(C.choco, C.sand) + `<rect x="24" y="35" width="16" height="10" rx="2" fill="${C.white}" ${thin}/>`,
  sugar: `${bowl(C.sky, C.white)}<rect x="22" y="22" width="7" height="7" rx="1" fill="${C.white}" ${thin}/><rect x="31" y="19" width="7" height="7" rx="1" fill="${C.white}" ${thin}/><rect x="37" y="25" width="7" height="7" rx="1" fill="${C.white}" ${thin}/>`,
  'dark-chocolate': `<rect x="14" y="10" width="36" height="46" rx="4" fill="${C.choco}" ${s()}/><path d="M14 22h36M14 34h36M14 46h36M26 10v46M38 10v46" stroke="${C.dark}" stroke-width="1.8"/><path d="M14 40l36-14v30H14z" fill="${C.lav}" ${s()}/>`,
  halva: `<path d="M10 30l20-8 24 6v16l-20 8-24-6z" fill="${C.grain}" ${s()}/><path d="M10 30l24 6 20-8M34 36v16" fill="none" ${s()}/><path d="M14 40c4-2 8 2 12 0M38 42c4-2 8-2 12-6" fill="none" stroke="${C.choco}" stroke-width="1.8" stroke-linecap="round"/>`,
  // sauces, stock
  'mayo-light': jar(C.cream, C.sky, C.white),
  amba: jar(C.orange, C.moss, C.yellow),
  mustard: jar(C.yellow, C.mustard, C.white),
  'soy-sauce': bottle(C.dark, C.red, C.white),
  vinegar: bottle(C.white, C.sky, C.sky),
  balsamic: bottle(C.wine, C.dark, C.cream),
  'chicken-broth': carton(C.mustard) + `<path d="M26 40c0-4 4-6 8-4l4-2v6l-4-1c-2 3-8 3-8 1z" fill="${C.white}" ${thin}/>`,
  broth: carton(C.leaf) + `<path d="M28 44c0-4 2-6 6-8" fill="none" stroke="${C.white}" stroke-width="2.4" stroke-linecap="round"/>`,
};

/** One picture per group, for an ingredient without its own. */
const GROUP_ART: Record<IngGroup, string> = {
  poultry: ING_ART['chicken-breast'],
  meat: ING_ART['beef-sirloin'],
  fish: ING_ART['sea-bream'],
  egg: ING_ART.egg,
  dairy: tub(C.sky),
  legume: ING_ART['chickpeas-cooked'],
  grain: bag(C.grain, wheat(32, 36)),
  veg: leafy(C.leaf, C.lime),
  fruit: ING_ART.apple,
  fat: bottle(C.yellow, C.mustard),
  nut: ING_ART.almonds,
  spice: shaker(C.clay),
  herb: sprig(C.leaf, 'flat'),
  sauce: jar(C.terra, C.clay),
  sweet: jar(C.mustard, C.clay),
  other: jar(C.sand, C.clay),
};

export function ingArtSvg(id: string, group?: IngGroup) {
  return ING_ART[id] ?? (group ? GROUP_ART[group] : GROUP_ART.other) ?? steam;
}

export function IngArt({ id, group, size }: { id: string; group?: IngGroup; size: number }) {
  return (
    <svg className="kt-ing-art" viewBox="-4 -4 72 72" width={size} height={size} aria-hidden="true">
      <g filter="url(#bloom-sticker)" dangerouslySetInnerHTML={{ __html: ingArtSvg(id, group) }} />
    </svg>
  );
}

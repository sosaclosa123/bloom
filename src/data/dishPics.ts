// A drawn picture for every Kitchen recipe (owner, Dec 2026, demo D: "tiles
// with a real picture per dish"). Each picture shows how the dish really
// looks: its pan / pot / plate and its main ingredients (dishKit.ts).
// Loaded with the recipes (lazy chunk). Own recipes get a picture built from
// their ingredients (autoPic).
import type { Art, Recipe } from './recipes';
import type { Ingredient } from './ingredients';
import {
  almond,
  avocadoSlice,
  appleSlice,
  at,
  babyPotato,
  ball,
  bananaSlice,
  beefChunk,
  beetCube,
  block,
  blueberry,
  board,
  bowl,
  breadSlice,
  broccoli,
  C,
  carrotCoin,
  cauli,
  cherryTomato,
  chickenBreast,
  chickenStrip,
  chickenThigh,
  chunk,
  cookie,
  corn,
  cube,
  cucCube,
  cucSlice,
  date,
  dollop,
  dots,
  drizzle,
  each,
  egg,
  eggBrown,
  eggHalf,
  eggplantHalf,
  eggplantSlice,
  falafel,
  feta,
  flecks,
  fried,
  fry,
  glass,
  glazedThigh,
  GREEN,
  greenBean,
  groundMeat,
  kebab,
  latke,
  lemonSlice,
  lemonWedge,
  lettuce,
  liver,
  mangoCube,
  mash,
  meatball,
  melted,
  mound,
  mushroom,
  oil,
  olive,
  oliveGreen,
  omelette,
  onionRing,
  orangeSlice,
  pan,
  pancakes,
  patty,
  peas,
  penne,
  pepperCube,
  pepperStrip,
  pitaPocket,
  pitaRound,
  pitaTri,
  plate,
  platter,
  pom,
  pot,
  potatoCube,
  ptitim,
  pumpkinCube,
  RED,
  rice,
  salmon,
  schnitzel,
  shreds,
  spaghetti,
  spread,
  spread_,
  st,
  steakSlice,
  stick,
  steam,
  strawberry,
  tomatoCube,
  tomatoSlice,
  tray,
  tunaChunk,
  walnut,
  wedge,
  whiteFish,
  wholeFish,
  wraps,
  YELLOW,
  zucchiniRound,
  slicedSteak,
  wholeCauli,
  matzoBall,
  kubbeh,
  cabbageRoll,
  parchment,
  type Pt,
} from './dishKit';

// ---------------------------------------------------------------- small helpers
const herbs = (n: number, cx: number, cy: number, rx: number, ry: number, seed = 0, c = '#4f9e3a') => flecks(spread(n, cx, cy, rx, ry, seed), c);
const paprika = (n: number, cx: number, cy: number, rx: number, ry: number, seed = 0) => dots(spread(n, cx, cy, rx, ry, seed), '#c0392b', 0.9);
const sesame = (n: number, cx: number, cy: number, rx: number, ry: number, seed = 0) => flecks(spread(n, cx, cy, rx, ry, seed), '#f7ecd0', 1.1, 0.6);
const zaatar = (n: number, cx: number, cy: number, rx: number, ry: number, seed = 0) =>
  flecks(spread(n, cx, cy, rx, ry, seed), '#7d8a3a', 1.1, 0.8) + dots(spread(Math.ceil(n / 2), cx, cy, rx, ry, seed + 2), '#a07a4a', 0.6);
const pts = (...p: number[]): Pt[] => p.reduce<Pt[]>((a, v, i) => (i % 2 ? (a[a.length - 1].push(v), a) : (a.push([v] as unknown as Pt), a)), []);
/** Israeli salad: tomato + cucumber cubes (+ extra) in a small heap. */
const chopped = (cx: number, cy: number, rx: number, ry: number, n = 10, seed = 0, extra: string[] = []) => {
  const items = [tomatoCube, cucCube, ...extra];
  return each(spread(n, cx, cy, rx, ry, seed), (i) => items[i % items.length]);
};
const tahini = (d: string) => drizzle(d);
const silan = (d: string) => drizzle(d, '#7a3f1f', '#4e2612', 1.8);
const honey = (d: string) => drizzle(d, '#f0b545', '#c98a2a', 1.8);

// Dishes that need their own shapes.
const muffin = (bits: string[]) =>
  `<path d="M-9 3q-1-12 9-12t9 12z" fill="#f2cf6a" ${st(1.2)}/><path d="M-9 3h18l-1.6 6h-14.8z" fill="#e3b04f" ${st(1.2)}/>${bits.map((c, i) => `<circle cx="${[-4, 2, 5, -1][i % 4]}" cy="${[-3, -5, 0, 0][i % 4]}" r="1.4" fill="${c}"/>`).join('')}`;
const toast = (top: string, c = '#e9c995') => `<path d="M-15 12v-17c0-8 6-12 15-12s15 4 15 12v17z" fill="#b98447" ${st(1.3)}/><path d="M-12.6 10v-14.6c0-6.6 5-9.6 12.6-9.6s12.6 3 12.6 9.6v14.6z" fill="${c}"/>${top}`;
const stuffedPepper = (fill: string, c = RED) =>
  `<path d="M-9 -2c-3 4-2 12 2 14 3 2 11 2 14 0 4-2 5-10 2-14z" fill="${c}" ${st(1.2)}/><ellipse cx="0" cy="-2" rx="9" ry="4.4" fill="${c}" ${st(1.2)}/><ellipse cx="0" cy="-2" rx="7.2" ry="3.2" fill="${fill}"/>${dots(spread(5, 0, -2.2, 5, 2, 1), '#8a4b32', 0.9)}<path d="M-3 3q-1 4 0 7M4 3q1 4 0 7" stroke="#ffffff" stroke-width="1" opacity=".35" fill="none" stroke-linecap="round"/>`;
const burger = (patty_ = '#7a4128') =>
  `<path d="M22 46a38 20 0 0 1 76 0z" fill="#e0a45a" ${st(1.6)}/>${flecks(pts(42, 34, 54, 30, 66, 32, 78, 36, 50, 40, 70, 40), '#fbf1d8', 1.6, 0.8)}<path d="M20 47q8 6 16 0t16 0 16 0 16 0 16 0" fill="#9ccc65" ${st(1.3)}/><rect x="24" y="48" width="72" height="5" rx="2" fill="#e0442f" ${st(1.1)}/><rect x="20" y="53" width="80" height="10" rx="5" fill="${patty_}" ${st(1.5)}/><path d="M24 63h72v3a7 7 0 0 1-7 7H31a7 7 0 0 1-7-7z" fill="#e0a45a" ${st(1.6)}/>`;
const skewer = (items: string, y = 50) => `<path d="M10 ${y + 4}L112 ${y - 6}" stroke="#b98447" stroke-width="2.2" stroke-linecap="round"/>${items}`;

// Batch 4 shapes (soups, pies, pastry, sweets).
const leaf = (c = '#58a63c') => `<path d="M-4 1q0-5 4-5t4 5q-4 2-8 0z" fill="${c}" ${st(0.7)}/>`;
const chickpea = `<circle r="2.8" fill="#e8c78e" ${st(0.6)}/><circle cx="-.8" cy="-.8" r=".8" fill="#f6e2b8"/>`;
const whiteBean = `<ellipse rx="2.9" ry="1.9" fill="#f6efe0" ${st(0.5)}/>`;
const salmonCube = cube('#f29a76', '#fbd3c0', 3.6);
const okra = `<path d="M-9 0q3-3.4 9-3.4l8 3.4-8 3.4q-6 0-9-3.4z" fill="#6f9e3a" ${st(0.9)}/><path d="M-6 0h11" stroke="#9cc970" stroke-width=".9" stroke-linecap="round"/><rect x="-11" y="-2" width="2.6" height="4" rx="1" fill="#8aa04a" ${st(0.6)}/>`;
const artichoke = `<path d="M-7 2q-1-7 7-8 8 1 7 8-7 3.4-14 0z" fill="#c9cf8a" ${st(1)}/><path d="M-4-1q4-3 8 0M-5 1.5q5-2.4 10 0" stroke="#a8b060" stroke-width=".8" fill="none"/>`;
const fava = `<ellipse rx="3.2" ry="2.3" fill="#8fbf5a" ${st(0.6)}/><path d="M-1.6-.6q1.6-.8 3 0" stroke="#c4e39a" stroke-width=".7" fill="none"/>`;
const spinach = `<path d="M-5 1q1-5 6-5 4 1 3 5-4 3-9 0z" fill="#2f7a2a" ${st(0.7)}/><path d="M-3 1h6" stroke="#5aa64a" stroke-width=".7"/>`;
const macaroni = `<path d="M-3.4 2.4a3.6 3.6 0 0 1 3.6-5.6" stroke="#9a6a1a" stroke-width="3.8" fill="none" stroke-linecap="round"/><path d="M-3.4 2.4a3.6 3.6 0 0 1 3.6-5.6" stroke="#f6c94a" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
/** Cheese boureka: a puff-pastry triangle with sesame. */
const borekaTri = `<path d="M-12 6.5L0-9l12 15.5q-12 3-24 0z" fill="#e3a850" ${st(1.2)}/><path d="M-6 3.4L0-4.4M1.6 5V-2.4" stroke="#c98a3a" stroke-width="1" stroke-linecap="round"/><path d="M-9 4.6l7.6-9.6" stroke="#f4cf86" stroke-width="1.4" stroke-linecap="round"/>${flecks(spread(7, 0, 0, 6, 3, 1), '#fbf1d8', 1, 0.55)}`;
/** Potato boureka: a puff-pastry square with sesame. */
const borekaSquare = `<rect x="-11" y="-7" width="22" height="14" rx="4" fill="#e0a248" ${st(1.2)}/><path d="M-8 3.6h16" stroke="#c98a3a" stroke-width="1" stroke-linecap="round"/><path d="M-8-3.6h11" stroke="#f4cf86" stroke-width="1.4" stroke-linecap="round"/>${flecks(spread(8, 0, 0, 8, 4, 2), '#fbf1d8', 1, 0.55)}`;
/** Half a pressed cheese toast (cut corner to corner), cheese at the cut. */
const toastHalf = `<path d="M-12 10V-10L12 10z" fill="#c98a42" ${st(1.3)}/><path d="M-9.8 8.2V-5.8L6.6 8.2z" fill="#e6b468"/><path d="M-9 2.6l4-4M-9 8l8-8M-2.6 8l4-4" stroke="#9a5f2a" stroke-width="1.2" stroke-linecap="round"/><path d="M-11-8l21.6 17.8" stroke="#f6c535" stroke-width="2.6" stroke-linecap="round"/>`;
/** Rolled cheese blintz. */
const blintz = `<rect x="-15" y="-5.5" width="30" height="11" rx="4.5" fill="#efcf8a" ${st(1.2)}/><path d="M-15 .6h30" stroke="#d9a85a" stroke-width="1"/><path d="M-10-2.8h8M4 3h7" stroke="#fbe7b8" stroke-width="1.4" stroke-linecap="round"/>${dots(pts(-6, 2.6, 6, -2.6, 10, 2.4), '#c98a3a', 0.9)}`;
/** Sufganiya: golden doughnut, pale band, jam on top, a little sugar. */
const sufganiya = `<ellipse rx="9" ry="7" fill="#d48a3a" ${st(1.2)}/><path d="M-8.8 1.2q8.8 4 17.6 0v1.8q-8.8 4-17.6 0z" fill="#f3e3c4"/><path d="M-5-3.6q3-2 6-1.6" stroke="#e8a858" stroke-width="1.4" fill="none" stroke-linecap="round"/><ellipse cy="-3.4" rx="3.4" ry="2.1" fill="#c8202f" ${st(0.8)}/>${dots(pts(-5, -1, 5, -1.4, 6, -4, -6, -4), '#ffffff', 0.7)}`;
const macaroon = `<path d="M-6.5 4q-1-10 6.5-11 7.5 1 6.5 11q-6.5 2.4-13 0z" fill="#f6ecd6" ${st(1)}/><path d="M-2-6q2-1.4 4 0M-4-1h2M1-3h3M-3 2h3M2 1h2" stroke="#dcc49a" stroke-width=".9" stroke-linecap="round"/><path d="M-1.4-7q1.4-.9 2.8.2" stroke="#d9a050" stroke-width="1.6" stroke-linecap="round"/>`;
/** Date half dipped in dark chocolate with pistachio crumbs. */
const chocoDate = `<ellipse rx="7.2" ry="3.9" fill="#6e3a1e" ${st(0.9)}/><path d="M0-3.9a7.2 3.9 0 0 1 0 7.8q-1.6-2 0-3.9t0-3.9z" fill="#3b2418"/>${dots(pts(3, -1.2, 4.6, 1, 2, 1.6), '#9cc95a', 0.7)}<path d="M-5-1.2q2-1.2 4-.8" stroke="#a0623a" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
/** Slice of a loaf cake (banana bread). */
const loafSlice = `<path d="M-11 8v-11q0-6 11-6t11 6v11z" fill="#8a4f24" ${st(1.2)}/><path d="M-9 6.4v-9q0-4.4 9-4.4t9 4.4v9z" fill="#c98f52"/>${dots(pts(-4, -1, 3, -3, 4, 3, -3, 4, 0, 1), '#7a4a24', 0.9)}`;
/** Diamond piece of semolina cake with an almond. */
const basbousa = `<path d="M0-6l8 6-8 6-8-6z" fill="#e3a848" ${st(0.9)}/><path d="M-4.4-1.6l4.4-3.2" stroke="#f4cf86" stroke-width="1" stroke-linecap="round"/>${at(0, 0.4, almond, 0.55, 90)}`;

type Pic = () => string;

export const DISH_PICS: Record<string, Pic> = {
  // ---------- breakfast & eggs
  shakshuka: () =>
    pan(C.sauce, each(pts(30, 52, 44, 38, 70, 50, 52, 62, 80, 36), pepperCube('#b8302a'), 0.9) + at(38, 44, egg, 1.15) + at(66, 34, egg, 1.15) + at(62, 58, egg, 1.15) + herbs(9, 55, 47, 34, 24, 1)),
  'green-shakshuka': () =>
    pan(C.green, each(pts(26, 46, 40, 62, 78, 52, 50, 28, 84, 38), feta, 1.2) + each(pts(32, 34, 72, 64, 46, 54), zucchiniRound, 1.1) + at(40, 42, egg, 1.15) + at(67, 35, egg, 1.15) + at(60, 57, egg, 1.15) + herbs(9, 55, 47, 34, 24, 2, '#3d7f2c')),
  'herb-omelette-salad': () => plate(at(46, 52, omelette('#3d7f2c'), 1.15) + chopped(88, 52, 10, 7, 10, 1) + herbs(4, 88, 50, 8, 4, 2)),
  'overnight-oats': () =>
    glass(
      [
        ['#e9dcc0', 22],
        ['#f8f3e8', 8],
        ['#7d5fa8', 6],
        ['#efe3cc', 14],
      ],
      each(pts(48, 30, 56, 27, 64, 29, 72, 28, 52, 33, 60, 33, 68, 32), blueberry, 1.3) + at(44, 32, walnut, 1) + at(75, 32, walnut, 0.9),
      true,
    ),
  'protein-pancakes': () =>
    plate(at(60, 62, pancakes(3), 0.95) + honey('M42 42q4 6 2 14M78 42q-3 6 0 12') + each(pts(47, 39, 59, 37, 71, 39), bananaSlice, 1.4, false) + at(66, 34, strawberry, 1) + at(100, 60, strawberry, 1.1) + at(20, 60, strawberry, 1.1)),
  'labneh-zaatar-pita': () =>
    platter(at(50, 47, pitaRound('#d9b483'), 1.7) + at(50, 45, dollop(), 1.8) + oil(50, 42, 7, 3) + zaatar(12, 50, 42, 11, 5, 1) + each(pts(90, 34, 96, 48), tomatoSlice, 1.2) + each(pts(88, 62, 76, 68), cucSlice, 1.2) + each(pts(20, 56, 26, 64), olive(), 1.2)),
  'warm-oatmeal': () =>
    bowl(['#dcc597', '#ecdcb8'], each(pts(42, 36, 54, 33, 66, 35, 50, 41, 62, 41), bananaSlice, 1.5, false) + each(pts(78, 36, 34, 42), walnut, 1.2) + silan('M40 31q14-6 34 2') + dots(spread(8, 60, 38, 28, 6, 2), '#9a6a3a', 0.8), C.bowlSand),
  'veggie-egg-muffins': () => plate(at(36, 54, muffin([RED, '#4f9e3a', '#8a5a3b', RED]), 1.3) + at(60, 46, muffin(['#4f9e3a', RED, '#8a5a3b']), 1.3) + at(84, 54, muffin([RED, '#8a5a3b', '#4f9e3a', RED]), 1.3)),
  'yogurt-tahini-bowl': () =>
    bowl(C.yogurt, tahini('M32 37q14 6 28-2t26 2') + each(pts(46, 40, 72, 41), date, 1.4, false) + pom(spread(14, 58, 36, 24, 5, 3)) + each(pts(36, 38, 84, 37, 60, 43), almond, 1.1)),
  'sweet-potato-hash': () =>
    pan(['#c97a3a', '#e09a5a'], each(spread(14, 55, 47, 33, 23, 1), (i) => (i % 3 === 2 ? pepperCube() : cube('#f08a3c', '#f8b06a', 3.2)), 1.1) + at(42, 42, egg, 1.15) + at(68, 55, egg, 1.15) + herbs(8, 55, 47, 32, 22, 3)),
  'avocado-egg-toast': () =>
    board(at(54, 50, toast(`<path d="M-11 6c-1-6 1-12 11-13 9 0 12 6 11 13-6 2-16 2-22 0z" fill="#a8c66c" ${st(1)}/>` + at(-4, 0, eggHalf, 0.9) + at(5, 2, eggHalf, 0.9) + dots(pts(-6, 4, 2, -6, 9, -3, 0, 6), '#c0392b', 0.8)), 1.45, -8) + at(92, 52, tomatoSlice, 1.4)),
  'cottage-toast': () =>
    board(at(54, 50, toast(`<path d="M-11 6c-1-6 1-11 11-12 9 0 12 5 11 12-6 2-16 2-22 0z" fill="#fbf7ee" ${st(0.9)}/>` + dots(spread(14, 0, 0, 8, 5, 1), '#efe6d2', 1.2) + at(-5, 0, cucSlice, 0.8) + at(5, -2, tomatoSlice, 0.7) + zaatar(5, 0, 0, 7, 4, 2)), 1.45, 8) + each(pts(90, 42, 94, 56), cucSlice, 1.3)),
  // ---------- chicken
  'oven-schnitzel': () => plate(at(52, 52, schnitzel() + sesame(10, 0, 0, 14, 5, 1), 1.4) + at(92, 50, lemonWedge, 1.5) + chopped(88, 63, 8, 3, 6, 1)),
  'classic-schnitzel': () => plate(at(44, 58, schnitzel('#c98a3c'), 1.2) + at(64, 48, schnitzel('#d4943f'), 1.1) + at(96, 56, lemonWedge, 1.5)),
  'chicken-shawarma': () =>
    pitaPocket(each(spread(10, 60, 36, 26, 8, 1), (i) => (i % 3 ? chunk('#d39a3a') : chunk('#c07a2a')), 1.6) + each(pts(34, 40, 86, 40, 46, 30, 74, 30), (i) => (i % 2 ? cucCube : tomatoCube), 1.3) + tahini('M32 30q14 8 28 0t28 0') + herbs(6, 60, 28, 22, 4, 2)),
  'lemon-herb-chicken': () => plate(at(48, 54, chickenBreast, 1.55) + at(84, 46, lettuce(), 1.4) + each(pts(86, 60, 98, 52, 76, 64), (i) => (i === 1 ? cucSlice : tomatoSlice), 1.15) + at(26, 48, lemonSlice(), 1.2) + herbs(5, 48, 52, 14, 4, 1)),
  'chicken-rice-pot': () =>
    pot(['#e8c25a', '#f5dc8e'], dots(spread(30, 60, 47, 38, 12, 1), '#d9a83a', 0.8) + at(44, 44, chickenThigh, 1.25) + at(76, 48, chickenThigh, 1.2, 20) + each(pts(28, 50, 58, 55, 92, 44), carrotCoin, 1.2) + dots(pts(52, 40, 62, 38, 88, 52, 34, 46), '#5b3520', 1.3) + each(pts(58, 47, 86, 40), almond, 1) + herbs(6, 60, 46, 34, 10, 2)),
  'chicken-stir-fry': () =>
    bowl(['#b9874a', '#d2a466'], each(pts(44, 35, 64, 40, 78, 33), chickenStrip('#d9a865'), 1.4) + each(pts(30, 36, 56, 30, 88, 38), broccoli, 1.4) + each(pts(48, 43, 70, 28), pepperStrip(), 1.1) + each(pts(38, 30, 82, 44), carrotCoin, 1) + sesame(12, 60, 36, 26, 6, 1) + herbs(6, 60, 36, 24, 6, 2, '#6fae4a'), C.bowlBlue),
  'chicken-soup': () =>
    bowl(C.broth, each(pts(38, 38, 70, 44, 84, 36), carrotCoin, 1.4) + each(pts(52, 34, 26, 42), pumpkinCube, 1.2) + each(pts(62, 37, 94, 42), zucchiniRound, 1.2) + at(48, 43, chunk('#f2e2c4', '#ffffff'), 1.4) + herbs(7, 60, 39, 32, 5, 1) + steam()),
  'turkey-meatballs': () => pot(C.sauce, each(pts(38, 44, 56, 40, 74, 43, 46, 53, 66, 53, 86, 49, 30, 52), meatball('#a86a45'), 1.2) + herbs(10, 60, 46, 36, 11, 1)),
  'kebab-plate': () =>
    plate(each(pts(38, 48, 42, 57, 46, 66), kebab, 1.35, false) + tahini('M24 52q16 6 32 0') + chopped(86, 56, 11, 7, 10, 2) + herbs(6, 42, 56, 14, 7, 2) + at(88, 40, pitaTri(), 1.4, 20)),
  'lean-burger': () => burger(),
  'chili-con-carne': () =>
    pot(C.sauceDark, groundMeat(spread(30, 60, 47, 38, 12, 1)) + each(spread(9, 60, 46, 34, 10, 2), `<ellipse rx="3.4" ry="2.2" fill="#7a2230" ${st(0.6)}/>`, 1.1) + corn(spread(9, 60, 46, 32, 10, 3)) + each(pts(44, 42, 76, 50), pepperStrip(), 1) + herbs(5, 60, 45, 30, 9, 4)),
  bolognese: () =>
    plate(at(60, 54, spaghetti(), 1.9) + `<path d="M44 47c2-7 13-10 18-7 8-2 15 2 14 8-2 6-29 6-32-1z" fill="#b8402c" ${st(1.1)}/>` + groundMeat(spread(12, 60, 45, 12, 3, 1)) + at(70, 40, `<path d="M-4 1q0-5 4-5t4 5q-4 2-8 0z" fill="#58a63c" ${st(0.7)}/>`, 1.3) + dots(spread(8, 60, 46, 11, 3, 2), '#f6eed6', 1)),
  'stuffed-peppers': () => tray(C.sauce, each(pts(38, 40, 62, 38, 86, 42, 48, 58, 74, 58), stuffedPepper('#e8d9b0'), 1.1, false)),
  // ---------- chicken & meat (2)
  'sheet-pan-chicken': () =>
    tray(['#c9884a', '#dca066'], each(pts(36, 46, 82, 50, 58, 58), wedge(), 1.3) + each(pts(56, 40, 84, 36, 34, 60, 70, 62), carrotCoin, 1.2) + at(44, 36, chickenThigh, 1.2) + at(70, 46, chickenThigh, 1.2, 15) + at(48, 56, chickenThigh, 1.15, -10) + herbs(8, 60, 47, 34, 15, 1, '#6b8f3a')),
  'turkey-mushroom': () =>
    plate(each(pts(82, 50, 84, 56, 86, 62, 80, 66), greenBean, 1.2, false) + at(46, 54, chickenBreast.replace('#e8b56c', '#efc98e'), 1.4) + each(pts(38, 50, 48, 47, 56, 52, 44, 58), mushroom('#8a5a3b'), 1.2) + herbs(5, 46, 52, 12, 4, 1)),
  'chicken-fajitas': () =>
    wraps(
      each(pts(36, 50, 42, 44, 34, 58), (i) => pepperStrip([RED, YELLOW, GREEN][i % 3]), 1.2) + each(pts(46, 56, 28, 52), chickenStrip(), 1.2),
      each(pts(80, 48, 86, 56, 76, 58), (i) => pepperStrip([YELLOW, RED, GREEN][i % 3]), 1.2) + at(90, 46, avocadoSlice, 1.1) + each(pts(70, 52), chickenStrip(), 1.2),
    ) + herbs(5, 60, 50, 30, 8, 2),
  'steak-veg': () =>
    plate(at(46, 54, slicedSteak, 1.3) + each(pts(80, 48, 92, 54, 84, 60), zucchiniRound, 1.3) + each(pts(74, 58, 96, 46), pepperStrip(), 1) + at(88, 44, eggplantSlice, 1) + flecks(pts(42, 46, 56, 47, 60, 58), '#6b8f3a')),
  'chicken-tomato-stew': () =>
    pot(C.sauce, each(pts(34, 48, 60, 54, 86, 46), pepperStrip(RED), 1.1) + at(46, 43, chickenThigh, 1.2) + at(74, 47, chickenThigh, 1.2, 20) + each(pts(56, 40, 90, 52), `<path d="M-3 0h6" stroke="#2f7a2a" stroke-width="2" stroke-linecap="round"/>`) + herbs(10, 60, 46, 36, 11, 1)),
  'moroccan-chicken-chickpeas': () =>
    pot(['#d99a3a', '#ebba5a'], each(spread(10, 60, 47, 36, 11, 1), `<circle r="2.9" fill="#e8c78e" ${st(0.7)}/>`) + each(pts(32, 46, 88, 50, 60, 56), carrotCoin, 1.3) + at(46, 42, chickenThigh, 1.2) + at(74, 46, chickenThigh, 1.2, 15) + at(60, 36, lemonSlice(), 1) + herbs(9, 60, 46, 36, 11, 2)),
  'chicken-quinoa-bowl': () =>
    bowl(['#e8d3a6', '#f3e4c4'], dots(spread(20, 60, 40, 40, 10, 1), '#d4b57a', 0.8) + each(pts(36, 36, 44, 34), chickenStrip('#e3ad6a'), 1.3, false) + each(pts(62, 32, 68, 36), cucSlice, 1.1) + shreds(pts(84, 36, 86, 40, 82, 32), '#8e4c9c') + each(pts(52, 44, 70, 45), tomatoCube, 1.2) + each(spread(6, 38, 44, 6, 3, 2), `<circle r="2.6" fill="#e8c78e" ${st(0.6)}/>`) + tahini('M42 40q18 -6 34 0') + herbs(5, 60, 38, 26, 6, 3)),
  'kofta-bulgur': () => plate(at(36, 54, mound(15, 12, '#d9b77a', '#b98d4a', 14)) + each(pts(64, 48, 68, 56, 72, 64), kebab, 1.2, false) + each(pts(92, 50, 94, 60), tomatoSlice, 1.1) + herbs(8, 56, 54, 26, 8, 1)),
  // ---------- fish
  'baked-salmon': () => plate(at(48, 52, salmon(), 1.25) + each(pts(80, 48, 88, 56, 76, 58), cube('#f08a3c', '#f8b06a', 3.2), 1.2) + each(pts(94, 48, 98, 58), broccoli, 1.1) + at(30, 60, lemonSlice(), 1) + herbs(6, 48, 50, 12, 4, 1, '#3d7f2c')),
  chraime: () =>
    pan(C.sauce, `<g stroke="#5b4636" stroke-width="1.2"><path d="M22 44q12-12 30-4q-4 12-30 4z" fill="#f6e6dc"/><path d="M54 30q14-6 24 6q-12 8-24-6z" fill="#f6e6dc"/><path d="M48 56q14-8 28 2q-14 10-28-2z" fill="#f6e6dc"/></g>` + each(pts(36, 58, 74, 46, 30, 34), `<path d="M-3 0h6" stroke="#2f7a2a" stroke-width="2" stroke-linecap="round"/>`) + herbs(12, 55, 47, 34, 24, 1)),
  'fish-tahini-bake': () =>
    tray(['#e3c58e', '#f1dcaf'], dots(spread(12, 60, 47, 34, 15, 1), '#c99a4a', 1.4) + each(pts(36, 42, 60, 40, 84, 44), tomatoSlice, 1.1) + flecks(spread(14, 60, 50, 32, 13, 2), '#f6ecd0', 1.5, 0.8) + herbs(10, 60, 48, 34, 14, 3)),
  'tuna-patties': () => plate(each(pts(42, 50, 54, 58, 66, 49), patty('#cf9445', '#4f9e3a'), 1.4) + at(88, 46, lettuce(), 1.2) + each(pts(90, 58, 80, 62), (i) => (i ? cucSlice : tomatoSlice), 1.1)),
  'whole-sea-bream': () => plate(each(pts(82, 62, 92, 56, 28, 60), babyPotato, 1.1) + at(58, 51, wholeFish(), 1.25) + each(pts(48, 52, 58, 50), lemonSlice(), 0.7) + herbs(6, 58, 52, 22, 5, 1)),
  'salmon-rice-bowl': () =>
    bowl(C.white, flecks(spread(18, 60, 40, 40, 10, 1), '#e8e0cf', 1.4, 0.7) + each(pts(40, 36, 50, 40, 44, 44), cube('#e0803f', '#f5a66a', 3.6), 1.2) + each(pts(70, 34, 78, 38), cucSlice, 1.1) + shreds(pts(84, 44, 66, 44), '#f08a3c') + at(88, 36, avocadoSlice, 1.1) + sesame(10, 50, 38, 16, 5, 2) + herbs(5, 54, 36, 14, 4, 3, '#6fae4a')),
  'fish-peas-tomato': () =>
    pan(C.sauce, peas(spread(16, 55, 48, 33, 22, 1)) + at(40, 40, whiteFish(), 1.1, -10) + at(64, 56, whiteFish(), 1.1, 8) + herbs(10, 55, 47, 32, 22, 2, '#3d7f2c')),
  'tuna-pasta-salad': () =>
    bowl(['#efe1bf', '#f8eed6'], each(spread(12, 60, 37, 34, 7, 1), penne(), 1.4) + each(pts(44, 34, 72, 38, 58, 42), tunaChunk, 1.4) + corn(spread(8, 60, 37, 30, 6, 2)) + each(pts(36, 40, 84, 36), cucCube, 1.1) + each(pts(52, 32, 80, 42), olive(), 1) + each(pts(66, 32), pepperCube(), 1) + herbs(6, 60, 36, 28, 6, 3)),
  // ---------- vegetarian
  majadra: () => plate(at(60, 56, mound(30, 18, '#c9a575', '#8a6a3a', 30)) + fried(pts(48, 42, 60, 39, 70, 43, 54, 46, 66, 47), '#8a4a1f')),
  'pasta-pomodoro-mozzarella': () =>
    plate(`<ellipse cx="60" cy="54" rx="32" ry="13" fill="#cf4630"/>` + each(spread(14, 60, 54, 26, 9, 1), penne('#f0c25a'), 1.4) + melted(pts(48, 50, 66, 56, 58, 46)) + each(pts(72, 48, 44, 58), `<path d="M-4 1q0-5 4-5t4 5q-4 2-8 0z" fill="#58a63c" ${st(0.7)}/>`, 1.3) + dots(spread(8, 60, 53, 20, 6, 2), '#f6eed6', 1)),
  'veg-quiche': () => plate(at(48, 56, block('#e8c25a', '#f3dc8e', 16, 9, 7) + herbs(8, 2, -8, 13, 3, 1, '#3d7f2c') + dots(pts(-8, 1, 0, 2, 8, 1), '#3d7f2c', 1.1), 1.3) + chopped(90, 58, 8, 4, 6, 1)),
  'lentil-soup': () => bowl(C.lentil, at(84, 40, lemonWedge, 1.2) + dots(spread(10, 56, 39, 28, 5, 1), '#a8622a', 0.9) + herbs(7, 54, 39, 26, 5, 2) + oil(48, 38, 6, 2) + steam()),
  'pumpkin-soup': () => bowl(C.pumpkin, drizzle('M40 40q10-6 20 0t20 0', '#fff8ea', '#e8d6b8', 2) + dots(spread(8, 60, 40, 26, 5, 1), '#6b4f43', 0.7) + herbs(4, 64, 38, 12, 3, 2) + steam()),
  'greek-salad': () =>
    bowl(['#e9efd9', '#f5f8ea'], each(pts(36, 36, 52, 30, 80, 34, 66, 42, 44, 44, 88, 42), (i) => (i % 2 ? cucSlice : tomatoSlice), 1.3) + at(62, 30, `<rect x="-7" y="-5" width="14" height="10" rx="1.5" fill="#ffffff" ${st(0.9)}/>`, 1.1, -8) + each(pts(48, 38, 74, 38, 58, 44), olive(), 1.2) + each(pts(38, 28, 84, 28), onionRing, 1.2) + herbs(8, 60, 36, 28, 7, 1, '#6b8f3a') + at(102, 30, pitaTri(), 1.2, 30)),
  'chickpea-salad': () =>
    bowl(['#e9efd9', '#f5f8ea'], chopped(60, 36, 30, 7, 14, 1) + each(spread(10, 60, 36, 26, 6, 2), `<circle r="2.9" fill="#e8c78e" ${st(0.7)}/>`, 1.2) + tahini('M34 34q14 6 26-2t26 2') + dots(spread(8, 60, 34, 24, 5, 3), '#8e1c2e', 0.8) + herbs(8, 60, 35, 28, 6, 4)),
  'sabich-bowl': () =>
    bowl(['#efe1bf', '#f8eed6'], each(pts(36, 36, 46, 30, 40, 44), eggplantSlice, 1.5) + each(pts(64, 32, 76, 36), eggHalf, 1.1) + chopped(82, 42, 10, 4, 6, 2) + at(60, 44, dollop('#ead2a0'), 1) + tahini('M44 38q12 6 26-2') + herbs(8, 60, 36, 26, 6, 3)),
  'pesto-pasta': () =>
    plate(at(60, 54, spaghetti('#a9c45e'), 1.9) + each(pts(46, 46, 76, 50, 62, 60), cherryTomato, 1.2) + each(pts(56, 44, 68, 42), `<path d="M-4 1q0-5 4-5t4 5q-4 2-8 0z" fill="#3f8a2c" ${st(0.7)}/>`, 1.4) + flecks(pts(52, 52, 64, 50, 70, 56, 58, 57), '#f6eed6', 2, 1) + dots(pts(50, 56, 66, 47), '#f3e3b8', 1.3)),
  'baked-falafel': () => pitaPocket(each(pts(40, 36, 52, 30, 64, 32, 76, 36, 58, 40), falafel('#a8823e'), 1.5) + chopped(60, 42, 24, 4, 8, 1) + tahini('M32 30q14 8 28 0t28 0') + herbs(6, 60, 28, 22, 4, 2), false),
  'pita-pizza': () =>
    board(each(pts(36, 48, 80, 50), `<ellipse rx="20" ry="13" fill="#d9b483" ${st(1.2)}/><ellipse rx="16" ry="10" fill="#d9482f"/>` + melted(pts(-6, -3, 6, 2, -2, 4)) + each(pts(-8, 3, 8, -4), mushroom(), 0.9) + each(pts(4, -2, -4, -6), olive(), 0.8) + each(pts(10, 4), pepperStrip(), 0.6), 1, false) + herbs(6, 58, 48, 36, 10, 1, '#6b8f3a')),
  'roasted-cauliflower-tahini': () => platter(at(60, 46, wholeCauli, 1.5) + tahini('M38 36q12 8 24-2t22 2') + pom(spread(14, 60, 44, 28, 16, 2)) + herbs(10, 60, 44, 30, 18, 3)),
  'roasted-veg-quinoa': () =>
    bowl(['#e8d3a6', '#f3e4c4'], dots(spread(20, 60, 40, 40, 10, 1), '#d4b57a', 0.8) + each(pts(38, 36, 56, 32, 72, 38), cube('#f08a3c', '#f8b06a', 3.2), 1.3) + each(pts(48, 42, 84, 34), zucchiniRound, 1.3) + each(pts(64, 44, 30, 42), pepperStrip(), 1) + each(spread(6, 82, 42, 8, 3, 2), `<circle r="2.6" fill="#e8c78e" ${st(0.6)}/>`) + at(44, 30, lettuce('#5f9440'), 0.8) + each(pts(68, 30, 90, 40), almond, 1)),
  tabbouleh: () => bowl(['#5f9440', '#7cae52'], herbs(40, 60, 36, 40, 10, 1, '#3d7f2c') + herbs(20, 60, 36, 36, 9, 2, '#8cc45e') + each(spread(10, 60, 37, 32, 8, 3), tomatoCube, 1) + dots(spread(14, 60, 37, 32, 8, 4), '#e4c48a', 1) + at(94, 34, lemonWedge, 1.2)),
  'hummus-mushroom-bowl': () =>
    platter(spread_(C.hummus) + `<ellipse cx="60" cy="47" rx="15" ry="9" fill="#c9a93c" opacity=".8"/>` + each(pts(53, 44, 64, 48, 58, 50, 66, 42), mushroom('#8a5a3b'), 1.3) + each(pts(36, 38, 84, 56), eggHalf, 1.1) + paprika(8, 60, 47, 34, 18, 1) + herbs(6, 60, 47, 30, 16, 2) + at(98, 32, pitaTri('#f2dcae'), 1.3, 30)),
  'stuffed-zucchini-rice': () =>
    pot(C.sauce, each(pts(38, 42, 58, 39, 78, 42, 46, 52, 68, 53, 88, 50), `<circle r="6.4" fill="#5f9440" ${st(1)}/><circle r="4.8" fill="#eef3c8"/><circle r="3.6" fill="#fbf6e8"/>` + dots(pts(-1, -1, 1.4, 0.6, -0.6, 1.6), '#d9c9a0', 0.6), 1.1, false) + herbs(8, 60, 46, 36, 11, 1)),
  'vegetable-curry': () =>
    pot(C.curry, each(pts(38, 44, 72, 50, 54, 52), cauli(), 1.4) + each(pts(52, 40, 86, 46, 30, 50), cube('#f08a3c', '#f8b06a', 3.2), 1.1) + each(spread(8, 64, 44, 30, 9, 2), `<circle r="2.8" fill="#e8c78e" ${st(0.6)}/>`) + at(76, 40, lettuce('#3f7f2c'), 0.8) + drizzle('M40 50q10-4 20 0', '#fff8ea', '#e8d6b8', 1.8) + herbs(8, 60, 46, 34, 10, 3)),
  'bean-stew': () =>
    pot(['#b8562f', '#cf7446'], each(spread(16, 60, 47, 36, 11, 1), `<ellipse rx="3.4" ry="2.3" fill="#f3ead8" ${st(0.6)}/>`, 1.1) + each(pts(40, 44, 76, 50, 58, 54), carrotCoin, 1.1) + herbs(10, 60, 46, 36, 11, 2)),
  'cheese-omelette-bread': () => plate(at(48, 52, omelette('#e0442f'), 1.15) + `<path d="M40 50l10-4 10 4" stroke="#f6d36b" stroke-width="3" fill="none" stroke-linecap="round"/>` + each(pts(86, 48, 92, 56), cucSlice, 1.2) + at(84, 62, breadSlice('#c9a06a'), 0.9, 10)),
  'sweet-potato-fries': () => plate(each(spread(14, 60, 52, 22, 8, 1), fry(), 1.3) + paprika(8, 60, 52, 20, 7, 2)),
  'potato-wedges': () => plate(each(spread(9, 60, 53, 22, 8, 1), wedge(), 1.35) + herbs(8, 60, 53, 22, 8, 2, '#6b8f3a') + dots(spread(8, 60, 52, 20, 7, 3), '#c0392b', 0.7)),
  // ---------- snacks & sweets
  'date-energy-balls': () => plate(each(pts(40, 52, 56, 48, 72, 52, 48, 60, 64, 60, 80, 58), ball('#6e4a2e', '#f2e6c8'), 1.25, false) + each(pts(90, 48, 30, 58), almond, 1.2)),
  'baked-apple': () =>
    plate(`<path d="M44 54c-4-14 10-20 16-14 6-6 20 0 16 14-2 10-10 14-16 12-6 2-14-2-16-12z" fill="#c0503a" ${st(1.4)}/><path d="M48 46q2-6 8-6" stroke="#e48068" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="60" cy="44" rx="8" ry="3.4" fill="#e8c890" ${st(0.9)}/>` + at(58, 43, walnut, 0.9) + dots(pts(63, 44, 55, 45), '#5b3520', 1.1) + `<path d="M60 40q1-6 4-8" stroke="#6b4f43" stroke-width="1.8" fill="none" stroke-linecap="round"/>` + silan('M40 66q20 6 40 0') + dots(spread(6, 60, 62, 20, 4, 1), '#9a6a3a', 0.7)),
  'banana-oat-cookies': () => plate(each(pts(42, 52, 60, 47, 78, 52, 50, 61, 70, 61), cookie('#d9b77a', '#5b3520'), 1.2, false)),
  'chocolate-protein-mousse': () =>
    glass(
      [
        ['#6e4a36', 30],
        ['#8a6248', 14],
      ],
      at(54, 29, strawberry, 1.2) + each(pts(64, 30, 70, 32), bananaSlice, 1.2, false) + dots(pts(46, 32, 76, 31), '#4a2f20', 1),
      true,
    ),
  'hummus-veg-sticks': () =>
    platter(`<ellipse cx="60" cy="48" rx="20" ry="13" fill="#e2c48d" ${st(1)}/><path d="M46 48q14-9 28 0q-14 8-28 0z" fill="none" stroke="#d6b276" stroke-width="2"/>` + oil(60, 47, 5, 2) + paprika(5, 60, 47, 8, 4, 1) + at(30, 34, stick('#f08a3c', '#f6a865'), 1.2, -50) + at(92, 32, stick('#f08a3c', '#f6a865'), 1.2, 50) + at(22, 52, stick('#d9efb4', '#58a63c'), 1.2, -80) + at(98, 54, stick('#d9efb4', '#58a63c'), 1.2, 80) + at(38, 68, pepperStrip(), 1.3, 30) + at(84, 68, pepperStrip(YELLOW), 1.3, -30) + at(60, 26, pepperStrip(), 1.2, 0)),
  'yogurt-berries': () => bowl(C.yogurt, each(spread(10, 58, 37, 22, 5, 1), blueberry, 1.3) + each(pts(36, 38, 82, 38, 70, 43), almond, 1.1) + honey('M40 36q16-6 34 2')),
  'apple-peanut': () => plate(each(pts(40, 56, 50, 52, 60, 50, 70, 52, 80, 56), appleSlice, 1.4) + at(60, 62, dollop('#b9844a'), 1.1) + dots(spread(5, 60, 50, 20, 3, 1), '#9a6a3a', 0.7)),
  'cottage-veg-snack': () => bowl(C.white, dots(spread(30, 60, 39, 40, 9, 1), '#ece2cc', 1.4) + chopped(60, 36, 22, 5, 10, 2) + dots(spread(8, 60, 38, 28, 6, 3), '#3b3640', 0.6)),
  'stuffed-dates': () =>
    plate(
      each(
        pts(40, 50, 56, 48, 72, 48, 86, 51, 34, 60, 50, 59, 66, 59, 82, 60),
        `<ellipse rx="7.2" ry="3.9" fill="#6e3a1e" ${st(0.9)}/><ellipse cy="-.5" rx="4.6" ry="1.8" fill="#e8c78e" ${st(0.6)}/><path d="M-2.6-1.2h4" stroke="#f6e2b8" stroke-width=".7" stroke-linecap="round"/>`,
        1.15,
        false,
      ) + tahini('M34 44q26-8 52 0'),
    ),
  // ---------- Israeli classics, spreads, salads
  'hummus-home': () =>
    platter(spread_(C.hummus) + oil(60, 47, 13, 7) + each(spread(9, 60, 47, 9, 5, 1), `<circle r="2.9" fill="#e8c78e" ${st(0.7)}/>`, 1.1) + paprika(10, 60, 47, 34, 18, 2) + herbs(8, 60, 47, 30, 16, 3) + at(100, 30, pitaTri('#f2dcae'), 1.3, 30) + at(18, 66, pitaTri('#f2dcae'), 1.2, -30)),
  masabacha: () =>
    bowl(C.tahini, each(spread(16, 60, 38, 30, 8, 1), `<circle r="3" fill="#e8c78e" ${st(0.7)}/>`, 1.2) + oil(58, 38, 10, 3) + each(pts(46, 34, 74, 40), `<circle r="1.6" fill="#c0392b"/>`) + herbs(10, 60, 38, 30, 8, 2) + paprika(6, 60, 38, 26, 6, 3), C.bowlSand),
  'ful-medames': () =>
    bowl(['#8a5a34', '#a8774a'], dots(spread(24, 60, 40, 40, 10, 1), '#6e4426', 1.6) + each(pts(46, 34, 72, 36), eggHalf, 1.2) + chopped(60, 42, 14, 3, 6, 2) + oil(58, 38, 8, 2.5) + herbs(8, 60, 38, 30, 7, 3), C.bowlSand),
  'classic-falafel': () => pitaPocket(each(pts(38, 36, 50, 29, 62, 31, 74, 35, 56, 40, 86, 40), falafel('#8a5f2a'), 1.5) + chopped(60, 43, 24, 4, 8, 1) + tahini('M30 30q15 8 30 0t30 0') + herbs(6, 60, 28, 22, 4, 2)),
  'baba-ghanoush': () => platter(spread_(['#cdb48a', '#e3d0ad'], '#b99a6a') + dots(spread(14, 60, 47, 30, 16, 1), '#6b5a4a', 0.8) + oil(60, 47, 9, 4) + pom(spread(14, 60, 46, 26, 14, 2)) + herbs(8, 60, 47, 30, 16, 3) + at(100, 30, pitaTri('#f2dcae'), 1.3, 30)),
  'eggplant-mayo': () => platter(spread_(['#e8ddc4', '#f6efdf'], '#cdbb98') + dots(spread(16, 60, 47, 30, 16, 1), '#5b4a3a', 0.8) + herbs(12, 60, 47, 30, 16, 2, '#6f9a4a') + at(98, 34, breadSlice(), 1.2, 20)),
  matbucha: () => bowl(C.sauceDark, each(spread(8, 60, 38, 32, 7, 1), pepperStrip('#c8382a'), 1.2) + dots(spread(8, 60, 38, 30, 7, 2), '#f6e6c8', 1.1) + oil(56, 37, 10, 3) + herbs(6, 60, 38, 30, 7, 3)),
  'moroccan-carrots': () => plate(each(spread(16, 60, 53, 26, 9, 1), carrotCoin, 1.4) + each(spread(6, 60, 54, 22, 8, 2), `<circle r="2.8" fill="#e8c78e" ${st(0.6)}/>`, 1.1) + herbs(10, 60, 52, 26, 9, 3, '#3d7f2c') + paprika(8, 60, 52, 24, 8, 4)),
  'beet-salad': () => bowl(C.beet, each(spread(12, 60, 37, 32, 7, 1), beetCube, 1.4) + each(pts(46, 34, 74, 38, 60, 42), walnut, 1.1) + herbs(8, 60, 37, 30, 7, 2, '#3d7f2c')),
  'cabbage-salad': () => bowl(['#7a3e8a', '#9a5aa8'], shreds(spread(18, 60, 37, 36, 8, 1), '#b98ad0') + shreds(spread(6, 60, 37, 30, 7, 2), '#f08a3c') + dots(spread(8, 60, 37, 30, 7, 3), '#b8203a', 1.4) + sesame(10, 60, 37, 30, 7, 4)),
  fattoush: () => bowl(['#e9efd9', '#f5f8ea'], each(pts(36, 36, 52, 32, 84, 34, 68, 40, 46, 43), (i) => [tomatoCube, cucCube, pepperCube(), cucCube, tomatoCube][i], 1.5) + each(pts(62, 31, 78, 42, 40, 30, 90, 40), pitaTri('#d9a45a'), 1, true) + dots(spread(10, 60, 36, 30, 7, 1), '#8e1c2e', 0.8) + herbs(10, 60, 36, 30, 7, 2)),
  'israeli-salad-classic': () => bowl(['#e9efd9', '#f5f8ea'], chopped(60, 36, 34, 8, 22, 1) + herbs(14, 60, 36, 32, 8, 2) + at(96, 34, lemonWedge, 1.2)),
  'tahini-sauce-veg': () =>
    platter(`<ellipse cx="60" cy="48" rx="20" ry="13" fill="#d3dfa6" ${st(1)}/>` + herbs(14, 60, 48, 16, 10, 1, '#4f8a3a') + at(26, 36, stick('#d9efb4', '#58a63c'), 1.2, -55) + at(94, 34, pepperStrip(), 1.4, 50) + at(22, 56, stick('#f08a3c', '#f6a865'), 1.2, -85) + at(98, 56, stick('#d9efb4', '#58a63c'), 1.2, 85) + at(40, 70, pepperStrip(), 1.3, 25) + at(82, 70, stick('#f08a3c', '#f6a865'), 1.2, -60)),
  'chopped-liver': () => plate(at(48, 56, mound(20, 14, '#8a5a42', '#6e4430', 10)) + fried(pts(42, 44, 52, 42), '#a86a3a') + dots(spread(10, 48, 48, 12, 4, 1), '#f4c23f', 1) + dots(spread(6, 48, 49, 12, 4, 2), '#fffdf8', 1) + at(88, 54, breadSlice('#f6dcaa', '#d48a3a'), 1.2, 12)),
  'meurav-yerushalmi': () => pitaPocket(each(spread(12, 60, 37, 26, 8, 1), (i) => (i % 3 === 1 ? liver : chunk('#d39a3a')), 1.4) + fried(pts(44, 30, 72, 30), '#a86a3a') + drizzle('M32 32q14 8 28 0t28 0', '#f2b13a', '#c98a2a', 2) + tahini('M40 38q10 4 20 0')),
  'chicken-liver-onions': () => plate(at(40, 56, mash(), 1.3) + each(pts(68, 50, 80, 54, 72, 60, 86, 62), liver, 1.3) + fried(pts(70, 44, 84, 46, 78, 66), '#a86a3a')),
  // ---------- rice, ptitim, grains
  'ptitim-tomato': () => pot(['#d86a3a', '#e88a58'], ptitim(spread(60, 60, 46, 40, 13, 1), '#f2c48a') + herbs(10, 60, 46, 36, 11, 2)),
  'ptitim-mushrooms': () => pot(['#d9b98a', '#e8cfa6'], ptitim(spread(56, 60, 46, 40, 13, 1)) + each(pts(42, 42, 60, 50, 78, 44, 50, 52, 70, 40), mushroom('#8a5a3b'), 1.3) + herbs(8, 60, 46, 34, 10, 2, '#6b8f3a')),
  'yellow-rice': () => plate(at(60, 58, rice(30, 18, '#f3d36b', '#e0b84a')) + each(pts(50, 44, 70, 46, 60, 50), almond, 1.1) + dots(pts(56, 46, 64, 42, 72, 52, 48, 50), '#5b3520', 1.2) + herbs(6, 60, 46, 18, 6, 1)),
  'red-rice': () => plate(at(60, 58, rice(30, 18, '#e9875a', '#d0683a')) + herbs(7, 60, 46, 18, 6, 1)),
  'mujadara-bulgur': () => plate(at(60, 57, mound(30, 18, '#b98d5a', '#7a5a34', 30)) + fried(pts(48, 42, 60, 39, 70, 43, 56, 46), '#7a3f1a')),
  'couscous-vegetables': () =>
    plate(at(60, 60, mound(34, 16, '#f0d58c', '#d9b55a', 26)) + each(pts(44, 46, 74, 46, 60, 42), pumpkinCube, 1.4) + each(pts(52, 50, 82, 52), zucchiniRound, 1.4) + each(pts(36, 52, 68, 52), carrotCoin, 1.3) + each(spread(5, 60, 46, 14, 3, 2), `<circle r="2.6" fill="#e8c78e" ${st(0.6)}/>`) + herbs(6, 60, 46, 24, 5, 3)),
  'bulgur-pomegranate': () => bowl(['#d9b77a', '#e8cf9e'], dots(spread(24, 60, 39, 40, 10, 1), '#b98d4a', 0.8) + pom(spread(26, 60, 37, 34, 8, 2)) + herbs(14, 60, 37, 32, 8, 3) + each(pts(46, 36, 76, 40), walnut, 1.1)),
  'couscous-salad': () => bowl(['#f0d58c', '#f8e6b4'], dots(spread(24, 60, 39, 40, 10, 1), '#d9b55a', 0.8) + each(pts(40, 36, 76, 40, 58, 44), cucCube, 1.3) + each(pts(52, 34, 86, 36), pepperCube(), 1.3) + each(spread(6, 64, 38, 20, 5, 2), `<circle r="2.6" fill="#e8c78e" ${st(0.6)}/>`) + corn(spread(8, 60, 38, 28, 7, 3)) + herbs(8, 60, 38, 30, 8, 4)),
  'lentil-salad': () => bowl(['#7a6a3a', '#958350'], dots(spread(40, 60, 39, 40, 10, 1), '#5e4f2a', 1.5) + each(pts(42, 36, 62, 34, 80, 40, 52, 42), pepperCube(), 1.3) + herbs(14, 60, 38, 32, 8, 2, '#6fae4a')),
  'potato-salad': () => bowl(['#f3e3b8', '#fbf0d6'], each(spread(12, 60, 37, 32, 7, 1), cube('#f6e2a8', '#fff3cf', 3.4), 1.3) + each(pts(48, 36, 74, 40), eggHalf, 0.9) + herbs(12, 60, 37, 30, 7, 2, '#5f9a3a')),
  coleslaw: () => bowl(['#eef2d6', '#f8faea'], shreds(spread(20, 60, 37, 36, 8, 1), '#cfe0a0') + shreds(spread(8, 60, 37, 30, 7, 2), '#f08a3c') + dots(spread(6, 60, 37, 28, 6, 3), '#3b3640', 0.6)),
  'tuna-salad': () => plate(at(46, 57, mound(22, 14, '#e8d2b4', '#c9a888', 14)) + each(pts(36, 50, 44, 46, 52, 47, 58, 51, 46, 52), tunaChunk, 1.2) + herbs(5, 46, 50, 12, 4, 1) + at(84, 52, breadSlice(), 1.2, 10) + each(pts(28, 62, 70, 64), cucSlice, 1.1)),
  'egg-salad': () => plate(at(46, 56, mound(18, 12, '#f6e6a8', '#f4c23f', 12)) + dots(spread(10, 46, 50, 12, 4, 1), '#fffdf8', 1.2) + herbs(6, 46, 50, 12, 4, 2) + at(84, 52, breadSlice(), 1.2, 10) + each(pts(70, 64, 96, 62), tomatoSlice, 1)),
  'tunisian-sandwich': () => pitaPocket(each(pts(40, 38, 56, 34, 72, 37), tunaChunk, 1.8) + each(pts(48, 41, 80, 40), potatoCube, 1.2) + each(pts(64, 30, 38, 30), eggHalf, 1) + each(pts(52, 30, 86, 34), olive(), 1.1) + drizzle('M34 42q26 6 52-2', '#d9482f', '#a8302a', 1.6)),
  'roasted-chickpeas': () => bowl(['#d99a4a', '#e8b46a'], each(spread(22, 60, 37, 38, 8, 1), `<circle r="3.1" fill="#d9883a" ${st(0.7)}/><circle cx="-1" cy="-1" r="1" fill="#f0b46a"/>`, 1.2) + dots(spread(10, 60, 37, 34, 8, 2), '#a8302a', 0.8), C.bowlSand),
  'zaatar-pita-chips': () => plate(each(spread(10, 60, 53, 26, 9, 1), pitaTri('#e3b468'), 1.5) + zaatar(18, 60, 52, 26, 9, 2)),
  // ---------- chicken (Israeli home)
  'pargiot-silan': () => plate(at(36, 56, rice(14, 10)) + at(62, 50, glazedThigh(), 1.25) + at(84, 56, glazedThigh(), 1.2, 25) + sesame(12, 72, 52, 18, 7, 1) + herbs(8, 72, 52, 18, 7, 2, '#6fae4a')),
  'zaatar-chicken': () =>
    tray(['#c9884a', '#dca066'], each(pts(34, 50, 86, 52, 58, 60), wedge(), 1.3) + each(pts(44, 40, 72, 44, 50, 54), chickenThigh + zaatar(8, 0, -1, 8, 4, 1), 1.2) + each(pts(84, 38, 30, 38), lemonSlice(), 1) + herbs(6, 60, 48, 34, 14, 2, '#6b8f3a')),
  'orange-chicken': () => tray(C.orangeSauce, each(pts(44, 40, 74, 44, 52, 56, 80, 58), glazedThigh('#c0602a', '#e8904a'), 1.2) + each(pts(30, 48, 92, 40, 66, 34), orangeSlice, 1.2) + herbs(4, 60, 48, 30, 12, 1)),
  'chicken-skewers': () => plate(skewer(each(pts(28, 52, 44, 50, 60, 48, 76, 46, 92, 44), (i) => (i % 2 ? pepperCube() : chunk('#d39a3a')), 1.6, false), 48) + skewer(each(pts(28, 64, 44, 62, 60, 60, 76, 58, 92, 56), (i) => (i % 2 ? chunk('#c88a2a') : onionRing), 1.6, false), 60)),
  'chicken-mushroom-sauce': () => plate(at(33, 57, rice(16, 12)) + at(66, 54, chickenBreast.replace('#e8b56c', '#efc98e'), 1.35) + `<path d="M52 52q14 8 28-2" stroke="#c9a070" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>` + each(pts(58, 52, 70, 54, 78, 50), mushroom('#a07a58'), 1.1) + herbs(5, 66, 52, 14, 4, 1)),
  'chicken-sweet-potato-tray': () => tray(['#c9884a', '#dca066'], each(spread(12, 60, 48, 34, 15, 1), cube('#f08a3c', '#f8b06a', 3.4), 1.2) + each(pts(44, 42, 74, 46, 56, 56), chickenThigh, 1.2) + each(pts(32, 56, 88, 38), onionRing, 1.3) + herbs(6, 60, 48, 34, 14, 2, '#6b8f3a')),
  'chicken-dates-onions': () => pot(['#b9772b', '#d0954a'], fried(spread(8, 60, 48, 36, 10, 1), '#8a4a1f') + at(46, 43, glazedThigh('#b9772b', '#e0a560'), 1.2) + at(74, 47, glazedThigh('#b9772b', '#e0a560'), 1.2, 20) + each(pts(32, 50, 60, 54, 88, 44), date, 1.2) + each(pts(58, 40, 84, 52), almond, 1)),
  'chicken-olives-lemon': () => pot(['#e0b04a', '#efca6a'], each(spread(8, 60, 47, 36, 11, 1), oliveGreen, 1.3) + at(46, 43, chickenThigh, 1.2) + at(74, 47, chickenThigh, 1.2, 20) + each(pts(30, 46, 90, 50), lemonSlice(), 1) + herbs(10, 60, 46, 36, 11, 2)),
  'chicken-pea-meatballs': () => pot(['#e0c26a', '#efd88e'], peas(spread(18, 60, 47, 38, 12, 1)) + each(pts(40, 44, 58, 40, 76, 44, 50, 53, 70, 53), meatball('#d9b07a'), 1.2) + each(pts(30, 50, 90, 50), carrotCoin, 1.1) + herbs(6, 60, 46, 34, 10, 2)),
  'turkey-silan-mustard': () =>
    plate(
      each(pts(32, 50, 42, 53, 52, 56, 62, 59), `<ellipse rx="8.6" ry="6.2" fill="#f3dcb4" ${st(1)}/><path d="M-8.3-1.6a8.6 6.2 0 0 1 16.6 0" stroke="#9a5a26" stroke-width="2.2" fill="none"/><ellipse cx="-1" cy="1.6" rx="4" ry="2" fill="#fbecd2"/>`, 1.15, false) +
        drizzle('M30 46q16 8 34 8', '#c98a2a', '#8a5a1a', 1.6) +
        each(pts(82, 48, 84, 54, 86, 60, 80, 64), greenBean, 1.2, false),
    ),
  'turkey-burger': () => burger('#b9844a'),
  // ---------- soups (2)
  'chicken-veg-soup-ptitim': () => bowl(C.broth, ptitim(spread(18, 60, 40, 36, 8, 1)) + each(pts(40, 37, 80, 42), carrotCoin, 1.3) + each(pts(62, 36, 30, 43), zucchiniRound, 1.2) + at(52, 43, chunk('#f2e2c4', '#ffffff'), 1.3) + herbs(7, 60, 39, 32, 5, 2) + steam()),
  'kneidlach-soup': () => bowl(C.broth, each(pts(44, 38, 64, 36, 56, 44), matzoBall, 1.35) + each(pts(32, 42, 80, 41, 86, 36), carrotCoin, 1.2) + herbs(8, 60, 39, 32, 5, 2, '#3d7f2c') + steam()),
  'yemenite-soup': () => bowl(['#d99a2a', '#eabb52'], each(pts(42, 38, 70, 42), beefChunk, 1.6) + each(pts(56, 36, 84, 37, 30, 42), potatoCube, 1.5) + herbs(10, 60, 39, 32, 5, 1, '#3d7f2c') + steam()),
  'kubbeh-hamusta': () => bowl(['#cfd08a', '#e2e3b0'], each(pts(44, 38, 66, 37, 56, 44), kubbeh, 1.4) + each(pts(30, 42, 82, 42, 88, 36), cube('#8cb06a', '#e8f0c0', 3.2), 1.2) + herbs(8, 60, 39, 32, 5, 2, '#6f9a4a') + steam()),
  cholent: () => pot(['#6e3b1f', '#8a5230'], each(pts(38, 46, 64, 40, 86, 48), eggBrown, 1.3, false) + each(pts(50, 50, 74, 52, 30, 52), babyPotato.replace('#e0b56a', '#b9773a').replace('#f2d48a', '#d49a5a'), 1.3) + each(pts(54, 40, 78, 44), beefChunk, 1.4) + each(spread(6, 60, 46, 34, 10, 2), `<ellipse rx="2.6" ry="1.8" fill="#c9a06a" ${st(0.5)}/>`), C.potDark),
  'beef-potato-stew': () => pot(C.stewBrown, each(pts(40, 44, 64, 40, 80, 50, 52, 52), beefChunk, 1.5) + each(pts(30, 48, 74, 46, 90, 44, 62, 54), potatoCube, 1.3) + each(pts(46, 38, 86, 52), carrotCoin, 1.2) + herbs(6, 60, 46, 34, 10, 1, '#6b8f3a'), C.potBlue),
  goulash: () => pot(['#a8402a', '#c45a3a'], each(pts(40, 44, 64, 40, 80, 50, 52, 52), beefChunk, 1.5) + each(pts(30, 48, 74, 46, 90, 44), potatoCube, 1.3) + each(pts(46, 38, 62, 52, 86, 42), pepperStrip('#c8382a'), 1) + herbs(5, 60, 46, 34, 10, 1)),
  'kebab-tahini-tray': () => tray(['#e3c58e', '#f1dcaf'], each(pts(40, 40, 64, 42, 46, 54, 72, 56), kebab, 1.3) + each(pts(86, 40, 30, 58, 88, 58), tomatoSlice, 1.1) + flecks(spread(12, 60, 48, 32, 14, 2), '#f6ecd0', 1.5, 0.8) + herbs(10, 60, 48, 34, 14, 3)),
  arayes: () => plate(each(pts(44, 52, 70, 50), `<path d="M-16 8l16-20 16 20z" fill="#d9a45a" ${st(1.3)}/><path d="M-14 8h28" stroke="#7a3f2a" stroke-width="3"/><path d="M-6-2l-4 7M0-6l-5 11M6-2l-4 7" stroke="#8a5a2a" stroke-width="1.5" stroke-linecap="round"/>`, 1.1, false) + at(92, 58, dollop('#efe1c0'), 0.9) + herbs(5, 60, 52, 24, 6, 1)),
  'eggplant-beef-bake': () => tray(C.sauce, each(pts(36, 40, 58, 38, 82, 42, 44, 56, 70, 56), eggplantSlice, 1.6) + groundMeat(spread(16, 60, 48, 32, 14, 1)) + herbs(8, 60, 48, 32, 14, 2)),
  'stuffed-cabbage': () => pot(C.sauce, each(pts(40, 42, 62, 40, 84, 44, 48, 52, 72, 52), cabbageRoll, 1.3) + dots(pts(54, 46, 78, 48, 34, 50), '#5b3520', 1.3) + herbs(5, 60, 46, 34, 10, 1)),
  'stuffed-eggplant-meat': () => plate(each(pts(44, 54, 76, 54), `<path d="M-16 0c0-6 7-9 16-8 9 0 15 3 15 8s-6 8-15 8c-9 0-16-2-16-8z" fill="#5b3a6e" ${st(1.3)}/><path d="M-12 0c0-3 6-5 12-5 7 0 11 2 11 5s-4 5-11 5c-6 0-12-2-12-5z" fill="#c4462f"/>` + groundMeat(spread(8, 0, 0, 9, 3, 1)) + dots(pts(-4, -2, 4, 1), '#f3e3b8', 1.1), 1.2, false) + herbs(8, 60, 52, 30, 6, 2)),
  'moroccan-meatballs-peas': () => pot(['#c9b04a', '#dcc66a'], peas(spread(20, 60, 47, 38, 12, 1)) + each(pts(40, 44, 58, 40, 76, 44, 50, 53, 70, 53, 88, 50), meatball(), 1.2) + herbs(12, 60, 46, 36, 11, 2, '#3d7f2c')),
  'kofta-potato-tray': () => tray(C.sauce, each(pts(36, 40, 84, 42, 60, 60), tomatoSlice, 1.2) + each(pts(48, 44, 72, 46, 44, 56, 70, 58), kebab, 1.25) + each(pts(30, 54, 90, 56, 58, 36), wedge('#f2d48a'), 1.2) + herbs(8, 60, 48, 32, 14, 2)),
  'sirloin-amba-pita': () => pitaPocket(each(spread(8, 60, 36, 24, 7, 1), steakSlice, 1.5) + each(pts(36, 40, 84, 40), (i) => (i ? cucCube : tomatoCube), 1.3) + drizzle('M32 30q14 8 28 0t28 0', '#f2b13a', '#c98a2a', 2) + tahini('M40 38q10 4 20 0')),
  // ---------- fish (2)
  'lavrak-herbs': () => tray(['#e8c88a', '#f3dcae'], each(pts(30, 56, 90, 56, 40, 62, 80, 62), (i) => (i % 2 ? zucchiniRound : cherryTomato), 1.3) + at(60, 46, wholeFish(), 1.2) + each(pts(52, 46, 62, 44), lemonSlice(), 0.65) + herbs(10, 60, 48, 32, 14, 1)),
  'grilled-mullet': () => plate(each(pts(48, 48, 56, 60), wholeFish(true, '#e0a08a'), 0.85, false) + at(92, 50, lemonWedge, 1.4) + each(pts(90, 62, 28, 58), babyPotato, 1.1) + herbs(5, 54, 54, 20, 6, 1)),
  'salmon-tahini-crust': () => plate(at(36, 56, mound(15, 10, '#e8d3a6', '#c9a86a', 14)) + at(70, 52, salmon(), 1.25) + `<path d="M54 46h30q4 0 4 4" stroke="#e3e8c0" stroke-width="5" fill="none" stroke-linecap="round"/>` + herbs(10, 70, 46, 14, 2, 1, '#3d7f2c')),
  'fish-patties-tomato': () => pan(C.sauce, each(pts(36, 40, 58, 34, 76, 44, 44, 58, 66, 58), `<circle r="4.9" fill="#e3c391" ${st(1)}/><path d="M-4.7 1.6q4.7 3.4 9.4 0a4.9 4.9 0 0 1-9.4 0z" fill="#c4462f" opacity=".85"/><circle cx="-1.6" cy="-.4" r=".6" fill="#4f8a3a"/><circle cx="1.9" cy="-1.4" r=".6" fill="#4f8a3a"/><path d="M-2.7-2.6a3.4 3.4 0 0 1 3.4-1" stroke="#f6e6c6" stroke-width="1.2" fill="none" stroke-linecap="round"/>`, 1.3) + herbs(12, 55, 47, 34, 24, 1)),
  'fish-parcels': () => parchment(at(56, 50, whiteFish('#f4ece0'), 1.25) + each(pts(36, 52, 84, 50, 70, 58), zucchiniRound, 1.2) + each(pts(46, 58, 80, 42), pepperStrip(), 1) + at(62, 46, lemonSlice(), 0.8) + each(pts(40, 44, 90, 56), olive(), 1) + herbs(6, 60, 50, 26, 6, 1)),
  'fish-schnitzel': () => plate(at(46, 56, schnitzel('#dcab5a'), 1.1, -8) + at(60, 47, schnitzel('#e0b25e'), 1, 6) + each(pts(88, 58, 96, 50), wedge(), 1.1) + at(84, 44, lemonWedge, 1.3)),
  // ---------- fish (3)
  'salmon-skewers': () =>
    plate(at(50, 52, mound(26, 12, '#c9a46a', '#a8823e', 24)) + herbs(8, 50, 47, 20, 4, 1, '#6f9a4a') + skewer(each(pts(26, 56.5, 42, 55, 58, 53.4, 74, 51.8, 90, 50.2), (i) => [salmonCube, zucchiniRound, salmonCube, pepperCube(), salmonCube][i], 1.6, false), 54) + at(96, 63, lemonWedge, 1.3)),
  'tuna-tomato-pasta': () =>
    bowl(C.sauce, each(spread(14, 60, 37, 34, 7, 1), penne('#f0b860'), 1.4) + each(pts(46, 35, 70, 39, 58, 32), tunaChunk, 1.4) + each(pts(38, 39, 82, 36, 64, 43), olive(), 1.1) + herbs(8, 60, 36, 28, 6, 2) + dots(spread(4, 60, 36, 26, 6, 3), '#a8302a', 0.7)),
  // ---------- soups (3)
  'tomato-soup': () => bowl(['#d8492f', '#e8684a'], each(pts(44, 37, 56, 34, 70, 38, 60, 41), cube('#d9a45a', '#f0c88a', 2.8), 1.3) + each(pts(77, 35, 48, 42), leaf('#3d8f3a'), 1.3) + oil(64, 36, 7, 2) + steam()),
  'cauliflower-soup': () => bowl(['#efe6cf', '#f8f2e2'], oil(54, 37, 9, 2.5) + flecks(spread(9, 60, 37, 26, 6, 1), '#e3c088', 2, 0.8) + dots(spread(8, 60, 38, 30, 6, 2), '#8a7a6a', 0.6) + herbs(4, 64, 37, 14, 3, 3) + steam()),
  'pea-soup': () => bowl(['#8cbf4a', '#a8d46a'], peas(spread(7, 60, 38, 24, 5, 1)) + each(pts(46, 40, 76, 38), carrotCoin, 1.1) + each(pts(68, 35, 52, 34), leaf('#2f7a2a'), 1.2) + oil(58, 39, 6, 1.8) + steam()),
  'vegetable-soup': () =>
    bowl(['#e8a84a', '#f2c26a'], each(pts(40, 37, 76, 36, 58, 42), zucchiniRound, 1.3) + each(pts(50, 34, 84, 40), potatoCube, 1.2) + each(pts(64, 33, 36, 42), pumpkinCube, 1.2) + each(pts(68, 41, 46, 41), carrotCoin, 1.1) + each(pts(56, 37, 74, 42), whiteBean, 1.1) + herbs(8, 60, 38, 30, 5, 1, '#3d7f2c') + steam()),
  'mushroom-soup': () => bowl(['#b08a64', '#c9a682'], each(pts(46, 36, 60, 34, 74, 38), mushroom('#8a6446'), 1.3) + flecks(spread(10, 60, 38, 28, 6, 1), '#6b8f3a', 1.2, 0.5) + oil(56, 41, 6, 1.8) + steam()),
  'bean-soup': () => bowl(['#d0703a', '#e08a50'], each(spread(10, 60, 38, 32, 6, 1), whiteBean, 1.3) + each(pts(42, 36, 78, 40), carrotCoin, 1.2) + each(pts(66, 35, 50, 42), cube('#a8c66c', '#d4e8a0', 2.4), 1.1) + herbs(6, 60, 38, 28, 5, 2) + steam()),
  harira: () => bowl(['#b8582a', '#cf7444'], dots(spread(14, 60, 38, 32, 6, 2), '#e0803a', 1) + each(spread(8, 60, 38, 30, 6, 1), chickpea, 1.2) + herbs(10, 60, 37, 30, 6, 3, '#3d7f2c') + at(92, 36, lemonWedge, 1.2) + steam()),
  'borscht-parve': () => bowl(['#a3204a', '#c03a64'], shreds(spread(10, 60, 38, 30, 6, 1), '#d65a80') + each(pts(48, 36, 72, 40), cube('#e8b0b8', '#f6d6da', 2.8), 1.2) + herbs(10, 60, 37, 30, 6, 2, '#5f9a3a') + steam()),
  // ---------- vegetables & pies
  'okra-tomato': () => pot(C.sauce, each(spread(9, 60, 46, 34, 10, 1), okra, 1.2) + herbs(8, 60, 46, 34, 10, 2, '#3d7f2c') + oil(52, 44, 8, 2)),
  'green-beans-tomato': () => pot(C.sauce, each(spread(12, 60, 46, 34, 10, 1), greenBean, 1.2) + each(pts(46, 48, 72, 44, 60, 52), potatoCube, 1.4) + paprika(6, 60, 46, 30, 9, 2)),
  'potato-latkes': () =>
    plate(each(pts(36, 54, 52, 49, 68, 53, 44, 62, 60, 61), latke(), 1.6, false) + at(91, 52, `<ellipse rx="10" ry="6" fill="#f6efe3" ${st(1.1)}/><ellipse cy="-.6" rx="7.6" ry="4" fill="#efd9a0"/>`, 1) + shreds(pts(89, 51, 93, 52), '#d9b45a')),
  'baked-latkes': () => tray(['#efe2c8', '#f6ecd8'], each(pts(36, 38, 60, 37, 84, 38, 36, 56, 60, 56, 84, 56), latke('#e3b25c'), 1.45, false) + herbs(6, 60, 47, 34, 14, 1)),
  'cauliflower-patties': () => plate(each(pts(40, 52, 58, 48, 76, 52, 50, 61, 68, 61), patty('#e3c08a', '#4f9e3a'), 1.35, false) + tahini('M38 50q20-8 40 0') + at(94, 54, lemonWedge, 1.3)),
  'zucchini-feta-patties': () =>
    plate(each(pts(40, 52, 58, 48, 50, 61, 68, 60), patty('#d4ae5c', '#3d7f2c'), 1.35, false) + dots(pts(44, 50, 62, 46, 54, 59, 72, 58), '#ffffff', 1) + at(88, 52, dollop(), 1.1) + herbs(5, 88, 49, 6, 2, 1, '#4f8a3a')),
  'leek-patties': () => plate(each(pts(40, 52, 58, 48, 76, 52, 50, 61, 68, 61), patty('#d9b064', '#7aa84a'), 1.35, false) + each(pts(95, 50, 91, 62), lemonWedge, 1.2)),
  'potato-kugel': () =>
    plate(
      at(
        54,
        58,
        block('#b9772b', '#efcf7a', 17, 10, 7) +
          `<path d="M-14-1q2-1 4 0M-6 1.6q2-1 4 0M2-1.4q2-1 4 0M9 1.6q2-1 4 0M-11 2.6q2-1 4 0M5 2.8q2-1 4 0" stroke="#c99a4a" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M-16.3 4.2h32.6" stroke="#b9772b" stroke-width="1.6"/>` +
          dots(pts(-6, -9, 4, -10, 12, -9, -1, -7), '#8a4a1a', 1.2),
        1.4,
      ),
    ),
  'sweet-potato-pashtida': () => plate(at(54, 58, block('#d9772a', '#f3a35a', 17, 10, 7) + dots(pts(-10, 0, -2, 2, 6, -1, 12, 2), '#f8c08a', 1) + dots(pts(-6, -9, 4, -10, 12, -9), '#a8521a', 1.1), 1.3)),
  'broccoli-pashtida': () =>
    plate(at(54, 58, block('#e8c25a', '#f6e6b8', 17, 10, 7) + each(pts(-10, 0, -1, 2, 8, -1), `<circle r="2" fill="#4f8f3a" ${st(0.5)}/>`) + dots(pts(-8, -9, 2, -10, 12, -8, 6, -7), '#c98a3a', 1.2) + each(pts(-3, -8, 9, -9), broccoli, 0.6), 1.3)),
  spanakopita: () =>
    plate(at(54, 58, block('#e3a850', '#4f8f3a', 17, 10, 7) + `<path d="M-16.3-3.4h32.6M-16.3 3.6h32.6" stroke="#e3a850" stroke-width="2.4"/>` + dots(pts(-10, 0, -2, 0.4, 6, -0.4, 12, 0.4), '#ffffff', 1) + `<path d="M-12-8q4-2 8 0t8 0 8 0" stroke="#f4cf86" stroke-width="1.2" fill="none"/>`, 1.3)),
  'cheese-bourekas': () => plate(each(pts(44, 50, 74, 48, 56, 61, 86, 60), (i) => at(0, 0, borekaTri, 1, [-8, 6, 4, -6][i]), 1.3, false)),
  'potato-bourekas': () => plate(each(pts(42, 50, 72, 48, 54, 62, 84, 60), (i) => at(0, 0, borekaSquare, 1, [-6, 5, 3, -5][i]), 1.3, false)),
  'eggplant-shakshuka': () => pan(C.sauce, each(spread(9, 55, 47, 32, 22, 1), cube('#d9a05b', '#6b3f4a', 3), 1.2) + at(40, 40, egg, 1.15) + at(68, 38, egg, 1.15) + at(56, 58, egg, 1.15) + herbs(10, 55, 47, 34, 24, 2)),
  'stuffed-peppers-veg': () => pot(C.sauce, each(pts(38, 44, 60, 40, 82, 44), stuffedPepper('#efe2c0'), 1.25, false) + herbs(6, 60, 50, 34, 6, 1)),
  'eggplant-tahini-halves': () =>
    plate(at(42, 54, eggplantHalf, 1.05, -8) + at(79, 56, eggplantHalf, 1.05, 8) + tahini('M30 50q10 6 20 0t20 0 20 0') + pom(spread(14, 60, 53, 30, 7, 1)) + herbs(8, 60, 53, 30, 7, 2)),
  'artichoke-fava-stew': () =>
    pot(['#e0b84a', '#efd070'], each(spread(12, 60, 46, 36, 10, 2), fava, 1.1) + each(pts(40, 44, 62, 40, 82, 46, 52, 52), artichoke, 1.3, false) + herbs(8, 60, 46, 34, 10, 3, '#3d7f2c') + at(88, 40, lemonSlice(), 0.9)),
  'kohlrabi-salad': () =>
    bowl(['#eef2d6', '#f8faea'], shreds(spread(18, 60, 37, 34, 7, 1), '#b9cf7a') + each(pts(44, 34, 74, 36, 58, 41), appleSlice, 1.2) + each(pts(36, 38, 84, 38, 66, 32), almond, 1) + each(pts(52, 37, 78, 41), leaf('#3d8f3a'), 1)),
  // ---------- dairy pasta & bakes
  'pasta-rose': () =>
    plate(`<ellipse cx="60" cy="54" rx="32" ry="13" fill="#e8846a"/>` + each(spread(14, 60, 54, 26, 9, 1), penne('#f2b48a'), 1.4) + each(pts(72, 48, 46, 58), leaf(), 1.3) + flecks(spread(8, 60, 53, 20, 6, 2), '#f6eed6', 1.6, 0.8)),
  'mushroom-cream-pasta': () =>
    plate(at(60, 54, spaghetti('#e9d6b0'), 1.9) + `<path d="M38 50c4-9 36-10 44 0-8 7-36 7-44 0z" fill="#efe0bc" ${st(0.9)}/>` + each(pts(48, 47, 60, 44, 72, 48, 58, 51), mushroom('#a07a58'), 1.25) + herbs(6, 60, 47, 14, 4, 1, '#6b8f3a') + dots(spread(6, 60, 47, 12, 3, 2), '#6b5a4a', 0.6)),
  'ricotta-spinach-bake': () =>
    tray(C.sauce, each(spread(16, 60, 47, 32, 14, 1), penne('#f0c25a'), 1.3) + flecks(spread(10, 60, 47, 30, 13, 2), '#2f7a2a', 2.4, 1.2) + melted(pts(40, 40, 70, 44, 52, 56, 82, 56)) + each(pts(60, 36, 34, 52, 86, 40), dollop(), 0.6)),
  'mac-cheese-light': () => bowl(['#f2c04a', '#f8d77a'], each(spread(18, 60, 37, 34, 7, 1), macaroni, 1.2) + each(pts(42, 34, 78, 36, 60, 42), broccoli, 1.2) + dots(spread(5, 60, 37, 26, 5, 2), '#e0a030', 1)),
  'homemade-pizza': () =>
    board(
      `<ellipse cx="57" cy="49" rx="42" ry="18" fill="#e0a45a" ${st(1.4)}/><ellipse cx="57" cy="48" rx="36" ry="14" fill="#d9482f"/>` +
        melted(spread(8, 57, 48, 30, 10, 1)) +
        each(pts(42, 44, 70, 52, 58, 42), mushroom('#c9a682'), 1.1) +
        each(pts(48, 53, 74, 42, 36, 50), pepperStrip(), 0.8) +
        each(pts(64, 47, 50, 46, 80, 49), olive(), 1) +
        dots(spread(10, 57, 48, 30, 10, 3), '#4f7f37', 0.6),
    ),
  'cheese-toast': () => plate(at(44, 56, toastHalf, 1.3, 0) + at(60, 50, toastHalf, 1.3, 180) + each(pts(92, 48, 98, 57), cucSlice, 1.1) + at(88, 64, tomatoSlice, 1) + each(pts(26, 60, 30, 66), olive(), 1)),
  'challah-french-toast': () =>
    plate(at(46, 54, breadSlice('#eebd5e', '#b9772b'), 2, -12) + at(70, 54, breadSlice('#eebd5e', '#b9772b'), 2, 10) + each(pts(90, 46, 95, 58, 28, 60), strawberry, 1.3) + honey('M38 46q12 6 24 0t20 2') + dots(spread(8, 58, 52, 20, 6, 1), '#8a5a2a', 0.6)),
  pancakes: () =>
    plate(at(60, 62, pancakes(4), 0.95) + silan('M40 34q6 8 2 18M80 34q-4 8 0 16') + each(pts(48, 27, 58, 25, 68, 27, 62, 30, 52, 30), blueberry, 1.4) + each(pts(98, 58, 22, 60, 94, 66), blueberry, 1.3)),
  'cheese-blintzes': () => plate(each(pts(44, 50, 60, 55, 76, 60), at(0, 0, blintz, 1, -18), 1.25, false) + dots(spread(10, 60, 54, 26, 8, 1), '#ffffff', 0.8)),
  'mushroom-omelette': () =>
    plate(at(48, 52, omelette('#8a5a3b'), 1.15) + each(pts(40, 46, 54, 44), mushroom('#a07a58'), 0.9) + each(pts(86, 48, 92, 56), tomatoSlice, 1.1) + at(84, 62, breadSlice('#c9a06a'), 0.9, 10)),
  'labneh-balls': () =>
    plate(`<ellipse cx="54" cy="55" rx="26" ry="11" fill="#d9b23a" opacity=".55"/>` + each(pts(42, 53, 54, 50, 66, 53, 48, 60, 62, 60), ball('#fbf7ee', '#7d8a3a'), 1.25, false) + each(pts(92, 48, 96, 58), cucSlice, 1.2) + at(86, 66, pitaTri('#d9b483'), 1.2, 20)),
  // ---------- breakfast & sweets
  granola: () =>
    bowl(
      ['#c98f4a', '#dcaa62'],
      `<path d="M14 42q2-19 46-19t46 19q-46 10-92 0z" fill="#d9a050" ${st(1.4)}/>` +
        each(spread(22, 60, 35, 36, 8, 1), (i) => `<path d="M-3 1q0-3.4 3-3.4t3 3.4q-3 1.6-6 0z" fill="${i % 2 ? '#b98238' : '#c98f45'}"/>`, 1.2) +
        each(pts(44, 31, 70, 29, 58, 37, 84, 36, 34, 38), almond, 1) +
        flecks(spread(8, 60, 34, 30, 7, 2), '#4a2a1a', 1.4, 1) +
        flecks(spread(10, 60, 33, 30, 7, 3), '#fbf6ea', 1.6, 0.7),
      C.bowlSand,
    ),
  'chia-pudding': () =>
    glass(
      [
        ['#e8e0d0', 30],
        ['#f7b733', 12],
      ],
      dots(spread(22, 60, 63, 14, 11, 1), '#3b3640', 0.55) + each(pts(50, 34, 60, 32, 70, 34, 56, 36, 66, 36), mangoCube, 1.2, false) + at(72, 30, leaf('#3d8f3a'), 1.1),
      true,
    ),
  'banana-tahini-shake': () =>
    glass([['#e3cfa4', 56]], `<path d="M72 2l-9 36" stroke="#e5484d" stroke-width="3.2" stroke-linecap="round"/>` + at(42, 16, bananaSlice, 1.6) + dots(pts(54, 23, 62, 22, 58, 25, 66, 24), '#8a5a2a', 0.8)),
  'yogurt-halva': () =>
    bowl(
      C.yogurt,
      silan('M38 38q14-6 36 2') +
        each(pts(46, 35, 62, 32, 74, 38, 54, 41), `<path d="M-4.6-3l7-1 2.6 3.6-1.4 3.8-7.4.6-2-3.4z" fill="#dcc08a" ${st(0.9)}/><path d="M-3-1.2l5-.6M-2.6 1.4l5.4-.4" stroke="#b9975e" stroke-width=".7" stroke-linecap="round"/>`, 1.4) +
        dots(spread(12, 60, 37, 26, 5, 1), '#7fb04a', 1.1),
    ),
  'fruit-salad': () =>
    bowl(['#f6e7c8', '#fbf2de'], each(pts(42, 36, 70, 34), appleSlice, 1.2) + each(pts(56, 33, 84, 38), orangeSlice, 0.9) + each(pts(48, 41, 76, 41), strawberry, 1.1) + each(pts(62, 38, 36, 40), bananaSlice, 1.2) + pom(spread(10, 60, 37, 30, 6, 1)) + at(66, 31, leaf('#3d8f3a'), 1.2)),
  malabi: () =>
    glass(
      [
        ['#f3e6cc', 36],
        ['#9a4a22', 7],
      ],
      `<ellipse cx="60" cy="36" rx="20" ry="2.6" fill="#b8642e"/>` + flecks(spread(9, 60, 35, 16, 2, 1), '#7fb04a', 1.8, 1.1) + flecks(spread(9, 60, 35, 16, 2, 2), '#ffffff', 2, 0.8),
      true,
    ),
  'tahini-cookies': () => plate(each(pts(42, 52, 60, 47, 78, 52, 50, 61, 70, 61), cookie('#ecd09a', '#ecd09a') + at(0, -1, almond, 0.7, 90), 1.25, false)),
  basbousa: () => tray(['#c98a3a', '#d9a04a'], each(pts(32, 36, 48, 36, 64, 36, 80, 36, 40, 42, 56, 42, 72, 42, 88, 42, 32, 48, 48, 48, 64, 48, 80, 48, 40, 54, 56, 54, 72, 54, 88, 54, 32, 60, 48, 60, 64, 60, 80, 60), basbousa, 1, false) + flecks(spread(14, 60, 48, 32, 14, 1), '#fbf6ea', 1.2, 0.6)),
  'apple-cake': () =>
    plate(at(52, 58, block('#c98a3a', '#f3dca0', 17, 11, 7) + each(pts(-10, 0.6, -1, 1.6, 8, 0), `<path d="M-3 1.6a3.4 2.6 0 0 1 6 0z" fill="#fbf1cf" stroke="#d9a050" stroke-width=".6"/>`) + dots(pts(-6, -9, 4, -10, 12, -9), '#8a5a2a', 0.9), 1.3) + at(94, 58, walnut, 1.3)),
  'banana-bread': () => board(at(44, 50, loafSlice, 1.6, -8) + at(68, 50, loafSlice, 1.6, 8) + each(pts(91, 44, 96, 53), bananaSlice, 1.4) + at(90, 61, walnut, 1.2)),
  'coconut-macaroons': () => plate(each(pts(40, 52, 56, 48, 72, 52, 48, 61, 64, 60, 80, 59), macaroon, 1.3, false)),
  'chocolate-dates': () => plate(each(pts(40, 50, 56, 48, 72, 48, 86, 51, 34, 60, 50, 59, 66, 59, 82, 60), chocoDate, 1.15, false)),
  'chocolate-mousse-avocado': () =>
    bowl(['#5a3420', '#6e4430'], `<path d="M40 38q10-6 20 0t20 0" stroke="#7a4a30" stroke-width="2" fill="none" stroke-linecap="round"/>` + each(pts(70, 36, 76, 38, 82, 36, 88, 38), bananaSlice, 1.3, false) + at(40, 36, leaf('#3d8f3a'), 1.2, -20) + dots(spread(8, 56, 40, 20, 4, 1), '#3b2418', 0.7), C.bowlRose),
  'rice-pudding': () => bowl(['#f8f1de', '#fdf8ec'], flecks(spread(12, 60, 38, 30, 6, 1), '#5b3520', 1.5, 1.1) + `<path d="M44 38q8-4 16 0t16 0" stroke="#c9884a" stroke-width="1.6" fill="none" opacity=".7"/>` + dots(spread(14, 60, 38, 28, 6, 2), '#b9773a', 0.6), C.bowlBlue),
  'baked-sufganiyot': () => plate(each(pts(40, 52, 60, 48, 80, 52, 50, 62, 70, 62), sufganiya, 1.25, false)),
  // ---------- Israeli favourites (2)
  'sabich-classic': () =>
    pitaPocket(each(pts(38, 36, 52, 30, 70, 32, 84, 38), eggplantSlice, 1.5) + each(pts(46, 40, 64, 38), eggHalf, 1.1) + chopped(60, 43, 24, 4, 8, 1) + drizzle('M34 32q14 8 28 0t26 0', '#f2b13a', '#c98a2a', 1.8) + tahini('M40 38q10 4 20 0t20 0') + herbs(6, 60, 30, 22, 4, 2)),
  'hummus-meat': () =>
    platter(spread_(C.hummus) + groundMeat(spread(26, 60, 46, 14, 7, 1)) + flecks(spread(8, 60, 45, 12, 5, 2), '#f3dfae', 1.6, 0.9) + herbs(8, 60, 46, 30, 16, 3) + at(100, 30, pitaTri('#f2dcae'), 1.3, 30) + at(18, 66, pitaTri('#f2dcae'), 1.2, -30)),
  'pargit-amba-bowl': () =>
    bowl(
      ['#f3d36b', '#f8e3a0'],
      flecks(spread(14, 60, 38, 34, 7, 1), '#e8c25a', 1.4, 0.7) +
        at(48, 35, glazedThigh('#c98a3a', '#e8b46a'), 0.9) +
        at(66, 34, glazedThigh('#c98a3a', '#e8b46a'), 0.85, 20) +
        each(pts(36, 41, 46, 43), cucCube, 1.2) +
        shreds(pts(76, 40, 82, 37, 86, 42), '#8e3fa0') +
        drizzle('M42 33q10 6 22 0', '#f2b13a', '#c98a2a', 1.6) +
        tahini('M56 40q8 3 16 0'),
    ),
  'jerusalem-kugel': () =>
    plate(at(54, 58, block('#7a3f1a', '#a8622a', 17, 10, 7) + `<path d="M-15-1.6q3-2 6 0t6 0 6 0 6 0 6 0M-15 2.4q3-2 6 0t6 0 6 0 6 0 6 0" stroke="#c98a4a" stroke-width="1" fill="none"/>` + dots(pts(-8, -9, 2, -10, 12, -8, 6, -7, -2, -8), '#2a1a12', 0.8), 1.3)),
  // ---------- soups & stews (4)
  'zucchini-soup': () => bowl(['#b5cf7a', '#cde09a'], oil(54, 37, 9, 2.5) + each(pts(46, 35, 72, 38), zucchiniRound, 1.1) + herbs(8, 60, 38, 26, 5, 1, '#4f8a3a') + steam()),
  'sweet-potato-lentil-soup': () => bowl(['#e8853a', '#f2a258'], dots(spread(12, 60, 38, 28, 6, 1), '#d0602a', 1) + at(84, 38, lemonWedge, 1.2) + herbs(5, 58, 37, 20, 4, 2) + oil(50, 38, 6, 1.8) + steam()),
  'chickpea-spinach-stew': () => pot(C.sauce, each(spread(14, 60, 46, 36, 11, 1), chickpea, 1.15) + each(spread(7, 60, 46, 32, 10, 2), spinach, 1.3) + paprika(6, 60, 46, 30, 9, 3)),
  'pumpkin-lentil-stew': () => pot(['#c8783a', '#dc9450'], dots(spread(30, 60, 46, 38, 12, 1), '#6e5a34', 1.3) + each(spread(9, 60, 46, 34, 10, 2), pumpkinCube, 1.3) + herbs(10, 60, 46, 34, 10, 3, '#3d7f2c')),
  // ---------- fish & more (4)
  'fish-chickpeas-cumin': () =>
    pan(C.sauce, each(spread(12, 55, 47, 32, 22, 1), chickpea, 1.1) + at(42, 42, whiteFish(), 1.1, -8) + at(66, 56, whiteFish(), 1.1, 6) + each(pts(76, 36, 28, 56), lemonSlice(), 0.9) + herbs(12, 55, 47, 34, 24, 2, '#3d7f2c') + dots(spread(6, 55, 47, 28, 20, 3), '#8a5a2a', 0.7)),
  'salmon-patties': () => plate(each(pts(40, 52, 58, 48, 50, 61, 68, 60), patty('#e8946a', '#4f8a3a'), 1.35, false) + at(88, 48, lettuce(), 1.2) + each(pts(92, 60, 82, 64), cucSlice, 1.1) + at(28, 60, lemonWedge, 1.1)),
  'israeli-breakfast': () =>
    platter(
      at(34, 36, egg, 1.05) +
        at(52, 30, egg, 1) +
        chopped(78, 37, 12, 6, 12, 1) +
        at(34, 58, dollop(), 1.1) +
        oil(34, 56, 4, 1.4) +
        zaatar(6, 34, 55, 5, 2, 1) +
        at(55, 62, dollop('#fffdf8'), 1) +
        dots(spread(6, 55, 61, 5, 2, 1), '#efe6d2', 1) +
        each(pts(74, 58, 81, 63, 71, 65), olive(), 1.1) +
        at(97, 52, breadSlice('#c9a06a'), 1.1, 12),
    ),
  tzatziki: () => bowl(C.yogurt, shreds(spread(14, 60, 38, 30, 6, 1), '#8cc06a') + oil(56, 38, 8, 2.4) + each(pts(72, 36, 46, 41), leaf('#3d8f3a'), 1.1) + herbs(6, 60, 38, 26, 5, 2, '#4f8a3a')),
};

// ---------------------------------------------------------------- generic + automatic
const GENERIC: Record<Art, Pic> = {
  pan: () => pan(C.sauce, at(40, 44, egg) + at(66, 50, egg) + herbs(8, 55, 47, 32, 22, 1)),
  pot: () => pot(C.stewBrown, each(spread(8, 60, 46, 34, 10, 1), (i) => (i % 2 ? carrotCoin : potatoCube)) + herbs(8, 60, 46, 34, 10, 2)),
  bowl: () => bowl(C.cream, each(spread(8, 60, 36, 28, 6, 1), (i) => [tomatoCube, cucCube, carrotCoin][i % 3]) + herbs(6, 60, 37, 28, 6, 2)),
  salad: () => bowl(['#9ccc65', '#b6dc84'], each(spread(10, 60, 34, 30, 7, 1), (i) => [tomatoCube, cucCube, lettuce()][i % 3], 0.9) + herbs(6, 60, 35, 28, 6, 2)),
  plate: () => plate(at(42, 54, rice(15, 11)) + at(74, 54, chickenThigh) + chopped(92, 58, 6, 3, 5, 1)),
  pita: () => pitaPocket(chopped(60, 38, 22, 7, 12, 1) + tahini('M36 32q12 8 24 0t24 0')),
  fish: () => plate(at(56, 54, whiteFish(), 1.4) + at(90, 52, lemonWedge, 1.2) + herbs(6, 56, 52, 14, 5, 1)),
  chicken: () => plate(at(48, 54, chickenThigh, 1.3) + each(pts(78, 50, 88, 58, 74, 60), babyPotato) + herbs(6, 60, 54, 26, 6, 1)),
  egg: () => plate(at(48, 54, omelette(), 0.8) + at(84, 54, tomatoSlice)),
  pasta: () => plate(at(60, 54, spaghetti(), 1.5) + `<path d="M50 48c2-5 10-7 14-5 5-1 10 2 9 6-2 4-21 4-23-1z" fill="#cf4630" ${st(1.1)}/>` + herbs(5, 60, 47, 10, 3, 1)),
  sweet: () => plate(each(pts(42, 54, 60, 50, 78, 56), cookie(), 1.1)),
  soup: () => bowl(C.broth, each(spread(6, 60, 39, 30, 5, 1), (i) => (i % 2 ? carrotCoin : potatoCube)) + herbs(6, 60, 39, 30, 5, 2) + steam()),
  burger: () => burger(),
  pizza: () => board(`<ellipse cx="60" cy="50" rx="40" ry="18" fill="#e0a45a" ${st(1.4)}/><ellipse cx="60" cy="49" rx="34" ry="14" fill="#d9482f"/>` + melted(spread(7, 60, 49, 28, 10, 1)) + each(spread(6, 60, 49, 26, 9, 2), olive())),
};

/** Own recipe: plate with its main protein, carb and vegetables (by weight). */
export function autoPic(r: Pick<Recipe, 'art' | 'ing'>, ing: Map<string, Ingredient>): string {
  const by = [...r.ing].sort((a, b) => b[1] - a[1]).map(([id]) => ing.get(id)).filter((x): x is Ingredient => !!x);
  const prot = by.find((i) => ['poultry', 'meat', 'fish', 'egg', 'legume'].includes(i.group));
  const carb = by.find((i) => i.group === 'grain' || i.id === 'potato' || i.id === 'sweet-potato');
  const veg = by.filter((i) => i.group === 'veg' && !['potato', 'sweet-potato', 'onion', 'garlic', 'crushed-tomatoes', 'tomato-paste'].includes(i.id)).slice(0, 2);
  if (!prot && !carb && !veg.length) return GENERIC[r.art]?.() ?? GENERIC.plate();
  const P: Record<string, string> = {
    poultry: chickenThigh,
    meat: each(pts(-6, 0, 4, 3), beefChunk, 1.2),
    fish: whiteFish(),
    egg: omelette(),
    legume: each(spread(10, 0, 0, 9, 4, 1), `<circle r="2.9" fill="#e8c78e" ${st(0.7)}/>`),
  };
  const carbArt = !carb
    ? ''
    : carb.id === 'potato'
      ? each(pts(-5, 0, 5, -2, 0, 4), babyPotato)
      : carb.id === 'sweet-potato'
        ? each(pts(-5, 0, 5, -2, 0, 4), cube('#f08a3c', '#f8b06a', 3.4))
        : ['pasta', 'pasta-ww'].includes(carb.id)
          ? spaghetti()
          : /pita|bread|tortilla|bun|challah/.test(carb.id)
            ? breadSlice()
            : rice(14, 10, carb.id === 'bulgur' || carb.id === 'couscous-ww' ? '#e4c48a' : '#fbf8f1');
  const V: Record<string, string> = { tomato: tomatoSlice, cucumber: cucSlice, 'red-pepper': pepperStrip(), carrot: carrotCoin, broccoli, zucchini: zucchiniRound, mushrooms: mushroom(), lettuce: lettuce(), eggplant: eggplantSlice, cauliflower: cauli() };
  const vegArt = veg.map((v, i) => each(spread(3, 0, 0, 5, 3, i + 1), V[v.id] ?? tomatoCube)).join('');
  return plate((carbArt ? at(40, 54, carbArt) : '') + (prot ? at(carbArt ? 70 : 54, 52, P[prot.group]) : '') + (vegArt ? at(90, 56, vegArt) : '') + herbs(5, 60, 54, 30, 6, 1));
}

/** True when the recipe has its own drawn picture. */
export const hasPic = (id: string) => Object.prototype.hasOwnProperty.call(DISH_PICS, id);

const cache = new Map<string, string>();
/** The picture of a recipe (cached). */
export function dishPic(r: Pick<Recipe, 'id' | 'art' | 'ing'>, ing: Map<string, Ingredient>): string {
  const hit = cache.get(r.id);
  if (hit) return hit;
  const fn = hasPic(r.id) ? DISH_PICS[r.id] : undefined;
  const svg = fn ? fn() : r.id.startsWith('my:') ? autoPic(r, ing) : (GENERIC[r.art] ?? GENERIC.plate)();
  if (fn) cache.set(r.id, svg);
  return svg;
}


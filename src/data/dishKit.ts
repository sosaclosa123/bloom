// Drawing kit for the dish pictures (dishPics.ts): one picture per recipe
// (owner, Dec 2026, demo D "tiles with a real picture per dish"). Drawn for
// Bloom in the demo's style: 120 x 90, soft brown outlines, real food colours,
// no gradients or ids (many pictures share one page). The shared sticker
// filter adds the white border + shadow.
//
// Items are drawn around (0, 0) and placed with at(x, y, item, scale, turn).

const L = '#5b4636';
/** Outline. */
export const st = (w = 1.3) => `stroke="${L}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const r1 = (n: number) => Math.round(n * 10) / 10;
export type Pt = [number, number];

export const at = (x: number, y: number, body: string, s = 1, turn = 0) =>
  `<g transform="translate(${r1(x)} ${r1(y)})${turn ? ` rotate(${turn})` : ''}${s !== 1 ? ` scale(${s})` : ''}">${body}</g>`;

/** n points spread evenly over an ellipse (sunflower pattern); seed turns the pattern. */
export function spread(n: number, cx: number, cy: number, rx: number, ry: number, seed = 0): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt((i + 0.5) / n);
    const a = i * 2.39996 + seed;
    out.push([r1(cx + r * rx * Math.cos(a)), r1(cy + r * ry * Math.sin(a))]);
  }
  return out;
}
/** The same item at every point (turned a little differently each time unless turn = false). */
export const each = (pts: Pt[], item: string | ((i: number) => string), s = 1, turn = true) =>
  pts.map(([x, y], i) => at(x, y, typeof item === 'string' ? item : item(i), s, turn ? ((i * 53) % 120) - 60 : 0)).join('');
/** Tiny flecks (herbs, spices, seeds) – no outline. */
export const flecks = (pts: Pt[], c: string, rx = 1.8, ry = 1.05) =>
  pts.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${(i * 67) % 180} ${x} ${y})" fill="${c}"/>`).join('');
export const dots = (pts: Pt[], c: string, r = 0.9) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
/** A sauce / drizzle line: dark edge + light middle. */
export const drizzle = (d: string, c = '#f3e8cf', edge = '#cdb58a', w = 2.2) =>
  `<path d="${d}" fill="none" stroke="${edge}" stroke-width="${w + 1.2}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
export const steam = (x = 60, y = 22) =>
  `<path d="M${x - 14} ${y}q-4-6 0-12M${x} ${y - 2}q-4-6 0-12M${x + 14} ${y}q-4-6 0-12" stroke="#c9bfb7" stroke-width="2" fill="none" stroke-linecap="round"/>`;

// ------------------------------------------------------------------ colours
export const C = {
  well: '#f1ede8',
  pan: '#3b3640',
  panEdge: '#2a252e',
  sauce: ['#cf4630', '#e4644a'] as [string, string],
  sauceDark: ['#b8402c', '#d35a40'] as [string, string],
  orangeSauce: ['#e07a3a', '#ef9a58'] as [string, string],
  curry: ['#e5a23a', '#f2c063'] as [string, string],
  broth: ['#ecbf4e', '#f7d77a'] as [string, string],
  brothPale: ['#efd9a0', '#f8ead0'] as [string, string],
  brown: ['#9a5a34', '#b97a4a'] as [string, string],
  stewBrown: ['#a8643a', '#c4844f'] as [string, string],
  green: ['#86a94a', '#a6c46a'] as [string, string],
  cream: ['#f3e6cc', '#fbf3e2'] as [string, string],
  white: ['#fbf8f1', '#ffffff'] as [string, string],
  hummus: ['#e2c48d', '#f3dfb4'] as [string, string],
  tahini: ['#ead8b0', '#f6ecd6'] as [string, string],
  yogurt: ['#f6f1e6', '#ffffff'] as [string, string],
  beet: ['#8e1c43', '#b33a62'] as [string, string],
  pumpkin: ['#eb9438', '#f6b45a'] as [string, string],
  lentil: ['#e08a3c', '#eea55a'] as [string, string],
  pea: ['#8cb04a', '#a8c86a'] as [string, string],
  mushroom: ['#b08a68', '#c9a888'] as [string, string],
  oil: ['#d9b23a', '#ecd06a'] as [string, string],
  choco: ['#5b3a29', '#7a5240'] as [string, string],
  // pots, bowls
  potRed: '#c8553d',
  potBlue: '#4d7186',
  potDark: '#3b3640',
  potGreen: '#6f8f5e',
  bowl: '#fbf6ee',
  bowlBlue: '#a9c4d9',
  bowlSage: '#b7cfa9',
  bowlRose: '#efc3bf',
  bowlSand: '#ecd7b4',
};
const darker: Record<string, string> = {
  '#c8553d': '#a8422e',
  '#4d7186': '#3b5868',
  '#3b3640': '#2a252e',
  '#6f8f5e': '#56734a',
};

// ------------------------------------------------------------------ vessels
/** Plate seen at an angle; food sits around (60, 54). */
export const plate = (body: string, color = '#ffffff') =>
  `<ellipse cx="60" cy="58" rx="53" ry="24" fill="${color}" ${st(1.8)}/><ellipse cx="60" cy="57" rx="40" ry="16" fill="${color === '#ffffff' ? C.well : color}" opacity="${color === '#ffffff' ? 1 : 0.55}"/>${body}`;
/** Plate seen from above (spreads, hummus); food around (60, 47). */
export const platter = (body: string) =>
  `<ellipse cx="60" cy="48" rx="55" ry="37" fill="#ffffff" ${st(1.8)}/><ellipse cx="60" cy="47" rx="45" ry="29" fill="${C.well}"/>${body}`;
/** Frying pan from above (shakshuka); filling around (55, 47), rx 39, ry 28. */
export const pan = (f: [string, string], body: string) =>
  `<rect x="92" y="40" width="26" height="8" rx="4" fill="${C.pan}" stroke="${C.panEdge}" stroke-width="1.5" transform="rotate(-12 92 44)"/><ellipse cx="55" cy="48" rx="46" ry="34" fill="${C.pan}" stroke="${C.panEdge}" stroke-width="2"/><ellipse cx="55" cy="47" rx="39" ry="28" fill="${f[0]}"/><ellipse cx="51" cy="43" rx="27" ry="17" fill="${f[1]}" opacity=".55"/>${body}`;
/** Cooking pot with two handles; food around (60, 46), rx 43, ry 15. */
export const pot = (f: [string, string], body: string, color = C.potRed) =>
  `<path d="M12 50h-7a3.5 3.5 0 0 0 0 7h7M108 50h7a3.5 3.5 0 0 1 0 7h-7" fill="${color}" ${st(1.5)}/><path d="M12 46v14c0 13 22 22 48 22s48-9 48-22V46z" fill="${color}" ${st(1.8)}/><ellipse cx="60" cy="46" rx="48" ry="19" fill="${darker[color] ?? color}" ${st(1.8)}/><ellipse cx="60" cy="47" rx="43" ry="15.5" fill="${f[0]}"/><ellipse cx="55" cy="44" rx="28" ry="8" fill="${f[1]}" opacity=".6"/>${body}`;
/** Bowl from the side; surface around (60, 40), rx 50, ry 14 – heaped food can rise above it. */
export const bowl = (f: [string, string], body: string, color = C.bowl) =>
  `<path d="M10 40c0 26 22 42 50 42s50-16 50-42z" fill="${color}" ${st(1.8)}/><ellipse cx="60" cy="40" rx="50" ry="14" fill="${f[0]}" ${st(1.8)}/><ellipse cx="56" cy="38" rx="34" ry="8" fill="${f[1]}" opacity=".55"/>${body}`;
/** Baking dish at an angle; food around (60, 47), x 22-98, y 29-66. */
export const tray = (f: [string, string], body: string) =>
  `<path d="M11 44h-5a3 3 0 0 0 0 6h4M109 44h5a3 3 0 0 1 0 6h-4" fill="#f3ede3" ${st(1.4)}/><path d="M18 30q2-6 8-6h68q6 0 8 6l7 36q1 8-7 8H18q-8 0-7-8z" fill="#f3ede3" ${st(1.8)}/><path d="M24 31q1-3 5-3h62q4 0 5 3l5 31q1 5-4 5H23q-5 0-4-5z" fill="${f[0]}"/><path d="M30 34h56l3 20H28z" fill="${f[1]}" opacity=".45"/>${body}`;
/** Wooden board at an angle; food around (60, 48). */
export const board = (body: string) =>
  `<path d="M104 45h6a4.5 4.5 0 0 1 0 9h-6" fill="#d9a86c" ${st(1.4)}/><path d="M10 40q0-8 8-8h78q8 0 8 8v24q0 8-8 8H18q-8 0-8-8z" fill="#c4904f" ${st(1.6)}/><path d="M10 40q0-8 8-8h78q8 0 8 8v20q0 8-8 8H18q-8 0-8-8z" fill="#ddb077" ${st(1.6)}/><path d="M20 42h30M58 60h30M26 56h18" stroke="#c99a5e" stroke-width="1.2" stroke-linecap="round"/>${body}`;
/** Glass (shake, pudding cup): layers bottom-up [colour, height]; top at y 16 (tall) or 30 (cup). */
export function glass(layers: [string, number][], top = '', cup = false) {
  const y0 = cup ? 30 : 14,
    y1 = 82,
    w0 = cup ? 27 : 24,
    w1 = cup ? 21 : 18;
  const xl = (y: number) => 60 - (w0 + ((w1 - w0) * (y - y0)) / (y1 - y0));
  const xr = (y: number) => 120 - xl(y);
  let y = y1 - 3;
  let out = '';
  for (const [c, h] of layers) {
    const ya = y - h;
    out += `<path d="M${r1(xl(y) + 2)} ${r1(y)}L${r1(xl(ya) + 2)} ${r1(ya)}H${r1(xr(ya) - 2)}L${r1(xr(y) - 2)} ${r1(y)}z" fill="${c}"/>`;
    y = ya;
  }
  return `<ellipse cx="60" cy="${y1 + 1}" rx="${w1 + 4}" ry="3.5" fill="#000" opacity=".06"/>${out}<path d="M${r1(xl(y0))} ${y0}L${r1(xl(y1))} ${y1 - 2}q0 3 4 3h${r1(2 * w1 - 8)}q4 0 4-3L${r1(xr(y0))} ${y0}" fill="#ffffff" fill-opacity=".18" ${st(1.6)}/><path d="M${r1(xl(y0) + 5)} ${y0 + 6}L${r1(xl(y1) + 5)} ${y1 - 8}" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>${top}`;
}
/** Pita pocket from the side, tilted a little: fillings sit at (60, 26-46), heaped out of the top. */
export const pitaPocket = (fill: string, white = true) => {
  const p = white ? '#f2dcae' : '#d9b483';
  const spot = white ? '#d9b47a' : '#b48a58';
  return `<g transform="rotate(-7 60 56)"><path d="M22 47q38-17 76 0" fill="${p}" ${st(1.5)}/>${fill}<path d="M21 46q39 9 78 0q4 32-39 36q-43-4-39-36z" fill="${p}" ${st(1.7)}/><path d="M25 51q35 8 70 0" stroke="#fbf0d6" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M36 64q4 3 8 1M72 70q5 1 8-2M54 75q3 2 7 0M84 58q2 2 5 0" stroke="${spot}" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>`;
};
/** Two folded tortillas (fajitas) on a plate. */
export const wraps = (left: string, right: string) =>
  `<ellipse cx="60" cy="68" rx="55" ry="16" fill="#fff" ${st(1.8)}/><path d="M14 62Q30 26 62 34L56 70Q34 74 14 62z" fill="#e8cf9c" ${st(1.6)}/>${left}<path d="M58 70L64 32Q96 30 106 60Q86 74 58 70z" fill="#efd8a9" ${st(1.6)}/>${right}`;

// ------------------------------------------------------------------ eggs
export const egg = `<path d="M-9 1c-1-6 4-10 9-9 6 0 10 4 9 9-1 5-6 7-10 7-5 0-8-3-8-7z" fill="#fffdf8" ${st(1.1)}/><circle cx=".5" r="4.3" fill="#f6b21b" ${st(1)}/><ellipse cx="-1" cy="-1.5" rx="1.3" ry=".8" fill="#fde9a8"/>`;
export const eggHalf = `<ellipse rx="7" ry="5.4" fill="#fffdf8" ${st(1.1)}/><circle cy=".3" r="3.2" fill="#f4c23f" ${st(0.8)}/>`;
export const eggBrown = `<ellipse rx="6.2" ry="7.8" fill="#a8673a" ${st(1.1)}/><ellipse cx="-2" cy="-3" rx="1.7" ry="2.6" fill="#c98a55"/>`;
/** Folded omelette, ~44 x 18. */
export const omelette = (spots = '#58a63c') =>
  `<path d="M-22 5q1-17 22-17t22 17q-22 6-44 0z" fill="#f6d36b" ${st(1.4)}/><path d="M-14-2q4-5 10-6" stroke="#fbe7a6" stroke-width="2.2" fill="none" stroke-linecap="round"/>${dots(
    [
      [-8, 1],
      [3, -4],
      [10, 1],
      [-2, 3],
      [14, -3],
    ],
    spots,
    1.3,
  )}${dots(
    [
      [-13, 3],
      [6, 3],
      [0, -8],
    ],
    '#e0a34a',
    1.4,
  )}`;

// ------------------------------------------------------------------ poultry, meat, fish
export const chickenThigh = `<path d="M-12 2c-1-7 6-11 13-10 7 0 11 5 10 10-1 6-8 8-14 7-5-1-9-3-9-7z" fill="#d9913f" ${st(1.3)}/><path d="M-7-2c3-4 9-5 13-2" fill="none" stroke="#f0c27a" stroke-width="2.2" stroke-linecap="round"/><circle cx="4" cy="3" r="1.3" fill="#a8642a"/><circle cx="-5" cy="4" r="1" fill="#a8642a"/>`;
/** Dark glazed thigh (silan / soy / orange). */
export const glazedThigh = (c = '#a8582a', hi = '#d48a4a') =>
  `<path d="M-12 2c-1-7 6-11 13-10 7 0 11 5 10 10-1 6-8 8-14 7-5-1-9-3-9-7z" fill="${c}" ${st(1.3)}/><path d="M-7-2c3-4 9-5 13-2" fill="none" stroke="${hi}" stroke-width="2.2" stroke-linecap="round"/>`;
export const chickenBreast = `<path d="M-13 1c0-5 6-8 13-8s13 3 13 8-6 7-13 7-13-2-13-7z" fill="#e8b56c" ${st(1.3)}/><path d="M-7-5l-4 9M-1-6l-4 12M5-6l-4 12M11-4l-3 8" stroke="#a8642a" stroke-width="1.4" stroke-linecap="round"/>`;
export const chickenStrip = (c = '#d7a06b') => `<rect x="-6" y="-2.2" width="12" height="4.4" rx="2" fill="${c}" ${st(0.9)}/><path d="M-3-1h5" stroke="#f0c896" stroke-width="1" stroke-linecap="round"/>`;
export const chunk = (c = '#d8a03e', hi = '#efc27a') =>
  `<path d="M-5-3c2-3 7-2 8 1 1 3-1 6-5 6-4 0-5-4-3-7z" fill="${c}" ${st(0.9)}/><path d="M-2-2.4q2-1 3.6.4" stroke="${hi}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
export const beefChunk = chunk('#8a4b32', '#b97a5a');
export const schnitzel = (c = '#dca04e') =>
  `<path d="M-20 1c2-9 9-12 19-11 11 0 18 4 19 10 0 8-9 10-19 10-11 0-20-2-19-9z" fill="${c}" ${st(1.4)}/><path d="M-12-3c5-4 14-4 20-1" fill="none" stroke="#efc27a" stroke-width="2" stroke-linecap="round"/>${dots(
    [
      [-12, 3],
      [-5, -4],
      [3, 2],
      [10, -2],
      [-2, 6],
      [13, 4],
      [6, -6],
    ],
    '#b9772b',
    1.1,
  )}`;
/** Round fritter / patty ~17 x 11 (colour, specks). */
export const patty = (c = '#cf9445', specks = '#4f9e3a') =>
  `<ellipse rx="8.5" ry="5.6" fill="${c}" ${st(1.1)}/><path d="M-5-2.4q4-2.4 9-.6" stroke="#f0c27a" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>${dots(
    [
      [-3, 1.5],
      [2, -1],
      [4, 2.5],
      [-5.5, -1],
    ],
    specks,
    0.9,
  )}`;
export const meatball = (c = '#8a4b32') => `<circle r="5" fill="${c}" ${st(1.1)}/><path d="M-2.6-2.4a3.6 3.6 0 0 1 4-1" fill="none" stroke="#b97a5a" stroke-width="1.4" stroke-linecap="round"/>`;
export const kebab = `<rect x="-12" y="-3.6" width="24" height="7.2" rx="3.6" fill="#8a4b32" ${st(1.1)}/><path d="M-6-3.4l-2 6.8M0-3.6l-2 7.2M6-3.4l-2 6.8" stroke="#5e2f1e" stroke-width="1.2" stroke-linecap="round"/><path d="M-9-1.6h6" stroke="#b97a5a" stroke-width="1.1" stroke-linecap="round"/>`;
export const steakSlice = `<path d="M-3.5-7h7l1 14h-9z" fill="#8a4b32" ${st(1)}/><path d="M-1.8-5h3.6l.6 10h-4.8z" fill="#d9786c"/>`;
export const liver = `<path d="M-6-1c1-4 8-5 11-1 2 3-2 6-6 6-4 0-6-2-5-5z" fill="#7a3326" ${st(1)}/><path d="M-2-2.5q2-1 4 0" stroke="#a4513f" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
export const groundMeat = (pts: Pt[]) =>
  pts.map(([x, y], i) => `<path d="M${x - 2} ${y}q1-2 3-1.4t1 2-3 1.2-1-1.8z" fill="${i % 3 ? '#8a4b32' : '#6b3522'}"/>`).join('');
export const whiteFish = (c = '#f4ece0', flake = '#ddcbb0') =>
  `<path d="M-15 2c2-6 10-9 18-8 7 1 12 4 12 7-1 5-9 7-17 6-7-1-14-2-13-5z" fill="${c}" ${st(1.3)}/><path d="M-6-3q2 4 0 8M1-4q2 4 0 9M8-3q2 4 0 7" stroke="${flake}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
export const salmon = (c = '#f29a76') =>
  `<path d="M-14-6h24q5 0 5 5v6q0 5-5 5h-24q-4 0-4-5v-6q0-5 4-5z" fill="${c}" ${st(1.3)}/><path d="M-8-5q-3 7.5 0 14M-1-5q-3 7.5 0 14M6-5q-3 7.5 0 14" stroke="#fbd3c0" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
/** Whole fish from the side, ~52 x 22. */
export const wholeFish = (grill = false, c = '#b9c3c9') =>
  `<path d="M-24 0c6-9 22-11 34-6l9-7v26l-9-7c-12 5-28 3-34-6z" fill="${c}" ${st(1.4)}/><path d="M-21 2c7 4 18 5 28 2" fill="none" stroke="#e6ecef" stroke-width="2" stroke-linecap="round"/><path d="M-4-8q4-4 10-3" fill="none" ${st(1)}/><circle cx="-16" cy="-2" r="1.7" fill="#3b3640"/><path d="M-11-6q2 5 0 11" fill="none" stroke="#7d8a91" stroke-width="1.2" stroke-linecap="round"/>${
    grill ? '<path d="M-5-7l-3 12M2-8l-3 13M9-7l-3 11" stroke="#6b5a4e" stroke-width="1.4" stroke-linecap="round"/>' : ''
  }`;
export const tunaChunk = `<path d="M-4.2-1.2l2.6-2.2 3.2.4 2.6 2-1.1 2.6-3.6.9-3.2-1z" fill="#d8b49a" ${st(0.6)}/><path d="M-2.6-.5l3.8.3M-1.8 1.3l3.1-.3" stroke="#b08a70" stroke-width=".6" stroke-linecap="round"/>`;
export const fishBall = `<circle r="4.6" fill="#efe3cf" ${st(1)}/><path d="M-2.4-2.2a3.4 3.4 0 0 1 3.6-.9" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>`;

// ------------------------------------------------------------------ grains, potatoes
/** Mound (rice, bulgur, couscous...) width 2w, height h, with grains. */
export const mound = (w: number, h: number, c: string, grain: string, n = 14) =>
  `<path d="M${-w} 2c${r1(w * 0.25)}-${h} ${r1(w * 1.75)}-${h} ${2 * w} 0q${-w} ${r1(h * 0.3)} ${-2 * w} 0z" fill="${c}" ${st(1.2)}/>${flecks(spread(n, 0, -h * 0.35, w * 0.72, h * 0.32, 1), grain, 1.4, 0.7)}`;
export const rice = (w = 16, h = 12, c = '#fbf8f1', g = '#e8e0cf') => mound(w, h, c, g, 16);
/** Spaghetti nest ~ 34 x 20 (colour of the sauce on top optional). */
export const spaghetti = (c = '#f3cf6a') => {
  const loops = [
    [0, 0, 13, 5, 0],
    [-4, -3, 11, 4.5, 25],
    [5, -2, 11, 5, -30],
    [-2, 2, 12, 4, 160],
    [3, 1, 9, 4, 60],
  ];
  return `<ellipse rx="15" ry="8" fill="${c}" ${st(1.2)}/>${loops.map(([x, y, rx, ry, a]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="none" stroke="#c9a14a" stroke-width="2.8"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="none" stroke="${c}" stroke-width="1.6"/>`).join('')}`;
};
export const penne = (c = '#f3cf6a') => `<path d="M-6 2l3-5h9l-3 5z" fill="${c}" ${st(0.8)}/><path d="M-2.5-2.6l-2.6 4.4M1-2.6l-2.6 4.4M4.5-2.6l-2.6 4.4" stroke="#d9ae4a" stroke-width=".6"/>`;
export const ptitim = (pts: Pt[], c = '#f3e3b8') => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${c}" stroke="#c9b48a" stroke-width=".5"/>`).join('');
export const wedge = (c = '#f2c66a') => `<path d="M-9 3c1-7 8-11 16-10 1 6-4 12-16 10z" fill="${c}" ${st(1.1)}/><path d="M7-7c1 6-4 12-16 10" fill="none" stroke="#b9772b" stroke-width="1.6" stroke-linecap="round"/>`;
export const cube = (c: string, hi: string, s = 3) =>
  `<rect x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" rx="${r1(s * 0.4)}" fill="${c}" ${st(0.8)}/><rect x="${r1(-s * 0.55)}" y="${r1(-s * 0.6)}" width="${r1(s * 0.8)}" height="${r1(s * 0.6)}" rx=".7" fill="${hi}"/>`;
export const potatoCube = cube('#f2d48a', '#fbe9b8', 3.2);
export const babyPotato = `<ellipse rx="5.5" ry="4.2" fill="#e0b56a" ${st(1)}/><ellipse cx="-1.5" cy="-1.2" rx="2.2" ry="1.2" fill="#f2d48a"/><circle cx="2.5" cy="1" r=".6" fill="#a8742a"/>`;
export const mash = (c = '#f6e7bf') => `<path d="M-14 3c0-7 6-11 14-11s14 4 14 11q-14 4-28 0z" fill="${c}" ${st(1.2)}/><path d="M-6-3q6-4 12 0M-9 0q4-2 7-1" fill="none" stroke="#e5cf98" stroke-width="1.4" stroke-linecap="round"/>`;
export const latke = (c = '#d99a44') =>
  `<ellipse rx="9" ry="5.4" fill="${c}" ${st(1.1)}/><path d="M-6-1l3 1M-2-3l4 1M2 1l4-1M-4 2l3 0M3-3l2 1" stroke="#a8692a" stroke-width="1" stroke-linecap="round"/><path d="M-6-3q4-2 8-2" stroke="#efc27a" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
export const fry = (c = '#f08a3c', tip = '#c0602a') => `<rect x="-1.8" y="-8" width="3.6" height="16" rx="1.6" fill="${c}" ${st(0.8)}/><path d="M-1.2-6.6h2.4" stroke="${tip}" stroke-width="1.2" stroke-linecap="round"/>`;

// ------------------------------------------------------------------ vegetables, fruit
export const tomatoSlice = `<circle r="6" fill="#e0442f" ${st(1)}/><circle r="4.4" fill="#ef6a52"/><path d="M0-3v6M-2.6-1.5l5.2 3M-2.6 1.5l5.2-3" stroke="#f7b0a0" stroke-width=".7"/>`;
export const tomatoCube = cube('#e0442f', '#f37a62', 2.9);
export const cherryTomato = `<circle r="4.4" fill="#e0442f" ${st(1)}/><path d="M-1.8-3.2l1.8 1 1.8-1" stroke="#4f9e3a" stroke-width="1.2" fill="none" stroke-linecap="round"/><ellipse cx="-1.6" cy="-.6" rx="1.1" ry=".7" fill="#f7a08d"/>`;
export const cucSlice = `<circle r="5" fill="#58a63c" ${st(1)}/><circle r="3.9" fill="#d9efb4"/><circle r="1.6" fill="#c3e39a"/>`;
export const cucCube = `<rect x="-2.8" y="-2.8" width="5.6" height="5.6" rx="1.2" fill="#d9efb4" ${st(0.7)}/><path d="M-2.4 2.1h4.8" stroke="#58a63c" stroke-width="1.6" stroke-linecap="round"/>`;
export const RED = '#e0442f';
export const YELLOW = '#f6c535';
export const GREEN = '#58a63c';
export const pepperStrip = (c = RED) => `<rect x="-7" y="-2" width="14" height="4" rx="2" fill="${c}" ${st(0.8)}/><path d="M-4-.8h6" stroke="#ffffff" stroke-width=".9" opacity=".5" stroke-linecap="round"/>`;
export const pepperCube = (c = RED) => cube(c, '#ffffff66', 2.7);
export const carrotCoin = `<circle r="3.8" fill="#f08a3c" ${st(0.8)}/><circle r="2" fill="#f6a865"/>`;
export const carrotStick = `<rect x="-1.8" y="-9" width="3.6" height="18" rx="1.6" fill="#f08a3c" ${st(0.8)}/><path d="M-.6-7v13" stroke="#f6a865" stroke-width=".9"/>`;
export const onionRing = `<ellipse rx="4.5" ry="3.2" fill="none" stroke="#b06aa0" stroke-width="1.3"/>`;
export const fried = (pts: Pt[], c = '#a86a3a') => pts.map(([x, y]) => `<path d="M${x - 5} ${y}q2.5-3 5 0t5 0" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/>`).join('');
export const olive = (c = '#3f3a36') => `<ellipse rx="3.2" ry="2.4" fill="${c}" ${st(0.7)}/><ellipse cx="-1" cy="-.8" rx=".9" ry=".5" fill="#ffffff" opacity=".45"/>`;
export const oliveGreen = olive('#9aa64a');
export const lettuce = (c = '#9ccc65') => `<path d="M-9 3c-2-5 2-9 6-8 1-3 6-3 7 0 4-1 7 3 5 7-3 3-14 4-18 1z" fill="${c}" ${st(1)}/><path d="M-6 2q6-3 12-1" stroke="#6fa443" stroke-width="1" fill="none" stroke-linecap="round"/>`;
export const shreds = (pts: Pt[], c: string) => pts.map(([x, y], i) => `<path d="M${x - 5} ${y}q5 ${i % 2 ? -3 : 3} 10 0" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`).join('');
export const beetCube = cube('#a3204a', '#c8406a', 3);
export const corn = (pts: Pt[]) => pts.map(([x, y]) => `<rect x="${x - 1.4}" y="${y - 1.4}" width="2.8" height="2.8" rx=".8" fill="#f6c535" stroke="#c9962a" stroke-width=".5"/>`).join('');
export const peas = (pts: Pt[]) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#7cbf5a" stroke="#4f7f37" stroke-width=".6"/>`).join('');
export const broccoli = `<path d="M-1.5 2l-1 5h5l-1-5z" fill="#9cc970" ${st(0.8)}/><circle cx="-3" cy="-1" r="3.2" fill="#4f8f3a" ${st(0.8)}/><circle cx="2.5" cy="-1.6" r="3.4" fill="#5a9a3e" ${st(0.8)}/><circle cy="-4" r="3" fill="#62a345" ${st(0.8)}/>`;
export const cauli = (roast = false) =>
  `<path d="M-1.5 2l-1 4.5h5l-1-4.5z" fill="#e6efc8" ${st(0.8)}/><circle cx="-3" cy="-1" r="3.2" fill="#f4ecd6" ${st(0.8)}/><circle cx="2.5" cy="-1.6" r="3.4" fill="#f7f0de" ${st(0.8)}/><circle cy="-4" r="3" fill="#f4ecd6" ${st(0.8)}/>${
    roast ? dots([[-3, -1], [2, -3], [0, -5], [3, 0]], '#c98a3a', 1.1) : ''
  }`;
export const mushroom = (c = '#b08a68') => `<path d="M-5 0a5 4.2 0 0 1 10 0z" fill="${c}" ${st(0.9)}/><rect x="-1.4" width="2.8" height="4" rx="1" fill="#efe2cc" ${st(0.9)}/>`;
export const eggplantHalf = `<path d="M-18 0c0-6 10-9 20-8 10 0 16 4 16 8s-6 8-16 8c-10 1-20-2-20-8z" fill="#5b3a6e" ${st(1.3)}/><path d="M-15 0c0-4 8-6 17-6 8 0 13 3 13 6s-5 6-13 6c-9 0-17-2-17-6z" fill="#e3c48a"/><path d="M-10-4l8 8M-4-5l9 9M3-5l7 7M-10 3l8-8M-3 4l9-9M4 3l7-7" stroke="#c9a46a" stroke-width=".9"/><path d="M17-1l5-2" stroke="#6b8f3a" stroke-width="2.4" stroke-linecap="round"/>`;
export const eggplantSlice = `<ellipse rx="6" ry="4.6" fill="#6b3f4a" ${st(0.9)}/><ellipse rx="4.6" ry="3.4" fill="#d9a05b"/><path d="M-2-1q2 1 4 0" stroke="#b9772b" stroke-width=".8" fill="none"/>`;
export const zucchiniRound = `<circle r="4" fill="#5f9440" ${st(0.8)}/><circle r="3" fill="#eef3c8"/>`;
export const pumpkinCube = cube('#f2a03d', '#f8c27a', 3);
export const lemonWedge = `<path d="M-6 4l11-8a7 7 0 0 1 1 9z" fill="#f7e36b" ${st(1)}/><path d="M-3 3l7-5" stroke="#fbf2b8" stroke-width="1.2" stroke-linecap="round"/>`;
export const lemonSlice = (c = '#f2cf3a', in_ = '#fbeb8e') =>
  `<circle r="5.5" fill="${c}" ${st(0.9)}/><circle r="4.3" fill="${in_}"/><path d="M0-4.3v8.6M-3.7-2.1l7.4 4.2M-3.7 2.1l7.4-4.2" stroke="${c}" stroke-width=".7"/>`;
export const orangeSlice = lemonSlice('#f08a2a', '#f8b96a');
export const pom = (pts: Pt[]) => pts.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="1" transform="rotate(${(i * 40) % 180} ${x} ${y})" fill="#d32f45"/>`).join('');
export const date = `<ellipse rx="5" ry="3" fill="#7a4a2a" ${st(0.9)}/><path d="M-3-1q3 1 6 0M-3 1q3-1 6 0" stroke="#5b3520" stroke-width=".7" fill="none"/>`;
export const almond = `<path d="M-3.4 1c0-3 2-5 3.4-5s3.4 2 3.4 5-1.6 4-3.4 4-3.4-1-3.4-4z" fill="#d4a373" ${st(0.7)}/>`;
export const walnut = `<path d="M-4 0c0-3 2-4 4-4s4 1 4 4-2 4-4 4-4-1-4-4z" fill="#a5714a" ${st(0.7)}/><path d="M0-4v8M-2.5-2q1 2 0 4M2.5-2q-1 2 0 4" stroke="#7a5236" stroke-width=".6" fill="none"/>`;
export const blueberry = `<circle r="2.4" fill="#4a5fa8" ${st(0.6)}/><circle cx="-.7" cy="-.8" r=".6" fill="#8fa0d8"/>`;
export const strawberry = `<path d="M0 6c-4-3-6-6-5-9 1-2 3-2 5-1 2-1 4-1 5 1 1 3-1 6-5 9z" fill="#e5484d" ${st(0.9)}/><path d="M-3-4l3 1.5 3-1.5" stroke="#4f9e3a" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="-2" cy="0" r=".5" fill="#fbd38a"/><circle cx="1.5" cy="1.5" r=".5" fill="#fbd38a"/><circle cx="0" cy="-1.5" r=".5" fill="#fbd38a"/>`;
export const bananaSlice = `<circle r="3.6" fill="#fbf0b8" ${st(0.7)}/><circle r="1.2" fill="#e3cf7a"/>`;
export const appleSlice = `<path d="M-7 2a7 6 0 0 1 14 0q-7 2.4-14 0z" fill="#fbf1cf" ${st(0.8)}/><path d="M-7 2a7 6 0 0 1 14 0" stroke="#d9443a" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="-1.5" cy=".6" r=".6" fill="#7a4a2a"/><circle cx="1.5" cy=".6" r=".6" fill="#7a4a2a"/>`;
export const mangoCube = cube('#f7b733', '#fbd77a', 3);

// ------------------------------------------------------------------ dairy, spreads, sauces
export const feta = `<rect x="-3" y="-3" width="6" height="6" rx="1" fill="#ffffff" ${st(0.7)}/>`;
export const cheeseSlice = `<path d="M-8-6h16v12h-16z" fill="#f6d36b" ${st(0.9)}/><ellipse cx="-3" cy="-1" rx="1.4" ry="1" fill="#e9bd4a"/><ellipse cx="3" cy="2.5" rx="1" ry=".8" fill="#e9bd4a"/>`;
export const melted = (pts: Pt[], c = '#fff6df') => pts.map(([x, y], i) => `<path d="M${x - 5} ${y}q1-4 5-3.4 4-.6 5 2.4-1 3.4-5 3-5-.6-5-2z" fill="${c}" stroke="#e0c98e" stroke-width=".8" transform="rotate(${(i * 50) % 180} ${x} ${y})"/>`).join('');
export const dollop = (c = '#fbf7ee') => `<path d="M-8 2c-1-5 3-8 8-8s9 3 8 8c-2 4-14 4-16 0z" fill="${c}" ${st(1)}/><path d="M-3-3q3-2 6 0" stroke="#ffffff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
export const oil = (cx: number, cy: number, rx: number, ry: number) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#d9b23a" opacity=".75"/>`;
/** Hummus / tahini spread on a platter with the classic groove. */
export const spread_ = (f: [string, string], groove = '#d6b276') =>
  `<ellipse cx="60" cy="47" rx="41" ry="25" fill="${f[0]}"/><ellipse cx="57" cy="44" rx="28" ry="15" fill="${f[1]}" opacity=".7"/><path d="M28 47q32-24 64 0q-32 20-64 0z" fill="none" stroke="${groove}" stroke-width="2.4"/>`;

// ------------------------------------------------------------------ bread, pastry, sweets
export const breadSlice = (c = '#e9c995', crust = '#b98447') =>
  `<path d="M-8 7v-9c0-5 3-7 8-7s8 2 8 7v9z" fill="${crust}" ${st(1)}/><path d="M-6.3 5.6v-7.6c0-4 2.6-5.6 6.3-5.6s6.3 1.6 6.3 5.6v7.6z" fill="${c}"/>${dots(
    [
      [-3, 0],
      [2, -3],
      [3, 3],
      [-2, 4],
    ],
    crust,
    0.6,
  )}`;
export const pitaRound = (c = '#f2dcae') => `<ellipse rx="16" ry="10" fill="${c}" ${st(1.2)}/>${dots([[-7, -2], [5, 3], [8, -3], [-2, 4], [0, -5]], '#d9b47a', 1.3)}`;
export const pitaTri = (c = '#e8c48a') => `<path d="M-7 5l7-12 7 12z" fill="${c}" ${st(1)}/><path d="M-4 3l4-7" stroke="#f6dfb0" stroke-width="1.2" stroke-linecap="round"/>`;
export const challah = `<path d="M-22 4c-2-8 4-12 10-10 3-5 10-5 12 0 3-5 10-5 12 0 6-2 12 2 10 10-1 5-43 5-44 0z" fill="#d48a3a" ${st(1.3)}/><path d="M-12-6q2 6 0 10M0-6q2 6 0 10M12-6q2 6 0 10" stroke="#a8622a" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M-18-1q3-3 7-3M-4-3q3-2 6-2" stroke="#f0b264" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
export const cookie = (c = '#e3ae68', chips = '#a8742a') =>
  `<ellipse rx="9" ry="6" fill="${c}" ${st(1.1)}/>${dots(
    [
      [-4, -1],
      [2, -3],
      [4, 1.5],
      [-1, 2.5],
    ],
    chips,
    1.1,
  )}<path d="M-5-3q3-1.6 6-1.4" stroke="#ffffff" stroke-width="1" opacity=".5" fill="none" stroke-linecap="round"/>`;
export const ball = (c: string, coat: string) =>
  `<circle r="6" fill="${c}" ${st(1)}/>${dots(
    [
      [-3, -2],
      [2, -3],
      [3, 1.5],
      [-1, 2.5],
      [-3.5, 1],
      [1, -0.5],
    ],
    coat,
    0.8,
  )}<path d="M-3.4-2.6a4.6 4.6 0 0 1 3.6-1.6" stroke="#ffffff" stroke-width="1.1" opacity=".45" fill="none" stroke-linecap="round"/>`;
/** Square / slice of a bake (kugel, pashtida, cake), 3/4 view: top, front. */
export const block = (top: string, front: string, w = 14, h = 7, d = 6) =>
  `<path d="M${-w} ${-h / 2}l${d} ${-d}h${2 * w}l${-d} ${d}z" fill="${top}" ${st(1)}/><path d="M${-w} ${-h / 2}h${2 * w}v${h}h${-2 * w}z" fill="${front}" ${st(1)}/><path d="M${w} ${-h / 2}l${d} ${-d}v${h}l${-d} ${d}z" fill="${front}" ${st(1)}/>`;
export const greenBean = `<rect x="-8" y="-1.4" width="16" height="2.8" rx="1.4" fill="#6fae4a" ${st(0.7)}/><path d="M-5-.4h9" stroke="#9cd06e" stroke-width=".8" stroke-linecap="round"/>`;
export const avocadoSlice = `<path d="M-8 2q8-9 16 0q-8 3.4-16 0z" fill="#c4d982" ${st(0.8)}/><path d="M-8 2q8 3.4 16 0" stroke="#3f6b2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
export const falafel = (c = '#9a6f32') => `<circle r="5.2" fill="${c}" ${st(1)}/>${dots([[-2, -1.5], [1.5, -2.5], [2.2, 1.2], [-1, 2]], '#5d8a32', 0.9)}<path d="M-3-2.6a4 4 0 0 1 3-1.6" stroke="#c99a5a" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
export const stick = (c: string, hi: string) => `<rect x="-1.9" y="-10" width="3.8" height="20" rx="1.7" fill="${c}" ${st(0.8)}/><path d="M-.6-8v15" stroke="${hi}" stroke-width=".9" stroke-linecap="round"/>`;
/** Sliced steak: seared crust with pink cuts, ~38 x 16. */
export const slicedSteak = `<path d="M-19 2c0-6 8-9 19-9s19 3 19 9-8 8-19 8-19-2-19-8z" fill="#7a3f2a" ${st(1.3)}/><path d="M-11-5q-2 7 0 13M-3-6q-2 8 0 15M5-6q-2 8 0 15M13-4q-2 6 0 11" stroke="#e58f86" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-15-1q3-3 7-3" stroke="#a8644a" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
/** Whole roasted cauliflower, ~44 x 26. */
export const wholeCauli = `<path d="M-22 7c-3-15 9-24 22-24s25 9 22 24z" fill="#f0dcae" ${st(1.4)}/><path d="M-14-3a6 6 0 0 1 10-4M-4-9a6 6 0 0 1 10 0M6-6a6 6 0 0 1 9 5M-18 4a6 6 0 0 1 7-6M-6 0a6 6 0 0 1 10-1M8 4a6 6 0 0 1 9-4" stroke="#c9a46a" stroke-width="1.2" fill="none" stroke-linecap="round"/>${dots([[-10, -8], [4, -12], [12, -2], [-14, 2], [0, -2], [8, 5], [-4, 5]], '#c07a2a', 1.6)}`;
export const matzoBall = `<circle r="6" fill="#efe0bf" ${st(1)}/>${dots([[-2, -2], [2, -1], [0, 2], [-3, 1.5], [3, 2.4]], '#d9c49a', 0.7)}<path d="M-3.4-3a4.6 4.6 0 0 1 4-1.4" stroke="#ffffff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".7"/>`;
export const kubbeh = `<path d="M-8 0c0-4 4-6 8-6s8 2 8 6-4 5-8 5-8-1-8-5z" fill="#efe3c0" ${st(1)}/><path d="M-4-3q4-2 8 0" stroke="#ffffff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".7"/>`;
export const cabbageRoll = `<rect x="-9" y="-4.2" width="18" height="8.4" rx="4.2" fill="#d4e2a4" ${st(1)}/><path d="M-4-4q2 4 0 8.4M2-4q2 4 0 8.4" stroke="#a9c06a" stroke-width="1" fill="none"/><path d="M-6-2h10" stroke="#ffffff" stroke-width="1" opacity=".5" stroke-linecap="round"/>`;
/** Baking paper packet opened (fish in parchment); food around (60, 50). */
export const parchment = (body: string) =>
  `<path d="M10 52l6-14 8 6 6-12 8 7 8-10 8 8 8-9 8 9 8-8 8 10 8-6 6 12 8-4-4 16 6 10-12 8-10-2-10 6-10-3-12 5-10-4-12 4-8-6-10 2-6-10z" fill="#efe2c8" ${st(1.5)}/><path d="M22 50q38-14 76 0q-4 18-38 20q-34-2-38-20z" fill="#e8d6b4"/>${body}`;
export const pancakes = (n = 3, c = ['#d9a05b', '#e3ae68', '#eabd7b']) =>
  Array.from({ length: n }, (_, i) => `<rect x="${-30 + i}" y="${-11 * i}" width="${60 - 2 * i}" height="11" rx="5.5" fill="${c[i % c.length]}" ${st(1.4)}/>`).join('');

// Detailed drawings of the brand products (owner chose demo C column 2, Dec
// 2026): each one redrawn from the real pack photos (Open Food Facts) in a
// 3/4 view: the lid top shows, real colours, logos, texts and their places on
// the pack (measured on the photo, then scaled). Texts get a fixed width
// (`textLength`), so they never spill out of their shape on any font
// (Windows Arial, Android Noto, Linux Liberation). Prints are clipped to the
// pack, the outline is drawn again on top: nothing pokes out.
// Each drawing is its own image (a data URL made by ProductArt), so ids /
// gradients are fine here. viewBox VIEW; outline INK like the dish pictures.
// Check them against the photos: `node qa/product-sheet.cjs` (qa/shots).

export const INK = '#4a3b32';
export const VIEW = '0 0 128 128';

interface TOpt {
  weight?: number;
  font?: string;
  anchor?: 'start' | 'middle' | 'end';
}
const SANS = "Arial, 'Noto Sans Hebrew', 'Noto Sans', 'Liberation Sans', sans-serif";

/** Text that always fits `w` (stretched or squeezed to it). Hebrew is laid out right to left. */
export function T(x: number, y: number, size: number, fill: string, txt: string, w: number, o: TOpt = {}) {
  const rtl = /[֐-׿؀-ۿ]/.test(txt);
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${o.weight ?? 800}" font-family="${o.font ?? SANS}" text-anchor="${o.anchor ?? 'middle'}"${rtl ? ' direction="rtl"' : ''} textLength="${w}" lengthAdjust="spacingAndGlyphs">${txt}</text>`;
}

/** Linear gradient (left -> right, or top -> bottom with `v`). */
const grad = (id: string, stops: [number, string][], v = false) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;

/** Soft shading over a round or curved pack (darker at both sides), drawn on top of its print. */
const shade = (id: string, a = 0.14, b = 0.2) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="${a}"/><stop offset=".26" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${b}"/></linearGradient>`;

/** Gingham (two crossing stripe sets) over the box x/y/w/h, squares of `sq`. */
function gingham(x: number, y: number, w: number, h: number, sq: number, base: string, stripe: string) {
  const v: string[] = [];
  for (let i = 0; i * sq < w; i += 2) v.push(`<rect x="${x + i * sq}" y="${y}" width="${sq}" height="${h}" fill="${stripe}" opacity=".55"/>`);
  for (let j = 0; j * sq < h; j += 2) v.push(`<rect x="${x}" y="${y + j * sq}" width="${w}" height="${sq}" fill="${stripe}" opacity=".55"/>`);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${base}"/>${v.join('')}`;
}

/** Vertical rows of tiny print (nutrition table / ingredients on a pack's side). */
const sidePrint = (xs: number[], y0: number, y1: number, c: string) =>
  xs.map((x) => `<path d="M${x} ${y0}V${y1}" stroke="${c}" stroke-width=".9" stroke-dasharray="2.4 .9 1.2 .9 3 .9" opacity=".55"/>`).join('');

// ---------------------------------------------------------------- round tub (cottage 250 g, white cheese 500 g)

interface Round {
  cx: number;
  /** lid top ellipse */
  lidY: number;
  rx: number;
  ry: number;
  /** lid rim height */
  band: number;
  /** bottom ellipse */
  botY: number;
  brx: number;
  bry: number;
}
const ROUND: Round = { cx: 64, lidY: 27, rx: 58, ry: 17, band: 6, botY: 108, brx: 43, bry: 11 };

/**
 * A round tub with a clear rim lid. `body` is printed on the front (clipped
 * to the tub), `lid` is drawn in TOP-DOWN coordinates around the lid centre
 * (radius rx) and squashed into the 3/4 view.
 */
function roundTub(o: { body: string; lid?: string; lidFill?: string; tabs?: boolean; geo?: Partial<Round> }) {
  const { cx, lidY, rx, ry, band, botY, brx, bry } = { ...ROUND, ...o.geo };
  const bodyD = `M${cx - rx + 3} ${lidY + band} L${cx - brx} ${botY} A${brx} ${bry} 0 0 0 ${cx + brx} ${botY} L${cx + rx - 3} ${lidY + band} Z`;
  const tabs = o.tabs
    ? `<rect x="${cx - rx - 3.2}" y="${lidY + 1.2}" width="5" height="${band - 1}" rx="1.2" fill="#e9eef2" stroke="${INK}" stroke-width="1.4"/><rect x="${cx + rx - 1.8}" y="${lidY + 1.2}" width="5" height="${band - 1}" rx="1.2" fill="#e9eef2" stroke="${INK}" stroke-width="1.4"/>`
    : '';
  return `<defs>${grad('tb', [[0, '#d6dee6'], [0.22, '#ffffff'], [0.7, '#f7f9fb'], [1, '#c9d3dc']])}${grad('lb', [[0, '#c8d3dd'], [0.3, '#eef3f7'], [1, '#c1cdd8']])}
  <clipPath id="bc"><path d="${bodyD}"/></clipPath><clipPath id="lc"><ellipse cx="${cx}" cy="${lidY}" rx="${rx - 5}" ry="${ry - 2.2}"/></clipPath></defs>
  <path d="${bodyD}" fill="url(#tb)"/>
  <g clip-path="url(#bc)">${o.body}</g>
  <path d="${bodyD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  ${tabs}
  <path d="M${cx - rx} ${lidY} A${rx} ${ry} 0 0 0 ${cx + rx} ${lidY} L${cx + rx} ${lidY + band} A${rx} ${ry} 0 0 1 ${cx - rx} ${lidY + band} Z" fill="url(#lb)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="${cx}" cy="${lidY}" rx="${rx}" ry="${ry}" fill="${o.lidFill ?? '#eef3f7'}" stroke="${INK}" stroke-width="2.2"/>
  <ellipse cx="${cx}" cy="${lidY}" rx="${rx - 5}" ry="${ry - 2.2}" fill="#f9fbfc" stroke="#c4d0da" stroke-width="1"/>
  ${o.lid ? `<g clip-path="url(#lc)"><g transform="translate(${cx} ${lidY}) scale(1 ${(ry / rx).toFixed(3)})">${o.lid}</g></g>` : ''}
  <path d="M${cx - rx + 9} ${lidY - 6} Q${cx - 22} ${lidY - ry + 1.6} ${cx + 2} ${lidY - ry + 1.2}" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>`;
}

// ---------------------------------------------------------------- Tnuva

/** Tnuva's ball logo: red stroke left, green top right, blue bowl at the bottom. */
function tnuvaBall(x: number, y: number, r: number, bg = '#ffffff') {
  return `<g transform="translate(${x} ${y}) scale(${(r / 5).toFixed(3)})"><circle r="5" fill="${bg}"/>
    <path d="M-.6 -4.7Q-4.9 -2.6 -4 2.1L-2.4 1.6Q-2.9 -1.8 -.2 -3.4Z" fill="#e2231a"/>
    <path d="M.8 -4.9Q4.2 -4.4 4.95 -.6L3.3 -.4Q2.7 -2.9 .5 -3.3Z" fill="#33a646"/>
    <path d="M-2.7 2.9Q.6 1.1 4.9 .6Q4.5 4.6 .1 4.95Q-2.2 4.8 -2.7 2.9Z" fill="#1f4fb4"/></g>`;
}

interface Farm {
  sky: [string, string];
  /** back hill (lighter), front hill (darker) */
  hill: [string, string];
  /** tree canopy light, dark */
  tree: [string, string];
}

/** The white house with the red roof: local frame 62 x 40 (gable left, long side right). */
const HOUSE = `<path d="M5 21L17 6.5L27 19V38H5Z" fill="#fff"/><path d="M27 19L62 24.5V38H27Z" fill="#eef1f4"/>
  <path d="M17 4L52 10L62 24.5L27 19Z" fill="#e8402c"/><path d="M17 4L52 10L54.5 13.6L19.4 7.6Z" fill="#f36d3c"/>
  <path d="M17 4L2 22.5L5.4 23.2L17 9.2L27.4 21.4L27 19Z" fill="#c42d1e"/>
  <circle cx="32" cy="27.4" r="1.5" fill="#2849a8"/><circle cx="32" cy="32" r="1.5" fill="#2849a8"/>
  <path d="M36 26.4L58 29.2M36 30L58 32.8M36 33.6L58 36.4" stroke="#2849a8" stroke-width="1.9" stroke-linecap="round"/>`;
/** A round tree: local frame, canopy around 0,0, trunk down to y 21. */
const TREE = (c: [string, string]) =>
  `<rect x="-1.4" y="4" width="2.8" height="17" fill="#6b4a2b"/><circle cy="-2" r="8.5" fill="${c[1]}"/><circle cx="-3.4" cy="-4.4" r="5.8" fill="${c[0]}"/><circle cx="3.8" cy="2" r="5.2" fill="${c[1]}"/><circle cx="-4" cy="3" r="4.6" fill="${c[0]}"/>`;

/** Tnuva's farm scene (house, tree, two hills, sky) inside the shape `clip`, filling the box x/y/w/h. */
function farm(id: string, clip: string, x: number, y: number, w: number, h: number, c: Farm) {
  const hs = (0.47 * w) / 62;
  const ts = (0.6 * h) / 31;
  return `<defs>${grad(id + 's', [[0, c.sky[0]], [1, c.sky[1]]], true)}<clipPath id="${id}"><path d="${clip}"/></clipPath></defs>
  <g clip-path="url(#${id})"><rect x="${x - 1}" y="${y - 1}" width="${w + 2}" height="${h + 2}" fill="url(#${id}s)"/>
  <path d="M${x - 1} ${y + 0.74 * h}Q${x + 0.5 * w} ${y + 0.6 * h} ${x + w + 1} ${y + 0.64 * h}V${y + h + 1}H${x - 1}Z" fill="${c.hill[0]}"/>
  <g transform="translate(${x + 0.12 * w} ${y + 0.31 * h}) scale(${hs.toFixed(3)})">${HOUSE}</g>
  <g transform="translate(${x + 0.76 * w} ${y + 0.36 * h}) scale(${ts.toFixed(3)})">${TREE(c.tree)}</g>
  <path d="M${x - 1} ${y + 0.85 * h}Q${x + 0.42 * w} ${y + 0.78 * h} ${x + 0.86 * w} ${y + h + 1}H${x - 1}Z" fill="${c.hill[1]}"/></g>`;
}

/** Rounded box path. */
const rbox = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;

/** Fat % badge: big number + small "%" at its top right, white ring. */
function pctBadge(x: number, y: number, r: number, fill: string, n: string, ring = '#fff', text = '#fff') {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ring}" stroke-width="${(r * 0.24).toFixed(2)}"/>
  ${T(x - r * 0.12, y + r * 0.42, r * 1.25, text, n, r * 0.7, { weight: 700 })}${T(x + r * 0.5, y - r * 0.08, r * 0.56, text, '%', r * 0.42, { weight: 700 })}`;
}

/** Tnuva cottage 250 g: white tub; "קוטג'" navy with red geresh + dot, red "תנובה" + ball; farm panel + fat badge; same on the lid. */
function tnuvaCottage(n: string, c: Farm, badge: string) {
  const panel = rbox(32.5, 79.5, 54.5, 33, 9);
  const body = `${sidePrint([12.5, 15, 17.5], 52, 104, '#2a55a8')}${sidePrint([110.5, 113, 115.5], 52, 104, '#2a55a8')}
    ${T(63.4, 67.6, 15, '#1d3a8f', 'קוטג', 25.5, { weight: 900 })}
    <path d="M47.6 56.4L50.6 56.9L48.8 61.2L47 60.8Z" fill="#e2231a"/><circle cx="67.6" cy="55.2" r="1.7" fill="#e2231a"/>
    ${T(64, 76.6, 9.4, '#e2231a', 'תנובה', 31, { weight: 900 })}${tnuvaBall(84.6, 73.2, 3.2)}
    ${farm('fb', panel, 32.5, 79.5, 54.5, 33, c)}
    ${pctBadge(93.4, 97, 8, badge, n)}`;
  const lid = `<circle cx="-31" cy="-18" r="6" fill="none" stroke="#2a55a8" stroke-width="1.2"/><path d="M-34 -18h6M-33 -15h4" stroke="#2a55a8" stroke-width="1"/>
    ${T(-1, -24, 16, '#1d3a8f', 'קוטג', 25, { weight: 900 })}<path d="M-16.4 -36.4L-13.2 -35.8L-15.2 -29.4L-17.4 -29.9Z" fill="#e2231a"/>
    ${T(1, -12.5, 11, '#e2231a', 'תנובה', 31, { weight: 900 })}${tnuvaBall(21.6, -16.2, 4.2)}
    ${farm('fl', rbox(-33, -7, 70, 40, 11), -33, -7, 70, 40, c)}
    ${pctBadge(31, 23, 8, badge, n)}`;
  return roundTub({ body, lid });
}

/** Tnuva white cheese 5% (500 g): navy label; red "תנובה" + ball, white "גבינה לבנה", yellow "500 גרם", farm in a white arch, green seal. */
function tnuvaWhite() {
  const arch = 'M48.5 112.5V106A22 22 0 0 1 92.5 106V112.5Z';
  const c: Farm = { sky: ['#3a64c4', '#4f86da'], hill: ['#8cc63f', '#2f8a3c'], tree: ['#6cb33f', '#3f8f34'] };
  const body = `<defs>${grad('wl', [[0, '#1d2c78'], [0.45, '#2c43a3'], [1, '#1d2c78']])}</defs>
    <rect x="0" y="60" width="128" height="52.5" fill="url(#wl)"/>
    ${T(67.4, 71.2, 8.6, '#ec3b2f', 'תנובה', 26.4, { weight: 900 })}${tnuvaBall(85.4, 68.3, 3.8)}
    ${T(70.9, 80.4, 9, '#fff', 'גבינה לבנה', 33.2, { weight: 600 })}
    <ellipse cx="25.6" cy="74.2" rx="5.6" ry="9.6" fill="#58ad44" stroke="#fff" stroke-width=".8"/><ellipse cx="25.6" cy="74.2" rx="3.2" ry="5.6" fill="#8fd06b"/>
    <ellipse cx="27.4" cy="97.5" rx="3.6" ry="6" fill="none" stroke="#dfe4f4" stroke-width=".7"/><ellipse cx="27.4" cy="97.5" rx="2.2" ry="3.8" fill="none" stroke="#dfe4f4" stroke-width=".5"/>
    <path d="${rbox(39, 83.3, 14.6, 9.6, 2.6)}" fill="#ffe100" stroke="#f0bf00" stroke-width=".5"/>
    ${T(46.3, 88.8, 5.6, '#e3262b', '500', 10, { weight: 900 })}${T(46.3, 91.8, 2.6, '#e3262b', 'גרם غرام', 10, { weight: 800 })}
    ${farm('fw', arch, 48.5, 84, 44, 28.5, c)}
    <path d="M48.5 112.5V106A22 22 0 0 1 92.5 106V112.5" fill="none" stroke="#fff" stroke-width="1.5"/>
    ${pctBadge(95.2, 99.4, 5.6, '#233a8b', '5')}`;
  const lid = `<circle r="44" fill="#f6f6f2"/><ellipse cx="-12" cy="-10" rx="22" ry="12" fill="#fff" opacity=".8"/>`;
  return roundTub({ body, lid, geo: { brx: 46 } });
}

// ---------------------------------------------------------------- Tara

/** Tara cottage 5%: white tub, clear lid with side tabs; taupe flag, blue "טרה" circle + green "no preservatives" ribbon, blue blob "קוטג' 5%", three dark cow spots. */
function taraCottage() {
  const spot = '#1b3a4e';
  const blue = '#1f56b8';
  const bars = [0, 0.8, 1.3, 2.2, 2.7, 3.4, 4.2, 4.7, 5.4]
    .map((d, i) => `<rect x="${18.2 + d}" y="68" width="${i % 3 ? 0.3 : 0.55}" height="32" fill="#333"/>`)
    .join('');
  const body = `${bars}${sidePrint([106, 108.4, 110.8], 58, 98, '#444')}
    <path d="M26 64L55.4 66.6Q50 72 44 75.6Q36 80.6 27 81Q25.4 72 26 64Z" fill="#8a8070"/>
    <path d="M30 68.4H50M31 71.6H46M32.6 74.8H41" stroke="#fff" stroke-width=".9" stroke-dasharray="1.6 .7" opacity=".9"/>
    <circle cx="64.9" cy="72.4" r="7.8" fill="${blue}"/>${T(64.9, 72.6, 6.4, '#fff', 'טרה', 10.4, { weight: 900 })}
    <path d="M58.4 75.4Q61 73.4 63 75Q65 76.6 67 74.6Q69.6 73 71.5 75.6Q69 80.1 64.9 80.2Q60.6 80 58.4 75.4Z" fill="#fff"/>
    <path d="M44.6 80.4Q56 75.2 70.4 77.2Q69.6 82.6 64 84.8Q54 86.4 44.6 80.4Z" fill="#3fa046"/>
    ${T(58.2, 80.6, 3.3, '#fff', 'ללא חומרים', 15.4, { weight: 700 })}${T(58.6, 83.8, 3.3, '#fff', 'משמרים', 9.4, { weight: 700 })}
    <path d="M48 89Q47 83.5 53 84Q58 82.5 62 85Q67 82 73 83.5Q81 84.5 81.5 92Q83 98 80 103Q79 110 71 110.5Q63 112 57 109.5Q49 110.5 47 104Q45.5 97 48 89Z" fill="${blue}"/>
    ${T(64, 97, 11.4, '#fff', "קוטג'", 27, { weight: 800 })}${T(64.6, 107.6, 10.4, '#fff', '5%', 14, { weight: 800 })}
    <path d="M31 86Q36 82.5 41 85.5Q45 89 43.5 94Q44.5 100 39 101.5Q33 102.5 31 97.5Q28.5 91 31 86Z" fill="${spot}"/>
    <path d="M84 66Q92 61 99 63.5Q104 66.5 103 73Q104.5 80 99.5 85Q94 89.5 88.5 86Q84.5 83 86 78Q80.5 74 84 66Z" fill="${spot}"/>
    <path d="M85 96Q90 92.5 95.5 94.5Q98.5 97.5 96.5 101.5Q95 107 90 106.5Q85.5 106 85 101.5Q83 99 85 96Z" fill="${spot}"/>
    ${T(39, 109.8, 3.8, '#2a2a2a', '250 גרם', 13.6, { weight: 700 })}`;
  const lid = `<circle r="50" fill="#f3f5f3"/>${[[-20, -12, 7], [6, -18, 6], [22, 6, 8], [-8, 14, 9], [-30, 10, 5], [12, 24, 6]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e6e9e6"/>`)
    .join('')}`;
  return roundTub({ body, lid, tabs: true });
}

// ---------------------------------------------------------------- square tub (Strauss cottage, Piraeus feta)

/**
 * A square tub with rounded corners in 3/4 view: the lid top (a rounded
 * trapezoid), the lid's rim, the front face. `body` is printed on the front
 * (clipped), `lidPrint` on the lid top (clipped).
 */
const TUB_SHAPE = {
  body: 'M12 44.5H116L109.5 112.5Q109 119 102.5 119H25.5Q19 119 18.5 112.5Z',
  top: 'M26 13H102Q108 13 110 17.5L119.5 32Q122 37 116 37H12Q6 37 8.5 32L18 17.5Q20 13 26 13Z',
  rim: 'M7 36.5H121L120 42Q119.5 45 116 45H12Q8.5 45 8 42Z',
  shine: 'M24 17.5H74',
};
/** Tnuva's 200 g yogurt cup: the same build, taller and narrower. */
const CUP_SHAPE = {
  body: 'M27 29.5H101L96 113Q95.6 119 89.6 119H38.4Q32.4 119 32 113Z',
  top: 'M38 8H90Q94 8 96 11L102 21.5Q104 25 99.4 25H28.6Q24 25 26 21.5L32 11Q34 8 38 8Z',
  rim: 'M24.6 24.5H103.4L102.8 28Q102.4 30 99.6 30H28.4Q25.6 30 25.2 28Z',
  shine: 'M37 11.6H70',
};

function squareTub(o: { body: string; lidPrint?: string; lidFill: string; rimFill: string; bodyFill: string; shape?: typeof TUB_SHAPE }) {
  const { body: bodyD, top: topD, rim, shine } = o.shape ?? TUB_SHAPE;
  return `<defs><clipPath id="sb"><path d="${bodyD}"/></clipPath><clipPath id="st"><path d="${topD}"/></clipPath></defs>
  <path d="${bodyD}" fill="${o.bodyFill}"/>
  <g clip-path="url(#sb)">${o.body}</g>
  <path d="${bodyD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${rim}" fill="${o.rimFill}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${topD}" fill="${o.lidFill}"/>
  ${o.lidPrint ? `<g clip-path="url(#st)">${o.lidPrint}</g>` : ''}
  <path d="${topD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${shine}" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`;
}

/** Cottage curds (white lumps with a soft edge). */
const curds = (pts: [number, number, number][]) =>
  pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fdfdfb" stroke="#c9d6df" stroke-width=".5"/>`).join('');

/** Strauss cottage 5%: square white tub, translucent blue lid; light-blue label, red Strauss word + colour burst, thin white "קוטג'" | "5% שומן". */
function straussCottage() {
  const petals = ['#f6c600', '#f39200', '#e30613', '#7ab929', '#2490d0']
    .map((c, i) => `<path d="M0 0L${(-3.4 + i * 1.9).toFixed(1)} -8.6L${(-1.6 + i * 1.9).toFixed(1)} -8.9Z" fill="${c}"/>`)
    .join('');
  const body = `<defs>${grad('sl', [[0, '#1286c8'], [0.55, '#2ea3e0'], [1, '#56bff0']])}</defs>
    <rect x="0" y="50" width="128" height="58" fill="url(#sl)"/>
    <path d="M0 66Q40 56 128 64" stroke="#8fd6f6" stroke-width="2.4" fill="none" opacity=".5"/><path d="M0 74Q50 66 128 76" stroke="#8fd6f6" stroke-width="1.4" fill="none" opacity=".4"/>
    <g transform="translate(101.4 57.2)">${petals}</g>
    ${T(95.8, 62.6, 6.6, '#e30613', 'שטראוס', 19, { weight: 900 })}
    ${curds([[110, 62, 4.2], [113, 69, 4], [108.6, 74.4, 3.6], [113.4, 77, 3]])}
    ${T(78.6, 81.4, 18, '#fff', "קוטג'", 41, { weight: 500 })}
    <path d="M56 74V96" stroke="#fff" stroke-width=".9"/>
    ${T(45.4, 87, 14, '#fff', '5', 8.6, { weight: 500 })}${T(51.6, 80.4, 6.4, '#fff', '%', 4.2, { weight: 600 })}
    ${T(45.6, 95.4, 7.2, '#fff', 'שומן', 16, { weight: 700 })}
    ${T(80.4, 93.2, 8, '#fff', "גבינת קוטג'", 40, { weight: 500 })}
    ${T(66.6, 102.6, 4.8, '#fff', 'תכולה: 250 גרם', 30, { weight: 700 })}`;
  const lidPrint = `<defs>${grad('sp', [[0, '#3aa9e4'], [1, '#86cff3']], true)}</defs><rect x="0" y="10" width="128" height="30" fill="url(#sp)"/>
    <path d="M14 33Q64 27 114 33L118 37H10Z" fill="#cfeaf9" opacity=".8"/>
    ${curds([[52, 29, 4], [58.6, 27.4, 4.4], [65.4, 29, 4.4], [72, 27.6, 4], [78, 29.6, 3.6], [61.6, 32, 3.4], [69.6, 32.2, 3.2]])}
    ${T(40, 23, 6, '#fff', '5%', 8, { weight: 600 })}<path d="M46 19V27" stroke="#fff" stroke-width=".6"/>`;
  return squareTub({ body, lidPrint, lidFill: '#6bbfec', rimFill: '#9ad3f2', bodyFill: '#f6f9fb' });
}

/** Piraeus sheep feta 5%: square solid-blue tub; tile pattern, white "פיראוס" + swoosh, light-blue 5% circle, feta salad in a patterned bowl, wood band with the Tnuva logo. */
function piraeusFeta() {
  const tiles: string[] = [];
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 7; j++) {
      const x = 30 + i * 9 + (j % 2) * 4.5;
      const y = 51 + j * 9;
      tiles.push(
        (i + j) % 2
          ? `<path d="M${x} ${y - 2.6}L${x + 0.9} ${y - 0.9}L${x + 2.6} ${y}L${x + 0.9} ${y + 0.9}L${x} ${y + 2.6}L${x - 0.9} ${y + 0.9}L${x - 2.6} ${y}L${x - 0.9} ${y - 0.9}Z" fill="#5a86cc" opacity=".7"/>`
          : `<circle cx="${x}" cy="${y}" r="2.2" fill="none" stroke="#5a86cc" stroke-width=".6" opacity=".7"/>`,
      );
    }
  const bowlDots = [44, 50, 56, 62, 68, 74, 80, 86]
    .map((x, i) => `<path d="M${x} ${98 + (i % 2) * 3.4}l1.4 1.4l-1.4 1.4l-1.4 -1.4z" fill="#2c5aa6"/>`)
    .join('');
  const salad = `${[[44, 89, 3.4], [55, 86, 3.8], [66, 85.4, 3.6], [77, 87.4, 3.4], [86, 90, 3]]
    .map(([x, y, s]) => `<rect x="${x - s}" y="${y - s}" width="${s * 2}" height="${s * 1.8}" rx=".9" fill="#fbfaf2" stroke="#d6d0bc" stroke-width=".4"/>`)
    .join('')}
    <path d="M47.4 92.2a3.6 3.6 0 0 1 7.2 0z" fill="#f06a28"/><path d="M60.6 90.6a3.8 3.8 0 0 1 7.6 0z" fill="#e8552a"/><path d="M72 93a3.4 3.4 0 0 1 6.8 0z" fill="#f06a28"/>
    <ellipse cx="59.6" cy="88.6" rx="2" ry="1.6" fill="#2a2422"/><ellipse cx="80.6" cy="86.4" rx="1.8" ry="1.5" fill="#2a2422"/>
    <circle cx="51" cy="86.6" r="1" fill="#9a4d9a"/><circle cx="71.6" cy="88.2" r="1" fill="#9a4d9a"/><circle cx="84" cy="93" r=".9" fill="#5a9a3a"/><circle cx="41.4" cy="92.4" r=".9" fill="#5a9a3a"/>`;
  const body = `<rect x="28" y="48" width="72" height="72" fill="#2b5aa7"/>${tiles.join('')}
    <path d="M28 48H100V120H28Z" fill="none" stroke="#1d4791" stroke-width="1"/>
    ${T(65.8, 65.2, 13.6, '#fff', 'פיראוס', 43.5, { weight: 900 })}
    <path d="M41.6 67.8Q68 70.8 96 65.4" stroke="#fff" stroke-width=".9" fill="none"/>
    <circle cx="38.3" cy="72.8" r="6.2" fill="#4aa3e6" stroke="#fff" stroke-width=".7"/>${T(38.3, 74, 5.4, '#fff', '5%', 7.4, { weight: 800 })}${T(38.3, 76.8, 2, '#fff', 'שומן', 4, { weight: 700 })}
    ${T(66, 76, 7.6, '#fff', 'פטה כבשים', 36.6, { weight: 700 })}
    <rect x="28" y="105.6" width="72" height="15" fill="#cd7a37"/><path d="M28 109.4H100M28 114.6H100" stroke="#b5662b" stroke-width=".6" opacity=".7"/>
    ${salad}
    <path d="M35 93Q65 90 95.6 92.6Q92 104 82 108.6Q65 111 48 108.6Q38.6 104 35 93Z" fill="#fbfbfb" stroke="#2c5aa6" stroke-width=".7"/>
    ${bowlDots}
    <circle cx="38.4" cy="104.4" r="4.4" fill="none" stroke="#fff" stroke-width=".7"/><path d="M36 104.4h4.8M36.6 102.6h3.6" stroke="#fff" stroke-width=".5"/>
    ${T(38, 115.8, 3.8, '#fff', 'תנובה', 9.6, { weight: 900 })}${tnuvaBall(45.6, 114.4, 1.6)}
    ${T(84, 115.4, 2.8, '#fff', 'משקל הגבינה: 250 גרם', 25, { weight: 700 })}`;
  return squareTub({ body, lidFill: '#2f63c0', rimFill: '#2457b4', bodyFill: '#2052aa', lidPrint: '<path d="M20 30Q64 25 108 30" stroke="#5f8fdc" stroke-width="1.6" fill="none" opacity=".6"/>' });
}

// ---------------------------------------------------------------- yogurt cups (200 g)

interface Cup {
  cx: number;
  /** foil lid ellipse */
  topY: number;
  rx: number;
  ry: number;
  /** rolled lip height */
  lip: number;
  /** bottom ellipse */
  botY: number;
  brx: number;
  bry: number;
}
const CUP: Cup = { cx: 64, topY: 17, rx: 38, ry: 9.5, lip: 4.5, botY: 117, brx: 29, bry: 6.5 };

/** A round yogurt cup in 3/4 view: foil lid on a rolled lip, tapered body. `body` is printed on the front, `foil` on the lid (top-down coords). */
function roundCup(o: { body: string; foil?: string; foilFill?: string; geo?: Partial<Cup> }) {
  const { cx, topY, rx, ry, lip, botY, brx, bry } = { ...CUP, ...o.geo };
  const bodyD = `M${cx - rx + 2.5} ${topY + lip} L${cx - brx} ${botY} A${brx} ${bry} 0 0 0 ${cx + brx} ${botY} L${cx + rx - 2.5} ${topY + lip} Z`;
  return `<defs>${grad('cb', [[0, '#e3e8ec'], [0.25, '#ffffff'], [0.7, '#f7f9fb'], [1, '#d7dee4']])}${shade('cs')}
  <clipPath id="cc"><path d="${bodyD}"/></clipPath><clipPath id="cf"><ellipse cx="${cx}" cy="${topY}" rx="${rx - 1.2}" ry="${ry - 1.2}"/></clipPath></defs>
  <path d="${bodyD}" fill="url(#cb)"/>
  <g clip-path="url(#cc)">${o.body}</g>
  <path d="${bodyD}" fill="url(#cs)"/>
  <path d="${bodyD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M${cx - rx} ${topY} A${rx} ${ry} 0 0 0 ${cx + rx} ${topY} L${cx + rx} ${topY + lip} A${rx} ${ry} 0 0 1 ${cx - rx} ${topY + lip} Z" fill="#f4f6f8" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="${cx}" cy="${topY}" rx="${rx}" ry="${ry}" fill="${o.foilFill ?? '#eef1f4'}" stroke="${INK}" stroke-width="2.2"/>
  ${o.foil ? `<g clip-path="url(#cf)"><g transform="translate(${cx} ${topY}) scale(1 ${(ry / rx).toFixed(3)})">${o.foil}</g></g>` : ''}
  <path d="M${cx - rx + 8} ${topY - 3.6} Q${cx - 20} ${topY - ry + 1.4} ${cx + 4} ${topY - ry + 1}" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".85"/>`;
}

/** Strauss' colour burst (five petals); `s` = size. */
const petals = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${(s / 9).toFixed(3)})">${['#f6c600', '#f39200', '#e30613', '#7ab929', '#2490d0']
    .map((c, i) => `<path d="M0 0L${(-3.4 + i * 1.9).toFixed(1)} -8.6L${(-1.6 + i * 1.9).toFixed(1)} -8.9Z" fill="${c}"/>`)
    .join('')}</g>`;

/** Tnuva Bio yogurt 3%: square white cup; red "תנובה" + ball, blue "Bio" + navy "יוגורט", big "3%", round farm picture. */
function tnuvaYogurt() {
  const c: Farm = { sky: ['#2f7fd0', '#6fb3e8'], hill: ['#8cc63f', '#3f9c3a'], tree: ['#6cb33f', '#3f8f34'] };
  const body = `<g transform="matrix(.83 0 0 1 10.9 0)">${sidePrint([22.5], 40, 104, '#2a55a8')}
    ${T(64.6, 45, 11, '#e2231a', 'תנובה', 33, { weight: 900 })}${tnuvaBall(88.4, 41.4, 4.4)}
    ${T(37.6, 60.6, 12, '#2d7cc4', 'Bio', 18, { weight: 800 })}${T(73.8, 60.6, 11, '#213f8f', 'יוגורט', 33, { weight: 800 })}
    ${T(36.4, 79, 15, '#2f6fbf', '3', 9, { weight: 800 })}${T(45.2, 72.2, 7, '#2f6fbf', '%', 5.6, { weight: 800 })}
    ${farm('tf', 'M70 85a15.5 15.5 0 1 0 31 0a15.5 15.5 0 1 0 -31 0Z', 70, 69.5, 31, 31, c)}
    <rect x="19.5" y="82" width="3" height="10" fill="#f08a1c"/>
    ${T(44, 103.4, 4.2, '#3b3b3b', '200 גרם غرام', 19, { weight: 600 })}</g>`;
  const lidPrint = `<ellipse cx="54" cy="16" rx="22" ry="4.4" fill="#fff" opacity=".8"/>`;
  return squareTub({ body, lidPrint, lidFill: '#f3f4f6', rimFill: '#e9ecef', bodyFill: '#fbfbfb', shape: CUP_SHAPE });
}

/** Danone (Strauss) Bio 3%: round cup, deep-blue sleeve, white "דנונה" + red smile, "bio", yogurt swirl with a spoon, green "3% שומן" circle. */
function danoneBio() {
  const body = `<defs>${grad('db', [[0, '#173a8e'], [1, '#2c6cd2']], true)}</defs>
    <rect x="0" y="29" width="128" height="62" fill="url(#db)"/>
    ${petals(94, 41, 7.4)}${T(85.4, 41.2, 4.2, '#ff5a4f', 'שטראוס', 11.6, { weight: 900 })}
    ${T(66, 57, 15, '#fff', 'דנונה', 40, { weight: 900 })}
    <path d="M49.6 61.2Q66 69 82.4 61.2" stroke="#e32526" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${T(39.4, 62.4, 9.6, '#fff', 'bio', 13, { weight: 400 })}
    <path d="M20 84Q30 76 44 80Q52 70 62 74Q70 68 80 76Q92 72 108 80V128H20Z" fill="#fbfbf8"/>
    <path d="M40 86Q52 78 64 82M58 78Q68 74 76 80M72 88Q86 82 98 86" stroke="#d5dbe1" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    <path d="M106 33L80.6 75.4" stroke="#aab3bb" stroke-width="3" stroke-linecap="round"/><path d="M105 33.6L80.2 74.6" stroke="#eef1f4" stroke-width="1.1" stroke-linecap="round"/>
    <ellipse cx="77.4" cy="79" rx="7.4" ry="4.2" transform="rotate(-28 77.4 79)" fill="#d3d9df" stroke="#9aa3ab" stroke-width=".8"/>
    <circle cx="41" cy="97" r="7.2" fill="#4caf3a"/>${T(41, 97.4, 6, '#fff', '3%', 8.4, { weight: 800 })}${T(41, 101.2, 3.2, '#fff', 'שומן', 7, { weight: 700 })}
    ${T(64, 112, 6.4, '#1d3a8f', 'יוגורט', 20, { weight: 800 })}
    <path d="M30 116Q64 121 98 116" stroke="#2a4fa0" stroke-width="1" fill="none"/>`;
  return roundCup({ body, foil: `<circle r="38" fill="#f2f4f6"/><ellipse cx="-11" cy="-9" rx="18" ry="10" fill="#fff" opacity=".8"/>` });
}

/** Danone MULTI 3%: small white cup with a wide lip; blue panel with "דנונה" + smile + Strauss burst, gold "MULTI", blue info boxes. */
function danoneMulti() {
  const pill = (x: number, y: number, w: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="4" rx="1" fill="#2a55b8"/><path d="M${x + 1.6} ${y + 2}H${x + w - 1.6}" stroke="#fff" stroke-width=".7" stroke-dasharray="2 .8 1 .8" opacity=".9"/>`;
  const body = `<defs>${grad('mb', [[0, '#173f9c'], [1, '#2c62c8']], true)}</defs>
    <path d="${rbox(38, 34, 52, 26, 6)}" fill="url(#mb)"/>
    ${petals(85.6, 40.4, 5.6)}${T(78.4, 40.6, 3, '#ff6a5f', 'שטראוס', 8, { weight: 900 })}
    ${T(63, 50.6, 11, '#fff', 'דנונה', 30, { weight: 900 })}
    <path d="M51.4 53.6Q63 59 74.6 53.6" stroke="#e32526" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${T(64, 73.4, 12.6, '#c49a3c', 'MULTI', 42, { weight: 900 })}
    ${pill(39, 78, 16)}${pill(56.6, 78, 16)}${pill(74.2, 78, 15)}${pill(39, 83.4, 22)}${pill(62.6, 83.4, 26.6)}
    ${T(64, 94.2, 3.4, '#1d3a8f', 'תכולה: 200 גרם | יוגורט 3% שומן', 44, { weight: 700 })}`;
  return roundCup({ body, geo: { rx: 33, ry: 8.6, topY: 22, lip: 5.4, botY: 114, brx: 25, bry: 5.8 }, foil: `<circle r="33" fill="#f3f5f7"/><ellipse cx="-9" cy="-8" rx="15" ry="9" fill="#fff" opacity=".8"/>` });
}

// ---------------------------------------------------------------- milk (carton, bottle)

interface Box {
  /** front face */
  x0: number;
  yT: number;
  w: number;
  h: number;
  /** depth of the right side (to the right, and up) */
  dx: number;
  dy: number;
  /** gable height above the top's middle */
  g?: number;
}
/** Tnuva 1 L (tall) and Tara 2 L (wider). */
const LITRE: Box = { x0: 36, yT: 32, w: 42, h: 92, dx: 16, dy: 6.4 };
const GABLE: Box = { x0: 36, yT: 38, w: 42, h: 86, dx: 16, dy: 6.4, g: 13 };
const TWO_LITRE: Box = { x0: 30, yT: 34, w: 50, h: 90, dx: 18, dy: 7.2 };

/**
 * A milk carton in 3/4 view: front face, right side, and a flat top with a
 * screw cap or a gable top with its fin. Prints are designed on a 54 x 86
 * front (x 26..80, y 36..122) and fitted to the box; `side` is designed as a
 * front strip x 80..100 and skewed onto the side; `gable` uses real coords.
 */
function carton(o: { b: Box; front: string; side?: string; frontFill: string; sideFill: string; topFill: string; gable?: (b: Box) => string; capFill?: string }) {
  const { x0, yT, w, h, dx, dy } = o.b;
  const x1 = x0 + w;
  const yB = yT + h;
  const g = o.b.g ?? 0;
  const sx = w / 54;
  const sy = h / 86;
  const fit = `matrix(${sx.toFixed(4)} 0 0 ${sy.toFixed(4)} ${(x0 - 26 * sx).toFixed(2)} ${(yT - 36 * sy).toFixed(2)})`;
  const a = dx / 20;
  const skew = `matrix(${a.toFixed(4)} ${(-dy / 20).toFixed(4)} 0 ${sy.toFixed(4)} ${(x1 - 80 * a).toFixed(2)} ${(yT - 36 * sy + (80 * dy) / 20).toFixed(2)})`;
  const ridge = yT - dy / 2 - g;
  const front = `M${x0} ${yT}H${x1}V${yB}H${x0}Z`;
  const sideD = g
    ? `M${x1} ${yT}L${x1 + dx / 2} ${ridge}L${x1 + dx} ${yT - dy}V${yB - dy}L${x1} ${yB}Z`
    : `M${x1} ${yT}L${x1 + dx} ${yT - dy}V${yB - dy}L${x1} ${yB}Z`;
  const topD = g
    ? `M${x0} ${yT}L${x0 + dx / 2} ${ridge}H${x1 + dx / 2}L${x1} ${yT}Z`
    : `M${x0} ${yT}L${x0 + dx} ${yT - dy}H${x1 + dx}L${x1} ${yT}Z`;
  const cx = x0 + w / 2 + dx / 2;
  const cy = yT - dy / 2;
  const top = g
    ? `<path d="M${x0 + dx / 2} ${ridge}V${ridge - 5.4}H${x1 + dx / 2}V${ridge}Z" fill="${o.topFill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
    : `<path d="M${cx - 8} ${cy}V${cy - 6.6}H${cx + 8}V${cy}A8 2.8 0 0 1 ${cx - 8} ${cy}Z" fill="${o.capFill ?? '#f4f5f7'}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M${cx - 5} ${cy - 5.4}V${cy + 1.2}M${cx - 1.8} ${cy - 5.4}V${cy + 2}M${cx + 1.4} ${cy - 5.4}V${cy + 2}M${cx + 4.6} ${cy - 5.4}V${cy + 1.2}" stroke="#c9cfd5" stroke-width=".7"/>
      <ellipse cx="${cx}" cy="${cy - 6.6}" rx="8" ry="2.8" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
  return `<defs>${shade('ksh', 0.05, 0.1)}<clipPath id="kf"><path d="${front}"/></clipPath><clipPath id="ks"><path d="${sideD}"/></clipPath><clipPath id="kt"><path d="${topD}"/></clipPath></defs>
  <path d="${sideD}" fill="${o.sideFill}"/>
  <g clip-path="url(#ks)"><g transform="${skew}">${o.side ?? ''}</g><path d="${sideD}" fill="#000" opacity=".1"/></g>
  <path d="${front}" fill="${o.frontFill}"/>
  <g clip-path="url(#kf)"><g transform="${fit}">${o.front}</g></g>
  <path d="${front}" fill="url(#ksh)"/>
  <path d="${topD}" fill="${o.topFill}"/>
  ${o.gable ? `<g clip-path="url(#kt)">${o.gable(o.b)}</g>` : ''}
  <path d="${topD}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${sideD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  ${top}`;
}

/** The Israeli "green mark" (הסימון הירוק) circle. */
const greenMark = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#6ab04c"/><circle cx="${x}" cy="${y}" r="${(r * 0.62).toFixed(2)}" fill="none" stroke="#fff" stroke-width="${(r * 0.16).toFixed(2)}"/>`;

/** Tnuva fresh milk 3% (1 L): white carton with a cap; blue gingham band, "100" + red "תנובה", navy "חלב טרי", farm circle, navy 3% badge. */
function tnuvaMilk3() {
  const c: Farm = { sky: ['#2f7fd0', '#79bde9'], hill: ['#8cc63f', '#3f9c3a'], tree: ['#6cb33f', '#3f8f34'] };
  const front = `${gingham(26, 36, 54, 14, 3.6, '#fff', '#2a50a8')}
    ${T(35.4, 59, 7.4, '#1e56b0', '100', 10.4, { weight: 900 })}<path d="M31 60.6H40.4L39.2 62.4H32.2Z" fill="#1e56b0"/>
    ${T(58.4, 59, 8, '#e2231a', 'תנובה', 23, { weight: 900 })}${tnuvaBall(73.6, 56.4, 3.2)}
    ${T(52.6, 73.6, 15, '#1d3a8f', 'חלב', 26, { weight: 800 })}${T(56.4, 81.6, 8, '#1d3a8f', 'טרי', 11, { weight: 700 })}
    ${farm('mf', 'M27 96a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z', 27, 79, 34, 34, c)}
    ${pctBadge(71.4, 87, 5.8, '#24418f', '3')}
    <path d="${rbox(63.6, 99, 15, 6.6, 2.4)}" fill="#24418f"/>${T(71.1, 103.4, 2.6, '#fff', 'מה אוכלים היום?', 12.4, { weight: 700 })}
    ${T(62, 116.4, 5, '#1d3a8f', '1 ליטר', 14, { weight: 800 })}${greenMark(31.6, 115.4, 4)}`;
  const side = `${gingham(80, 36, 20, 14, 3.6, '#fff', '#2a50a8')}${sidePrint([84, 87, 90, 93, 96], 56, 112, '#2a55a8')}`;
  return carton({ b: LITRE, front, side, frontFill: '#fdfdfd', sideFill: '#f2f4f7', topFill: '#eceff3' });
}

/** Tnuva fresh milk 1% (1 L, gable top): red gingham, light-blue line, red "תנובה", navy "חלב טרי", red sky farm circle, red 1% badges, blue "salute" tags. */
function tnuvaMilk1() {
  const c: Farm = { sky: ['#d92a22', '#f0643f'], hill: ['#3f9c3a', '#2a7d32'], tree: ['#3e8a3f', '#2e6b30'] };
  const front = `${gingham(26, 36, 54, 14, 3.6, '#f7c6cf', '#d9232e')}<rect x="26" y="50" width="54" height="2.6" fill="#8fb4e3"/>
    ${T(58.4, 61, 8, '#e2231a', 'תנובה', 23, { weight: 900 })}${tnuvaBall(73.6, 58.4, 3.2)}
    ${T(52.6, 75.6, 15, '#1d3a8f', 'חלב', 26, { weight: 800 })}${T(56.4, 83.6, 8, '#1d3a8f', 'טרי', 11, { weight: 700 })}
    ${farm('rf', 'M27 99a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z', 27, 82, 34, 34, c)}
    ${pctBadge(70.6, 90, 5.8, '#e2231a', '1')}
    <rect x="61" y="104" width="18" height="2.8" fill="#2a55a8"/><rect x="63" y="107.4" width="16" height="2.8" fill="#2a55a8"/><rect x="61" y="110.8" width="18" height="2.8" fill="#2a55a8"/>
    <path d="M62.6 105.4H77.4M64.6 108.8H77.4M62.6 112.2H77.4" stroke="#fff" stroke-width=".6" stroke-dasharray="1.6 .7" opacity=".9"/>
    ${greenMark(31.6, 116, 4)}`;
  const side = `<rect x="80" y="36" width="20" height="20" fill="#d9232e"/>${T(90, 47, 4.4, '#fff', 'מהדרין', 16, { weight: 800 })}${sidePrint([84, 87, 90, 93, 96], 60, 112, '#2a55a8')}`;
  const gable = (b: Box) => {
    const x = b.x0 + b.w / 2 + b.dx / 4;
    const y = b.yT - (b.dy / 2 + (b.g ?? 0)) / 2;
    return `${gingham(b.x0, b.yT - b.dy - (b.g ?? 0) - 2, b.w + b.dx, b.dy + (b.g ?? 0) + 4, 3, '#f7c6cf', '#d9232e')}<circle cx="${x}" cy="${y}" r="4.4" fill="#e2231a" stroke="#fff" stroke-width=".9"/>${T(x, y + 1.5, 4, '#fff', '1%', 5.6, { weight: 800 })}`;
  };
  return carton({ b: GABLE, front, side, frontFill: '#fdfdfd', sideFill: '#f4f4f6', topFill: '#f2c1ca', gable });
}

/** Tara milk 3% (2 L): light-blue carton with a big milk-bottle outline, black "מחלבת טרה" blob, navy "3% חלב", navy saying blob, cartoon cow. */
function taraMilk() {
  const front = `<defs>${grad('tm', [[0, '#9ec5ec'], [0.5, '#b7d5f3'], [1, '#9cc2ea']])}</defs><rect x="26" y="36" width="54" height="86" fill="url(#tm)"/>
    <path d="M46 36V41Q46 44 42 47Q33 53 33 62V116Q33 120 37 120H69Q73 120 73 116V62Q73 53 64 47Q60 44 60 41V36" fill="#c6def6" stroke="#fff" stroke-width="1.3"/>
    <path d="${rbox(66.6, 39, 11, 6, 1)}" fill="#c8a245" stroke="#8a6d22" stroke-width=".4"/><path d="M68.4 41.2H76M68.4 43H74" stroke="#5a4310" stroke-width=".5"/>
    <path d="M37 50Q39 44.6 46 45.4Q53 41.4 60 44.2Q68 43.4 69.4 50Q72 56 66.4 60Q60 64 52 62.4Q42 64.4 39 58.6Q35 55 37 50Z" fill="#1b1b1b"/>
    ${T(54, 49.8, 3.8, '#fff', 'מחלבת', 12, { weight: 700 })}${T(53.4, 58.6, 9.4, '#fff', 'טרה', 20, { weight: 900 })}
    ${T(53, 72, 8.4, '#1d3f8c', '3% חלב', 26, { weight: 900 })}
    <path d="M38 79Q46 75 56 77Q68 75 70 83Q72 92 64 96.4Q54 100.4 45 97.6Q36 95.6 37 88Q36 82 38 79Z" fill="#1f3c8c"/>
    ${T(54.4, 84, 3.8, '#fff', 'סתכלו על', 16, { weight: 700 })}${T(54.4, 88.8, 3.8, '#fff', 'חצי הכוס', 16, { weight: 700 })}${T(54.4, 93.6, 3.8, '#fff', 'המלאה', 12, { weight: 700 })}
    <ellipse cx="34.4" cy="104.4" rx="2.6" ry="1.4" fill="#fff" stroke="#1b1b1b" stroke-width=".6" transform="rotate(-20 34.4 104.4)"/>
    <ellipse cx="46.6" cy="104.4" rx="2.6" ry="1.4" fill="#fff" stroke="#1b1b1b" stroke-width=".6" transform="rotate(20 46.6 104.4)"/>
    <ellipse cx="40.6" cy="107.6" rx="5.6" ry="5" fill="#fff" stroke="#1b1b1b" stroke-width=".7"/>
    <path d="M36 104.6Q38 102.6 40 104.4Q39 107 36.6 106.8Z" fill="#1b1b1b"/><path d="M43.4 103.6Q45.6 104.4 45.2 106.6Q43.6 106.4 43.4 103.6Z" fill="#1b1b1b"/>
    <circle cx="38.4" cy="107" r=".7" fill="#1b1b1b"/><circle cx="42.8" cy="107" r=".7" fill="#1b1b1b"/>
    <ellipse cx="40.6" cy="110.6" rx="3.4" ry="1.9" fill="#f3b6c4" stroke="#1b1b1b" stroke-width=".5"/>
    <g fill="#e2312a"><circle cx="49.6" cy="110" r="1.3"/><circle cx="51.6" cy="111.2" r="1.3"/><circle cx="51" cy="113.4" r="1.3"/><circle cx="48.6" cy="113.4" r="1.3"/><circle cx="47.8" cy="111.2" r="1.3"/></g><circle cx="49.7" cy="111.8" r=".8" fill="#f6c600"/>
    ${T(62.4, 117, 4.2, '#1d3f8c', '2 ליטר', 12, { weight: 800 })}${greenMark(74, 115.6, 4)}`;
  const side = `<rect x="80" y="36" width="20" height="86" fill="#98bfe8"/>${sidePrint([84, 87, 90, 93, 96], 50, 112, '#1d3f8c')}`;
  return carton({ b: TWO_LITRE, front, side, frontFill: '#a9cbef', sideFill: '#98bfe8', topFill: '#b9d6f3' });
}

/** Yotvata enriched milk 3% (1 L): white plastic bottle, blue cap; label with yellow / orange / red waves, the palm logo, navy 3% circle, "חלב מועשר". */
function yotvataMilk() {
  const bottle = 'M54 20V25Q54 29 49 33Q36 42 36 56V108Q36 121 49 121H79Q92 121 92 108V56Q92 42 79 33Q74 29 74 25V20Z';
  const label = `<rect x="30" y="62" width="68" height="44" fill="#fff"/>
    <path d="M30 62H98V66Q80 64 64 68Q46 72 30 66Z" fill="#3aa6dc"/>
    <path d="M30 66Q46 72 64 68Q80 64 98 66V72Q80 69 64 73Q46 77 30 71Z" fill="#f6c234"/>
    <path d="M30 71Q46 77 64 73Q80 69 98 72V75.4Q80 73 64 77Q46 81 30 74.6Z" fill="#ef8b25"/>
    <path d="M30 74.6Q46 81 64 77Q80 73 98 75.4V77.2Q80 75 64 79Q46 83 30 76.6Z" fill="#e2412b"/>
    <circle cx="64" cy="70" r="7" fill="#fff" stroke="#e9eef2" stroke-width=".5"/>
    <path d="M59.4 73.8A4.6 4.6 0 0 1 68.6 73.8Z" fill="#e8402c"/>
    <path d="M64 74V66.4" stroke="#2f8a3c" stroke-width="1.3"/>
    <path d="M64 66.4Q60.4 64.6 58.6 67.2Q61.4 66.2 64 66.4ZM64 66.4Q67.6 64.6 69.4 67.2Q66.6 66.2 64 66.4ZM64 66.4Q62.4 63 59.6 63.6Q62.6 64.4 64 66.4ZM64 66.4Q65.6 63 68.4 63.6Q65.4 64.4 64 66.4Z" fill="#2f8a3c"/>
    ${T(64, 81.6, 4.4, '#2f8a3c', 'יטבתה', 12, { weight: 900 })}
    <circle cx="43.6" cy="85" r="5.6" fill="#1d3f8c"/>${T(43.6, 85.4, 4.6, '#fff', '3%', 6.6, { weight: 800 })}${T(43.6, 88.6, 2.4, '#fff', 'שומן', 5.4, { weight: 700 })}
    ${T(66, 93.6, 10, '#1d3f8c', 'חלב מועשר', 42, { weight: 900 })}
    ${T(65, 98.2, 3, '#1d3f8c', 'חלב מועשר בסידן ובוויטמין D', 36, { weight: 600 })}
    <path d="${rbox(56, 99.6, 18, 5, 2.4)}" fill="#1d3f8c"/>${T(65, 103.2, 3.4, '#fff', '1 ליטר', 10, { weight: 800 })}`;
  return `<g transform="matrix(.84 0 0 1 10.24 0)"><defs>${grad('yb', [[0, '#e5e9ed'], [0.3, '#ffffff'], [0.7, '#f6f8fa'], [1, '#d9dfe5']])}${grad('yc', [[0, '#1f43be'], [0.45, '#4a72e4'], [1, '#1d3fb2']])}${shade('ysh', 0.1, 0.16)}<clipPath id="yk"><path d="${bottle}"/></clipPath></defs>
  <path d="${bottle}" fill="url(#yb)"/>
  <g clip-path="url(#yk)">${label}<path d="M40 44Q64 38 88 44M38 50Q64 44 90 50M37 112Q64 116 91 112" stroke="#d3d9df" stroke-width="1" fill="none"/></g>
  <path d="${bottle}" fill="url(#ysh)"/>
  <path d="${bottle}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M41 60Q42 44 52 37" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/>
  <rect x="51" y="16.6" width="26" height="4" rx="1" fill="#e9edf1" stroke="${INK}" stroke-width="1.6"/>
  <path d="M53 6.4V16.8H75V6.4Z" fill="url(#yc)" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M56 8V15.6M59 8V15.6M62 8V15.6M65 8V15.6M68 8V15.6M71 8V15.6" stroke="#1a3596" stroke-width=".8"/>
  <ellipse cx="64" cy="6.4" rx="11" ry="2.4" fill="#5a80ea" stroke="${INK}" stroke-width="1.6"/></g>`;
}

// ---------------------------------------------------------------- red label, kashrut stamp

/** The Israeli red label ("high in", סימון אדום): red disk with a white ring, white words above and below, the symbol in red on a white disk. */
function redMark(x: number, y: number, r: number, kind: 'sodium' | 'sat') {
  const R = '#e1251b';
  const icon =
    kind === 'sodium'
      ? `<path d="M-.36 -.02Q-.36 -.62 0 -.62Q.36 -.62 .36 -.02V.58H-.36Z" fill="none" stroke="${R}" stroke-width=".12" stroke-linejoin="round"/><path d="M-.36 -.02H.36M-.15 .14V.46M.03 .14V.46M.2 .14V.46" stroke="${R}" stroke-width=".08"/><circle cx="-.13" cy="-.34" r=".055" fill="${R}"/><circle cx=".11" cy="-.36" r=".055" fill="${R}"/><circle cx="-.01" cy="-.2" r=".055" fill="${R}"/>`
      : `<path d="M-.74 .24H.74L.56 .46H-.56Z" fill="none" stroke="${R}" stroke-width=".1" stroke-linejoin="round"/><path d="M-.5 .24V-.1L-.3 -.28H.46V.06L.32 .24" fill="none" stroke="${R}" stroke-width=".1" stroke-linejoin="round"/><path d="M-.3 -.1H.46" stroke="${R}" stroke-width=".07"/><path d="M-.12 .02L.8 -.5" stroke="${R}" stroke-width=".13" stroke-linecap="round"/>`;
  const f = (v: number) => +v.toFixed(2);
  const ri = f(r * 0.44);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${R}" stroke="#fff" stroke-width="${f(r * 0.08)}"/><circle cx="${x}" cy="${y}" r="${ri}" fill="#fff"/>
  <g transform="translate(${x} ${y}) scale(${ri})">${icon}</g>
  ${T(x, f(y - r * 0.54), f(r * 0.27), '#fff', kind === 'sodium' ? 'נתרן' : 'שומן רווי', f(r * (kind === 'sodium' ? 0.6 : 0.95)), { weight: 700 })}
  ${T(x, f(y + r * 0.76), f(r * 0.24), '#fff', 'בכמות גבוהה', f(r * 1.02), { weight: 700 })}`;
}

/** A small kashrut stamp: outline + two rows of tiny print. */
const stamp = (x: number, y: number, w: number, h: number, c = '#fff') =>
  `<path d="${rbox(x - w / 2, y - h / 2, w, h, h * 0.3)}" fill="none" stroke="${c}" stroke-width=".5"/><path d="M${x - w * 0.3} ${y - h * 0.1}H${x + w * 0.3}M${x - w * 0.36} ${y + h * 0.18}H${x + w * 0.36}" stroke="${c}" stroke-width=".45" stroke-dasharray="1 .5"/>`;

// ---------------------------------------------------------------- sliced cheese tray (Gilboa, Emek)

/**
 * A flat tray of sliced cheese seen from above and a little in front: the
 * printed film on top (designed on a 94 x 122.5 frame = the real tray's
 * shape, drawn 80 x 100: a little foreshortened) and the clear front side
 * with the stack of slices inside.
 */
function cheeseTray(o: { film: string; filmFill: string }) {
  const top = rbox(24, 5, 80, 100, 7);
  const side = 'M25.6 102H102.4L99.4 114.8Q98.8 118 95.4 118H32.6Q29.2 118 28.6 114.8Z';
  const slices = [107.6, 110.2, 112.8, 115.4].map((y) => `<path d="M27 ${y}H101" stroke="#d6ae45" stroke-width=".8"/>`).join('');
  return `<defs><clipPath id="yf"><path d="${top}"/></clipPath><clipPath id="ys"><path d="${side}"/></clipPath></defs>
  <path d="${side}" fill="#f6df8c"/>
  <g clip-path="url(#ys)">${slices}<rect x="25" y="102" width="78" height="16" fill="#eef4f8" opacity=".3"/><path d="M31.4 107L33.2 116.4M96.6 107L94.8 116.4" stroke="#fff" stroke-width="1.4" opacity=".7"/></g>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${top}" fill="${o.filmFill}"/>
  <g clip-path="url(#yf)"><g transform="matrix(${(80 / 94).toFixed(4)} 0 0 ${(100 / 122.5).toFixed(4)} 24 5)">${o.film}</g></g>
  <path d="${top}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M34 9.2H62" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>`;
}

/** Gilboa 5% (Tnuva) 200 g: orange film; marble window with cheese slices on dark bread, butter curls and basil; the Gilboa ribbon logo with its valley; "מופחתת שומן 5%" tag; yellow band; red sodium label. */
function gilboaYellow() {
  const O = '#f47b20';
  const seeds = [[16, 36], [20, 60], [14, 70], [30, 79], [62, 78], [70, 70], [40, 80], [60, 28], [24, 30]]
    .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx=".9" ry=".55" fill="#d9bb85"/>`)
    .join('');
  const film = `<defs><clipPath id="gv"><path d="M60.8 22V17.8Q60.8 12.2 67 12.2Q73.2 12.2 73.2 17.8V22Z"/></clipPath>${grad('gs', [[0, '#8cc8ec'], [1, '#dff1fa']], true)}${grad('gc', [[0, '#fcedb6'], [1, '#f2d27a']])}</defs>
    <path d="${rbox(5.3, 6.6, 84.1, 73.6, 3)}" fill="#eceeed"/>
    <path d="M7 24Q30 17 52 25T89 21M6 54Q24 46 44 52M58 72Q74 64 89 68M30 16Q44 20 58 15" stroke="#c7cbcc" stroke-width=".6" fill="none"/>
    ${T(31, 11.4, 2.1, '#a06a48', 'התאריך האחרון לשימוש מוטבע בתחתית האריזה', 36, { weight: 600 })}
    <path d="M10.5 33Q11 27 17 26.4L60 23.4Q66 23 67 29L78.5 77Q79.5 82 74 82.4L15 84Q9.6 84 9.6 78.6Z" fill="#5e3a1c"/>
    <path d="M13 34Q13.4 29.6 17.6 29.2L59 26.4Q63.6 26.2 64.4 30.6L75.6 76.4Q76.4 79.6 72.6 79.8L15.8 81.2Q12.2 81.2 12.2 77.6Z" fill="#a06c3c"/>
    ${seeds}
    <path d="M14.2 33.4L49 29L52.6 73.4L16.4 77.8Z" fill="url(#gc)" stroke="#e2bf62" stroke-width=".5"/>
    <path d="M40 41.6Q52 38.4 64 41.4L78.6 47.2Q81.6 49 80.6 53L78.6 75.4Q78 78.4 75 78.6L52.4 79.4Q49 79.4 48.6 76Z" fill="url(#gc)" stroke="#e2bf62" stroke-width=".5"/>
    <path d="M49.2 56Q50 66 48.8 76Q44 70 46.6 58Z" fill="#e9c461" opacity=".6"/>
    <path d="M64 41.4Q71.4 46.6 67.6 55Q63.6 59.6 58.6 56.4Q64.6 53 64 41.4Z" fill="#f1cf6e"/>
    <path d="M46 44.6L54.6 42.2Q57.4 43.6 56.6 46.6L48 49Q45 47.8 46 44.6Z" fill="#f7cb47" stroke="#dc9f22" stroke-width=".4"/><ellipse cx="47.2" cy="46.8" rx="1.7" ry="2.3" transform="rotate(-16 47.2 46.8)" fill="#fbdc72" stroke="#dc9f22" stroke-width=".4"/><path d="M47.4 46.4q.8 .6 0 1.3" stroke="#dc9f22" stroke-width=".35" fill="none"/>
    <path d="M51.6 51.6L59.8 50.4Q62.2 52.2 61 55L52.8 56.2Q50.4 54.6 51.6 51.6Z" fill="#f7cb47" stroke="#dc9f22" stroke-width=".4"/><ellipse cx="52.4" cy="53.9" rx="1.6" ry="2.3" transform="rotate(-8 52.4 53.9)" fill="#fbdc72" stroke="#dc9f22" stroke-width=".4"/><path d="M52.6 53.5q.8 .6 0 1.3" stroke="#dc9f22" stroke-width=".35" fill="none"/>
    <path d="M30.4 52.4Q27.4 45.6 33.4 41Q38.8 45.6 34.8 51.8Q32.6 53.8 30.4 52.4Z" fill="#4e8f2e"/><path d="M33.2 42.4L32.2 52" stroke="#86bd5e" stroke-width=".45"/>
    <path d="M61.4 53.8Q67.4 48 77 50.8Q71.8 56.8 61.4 53.8Z" fill="#5a9a34"/><path d="M62.6 53.4L75.6 51" stroke="#8fc566" stroke-width=".45"/>
    <path d="M59.6 22.6V17.6Q59.6 11 67 11Q74.4 11 74.4 17.6V22.6Z" fill="#fff" stroke="${O}" stroke-width="1"/>
    <g clip-path="url(#gv)"><rect x="60" y="12" width="14" height="11" fill="url(#gs)"/><path d="M60 19Q63.6 15 67.4 16.4Q70.8 17.6 74 16.6V23H60Z" fill="#5a8a3a"/><path d="M60 20.4Q67 19.2 74 20.6V23H60Z" fill="#c8d24a"/></g>
    <path d="M49.6 19.4L56.4 21.6Q67 24.4 77.6 21.6L84.6 19.4L81.8 24.3L84.6 29.2L77.6 27.4Q67 30.4 56.4 27.4L49.6 29.2L52.4 24.3Z" fill="${O}" stroke="#fff" stroke-width=".6"/>
    ${T(67, 27.6, 5.6, '#fff', 'גלבוע', 16.4, { weight: 900 })}
    <rect x="58.4" y="38.2" width="31" height="12.2" fill="${O}"/><rect x="59.4" y="39.2" width="29" height="10.2" fill="none" stroke="#fff" stroke-width=".5"/>
    ${T(73.9, 43.6, 4.8, '#fff', 'מופחתת', 19, { weight: 800 })}${T(73.9, 48.6, 4.8, '#fff', 'שומן 5%', 20, { weight: 800 })}
    <rect x="5.3" y="80.2" width="84.1" height="16.1" fill="#fdd116"/>
    ${T(51.4, 86.8, 5.2, '#e2621c', 'פרוסות גבינה חצי קשה, 5% שומן', 66, { weight: 800 })}
    ${T(50.6, 93, 4, '#e2621c', 'جلبواع. شرائح جبنة نصف صلبة، 5% دسم', 60, { weight: 700 })}
    ${redMark(23.4, 107, 9, 'sodium')}
    ${T(64.6, 103, 3.6, '#fff', '200 גרם غرام', 15, { weight: 700 })}
    ${T(61.6, 112.4, 5.8, '#fff', 'תנובה', 15.4, { weight: 900 })}${tnuvaBall(72, 110.3, 2.3)}
    ${stamp(80.4, 106, 5.4, 5.4)}${stamp(86.6, 106, 5.4, 5.4)}`;
  return cheeseTray({ film, filmFill: O });
}

/**
 * Emek (Tnuva) sliced yellow cheese: red film; white oval logo with the
 * valley; fat banner; folded cheese strips; red labels for sodium and
 * saturated fat. 15% (200 g): green banner, radish + chives. 9% (400 g, a
 * bigger tray): white banner, green onion, smaller labels higher up.
 */
function emekYellow(v: '9' | '15') {
  const R = '#e8352b';
  const nine = v === '9';
  // Folded slices hanging like ribbons: [x, top, width, bottom, tilt].
  const strips = (
    nine
      ? [[2, 50, 11, 81, -3], [11, 46, 12, 83, 3], [21, 50, 12, 84, -2], [31, 47, 12, 85, 4], [41, 45, 12, 87, -3], [51, 48, 12, 91, 2], [61, 45, 12, 94, -4], [71, 49, 12, 95, 3], [81, 46, 10, 93, -2]]
      : [[5, 51, 12, 93, -4], [15, 46, 12, 97, 3], [26, 50, 12, 92, -2], [36, 45, 13, 96, 4], [47, 48, 12, 94, -3], [57, 45, 13, 97, 2], [68, 49, 12, 93, -4], [78, 46, 11, 96, 3]]
  )
    .map(([x, t, w, b, a], i) => {
      const c = x + w / 2;
      const f1 = +(t + (b - t) * (0.26 + (i % 3) * 0.12)).toFixed(1);
      const f2 = +(f1 + (b - t) * 0.32).toFixed(1);
      return `<g transform="rotate(${a} ${c} ${t})"><path d="M${x + 1} ${t + 1.4}L${x + w + 1} ${t + 2.6}V${b + 1.4}H${x + 1}Z" fill="#a91d17" opacity=".35"/>
        <path d="M${x} ${t}L${x + w} ${t + 1.2}V${b}Q${c} ${b + 1.6} ${x} ${b}Z" fill="url(#rib)"/>
        <path d="M${x} ${f1}L${x + w} ${f1 - 2.4}V${f1 + 0.6}L${x} ${f1 + 3}Z" fill="#e4b452"/><path d="M${x} ${f2}L${x + w} ${f2 + 2.2}V${f2 + 4}L${x} ${f2 + 1.8}Z" fill="#fff4d2" opacity=".75"/></g>`;
    })
    .join('');
  const radish = (x: number, y: number, a: number) =>
    `<path d="M${x - 3.4} ${y}A3.4 3.4 0 0 1 ${x + 3.4} ${y}Z" transform="rotate(${a} ${x} ${y})" fill="#fdf2f2" stroke="#e0475a" stroke-width=".9" stroke-linejoin="round"/>`;
  const greens = nine
    ? ['M5 60Q4.4 72 9 84', 'M36 64Q46 60 56 57', 'M62 62Q66 76 69 90', 'M78 56Q74 68 71 80']
        .map((d) => `<path d="${d}" stroke="#5aa335" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#a5d672" stroke-width=".5" fill="none"/>`)
        .join('')
    : `${radish(15.4, 63, -20)}${radish(39.7, 66.4, 15)}${radish(44, 76.1, 160)}${radish(74.7, 66.4, -10)}${radish(24, 90, 30)}
      <path d="M48.3 45Q48.8 70 49.6 95M57 60Q54.8 77 52.6 94" stroke="#4f9a2b" stroke-width="1" fill="none" stroke-linecap="round"/>`;
  const [lx, ly, k] = nine ? [39.6, 20.6, 0.84] : [45, 23.5, 1];
  const logo = `<g transform="translate(${lx} ${ly}) scale(${k})"><ellipse rx="13.6" ry="8.6" fill="#fff" stroke="#a5121d" stroke-width=".9"/>
    ${T(0.4, -0.4, 8.4, '#b0101f', 'עמק', 13, { weight: 900 })}
    <g clip-path="url(#ev)"><rect x="-5" y="1.4" width="10" height="10" fill="#3d8fd2"/><path d="M-5 6Q-1 3.6 5 5.4V11H-5Z" fill="#7bbd3e"/><path d="M-5 8.2Q0 6.6 5 8V11H-5Z" fill="#f2ad3f"/><path d="M-5 9.6Q0 8.6 5 9.6V11H-5Z" fill="#e9862c"/></g>
    <circle cx="-.4" cy="6" r="4.4" fill="none" stroke="#fff" stroke-width=".6"/></g>`;
  const banner = nine
    ? `<rect x="14" y="33.4" width="56.3" height="9.5" fill="#fff"/>${T(20.4, 41.6, 9, R, '9%', 9, { weight: 900 })}${T(47.4, 41, 6.8, R, 'מופחתת שומן', 38, { weight: 800 })}`
    : `<rect x="12.6" y="34.2" width="64.3" height="10.1" fill="#58a532"/><rect x="13.4" y="35" width="62.7" height="8.5" fill="none" stroke="#b9e09a" stroke-width=".5"/>
      ${T(21.6, 42.8, 9.6, '#fff', '15%', 12.6, { weight: 900 })}${T(51.2, 42, 7.4, '#fff', 'מופחתת שומן', 41, { weight: 800 })}`;
  const bottom = nine
    ? `${redMark(24.6, 90.6, 5.6, 'sodium')}${redMark(41.3, 93.1, 5.8, 'sat')}
      ${T(58, 92, 2.4, '#fff', 'פרוסות גבינה חצי קשה, 9% שומן', 23, { weight: 700 })}${T(58.9, 95, 2.3, '#fff', 'מקור לחלבון וסידן', 17, { weight: 700 })}
      <rect x="53.4" y="96.6" width="13.6" height="3.8" fill="#fde03a"/>${T(60.2, 99.6, 3, '#c8102e', '400 גרם', 10, { weight: 900 })}
      ${T(58.4, 104.4, 4.2, '#fff', 'תנובה', 11, { weight: 900 })}${tnuvaBall(66.4, 102.8, 1.7)}`
    : `${redMark(18.3, 106.6, 9.6, 'sodium')}${redMark(39.6, 106.6, 9.6, 'sat')}
      ${T(70.4, 97.6, 1.9, '#fff', 'התמונה להמחשה', 12, { weight: 600 })}
      ${T(68.4, 100.6, 3.2, '#fff', 'פרוסות גבינה חצי קשה, 15% שומן', 32, { weight: 700 })}${T(71, 104, 3, '#fff', 'מקור לחלבון וסידן', 21, { weight: 700 })}
      ${T(70.6, 109.4, 5.4, '#fff', '200 גרם', 17.6, { weight: 900 })}
      ${T(68.6, 114.6, 5.4, '#fff', 'תנובה', 15, { weight: 900 })}${tnuvaBall(79.4, 112.6, 2.2)}
      ${T(68.4, 118.2, 2, '#fff', 'לשימוש עד מוטבע בגב האריזה', 28, { weight: 600 })}`;
  const film = `<defs><clipPath id="ev"><circle cx="-.4" cy="6" r="4.4"/></clipPath>${grad('rib', [[0, '#eec463'], [0.3, '#fbe6a8'], [0.62, '#fdf0c8'], [1, '#ebc061']])}</defs>
    ${strips}${greens}${logo}${stamp(nine ? 15.8 : 20.4, 22.1, 11, 8)}${banner}${bottom}
    <path d="M3 114.6V120.6H9Z" fill="#fff"/>`;
  return cheeseTray({ film, filmFill: R });
}

// ---------------------------------------------------------------- pouch (grated cheese)

/** Tnuva "השף הלבן" grated mozzarella 22%: black pouch with a crimped yellow top; Tnuva logo, "השף הלבן" box, red-ringed "אריזת חיסכון", grater with falling shreds and a heap, yellow "פתיתי מוצרלה", red saturated-fat label. */
function tnuvaMozzarella() {
  const Y = '#f2df45';
  const bag = 'M12 16.6H116Q118.8 62 116.4 111.6Q116 117.8 110 118.4H18Q12 117.8 11.6 111.6Q9.2 62 12 16.6Z';
  const holes: string[] = [];
  for (let i = 0; i < 7; i++)
    for (let j = -2; j <= 2; j++) {
      const t = 4 + i * 2.9;
      const x = (25.85 + t * 0.574 + j * 2.3 * 0.818).toFixed(2);
      const y = (38.75 + t * 0.818 - j * 2.3 * 0.574).toFixed(2);
      holes.push(`<ellipse cx="${x}" cy="${y}" rx="1" ry=".42" transform="rotate(-35 ${x} ${y})" fill="#4a4f55"/>`);
    }
  const shreds = [[43, 29, 2, 6], [48, 33, -2, 7], [52, 30, 3, 6], [47, 42, 3, 5], [54, 41, -2, 7], [58, 36, 3, 6]]
    .map(([x, y, dx, dy]) => `<path d="M${x} ${y}q${dx} ${dy / 2} 0 ${dy}" stroke="#efe2b6" stroke-width="1.3" fill="none" stroke-linecap="round"/>`)
    .join('');
  // The heap: many short strands inside the mound (fixed pseudo-random, so the drawing never changes).
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const heap: string[] = [];
  while (heap.length < 46) {
    const x = 33 + rnd() * 39;
    const y = 68 + rnd() * 26;
    if (y < 94.6 - 28 * (1 - ((x - 52.3) / 21.3) ** 2) + 2.4 || y > 94) continue;
    const dx = (rnd() - 0.5) * 12;
    const dy = (rnd() - 0.5) * 5;
    const k = heap.length % 3;
    heap.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}q${(dx / 2).toFixed(1)} ${(dy - 1.6).toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)}" stroke="${['#fffaf0', '#e2d29e', '#f7ecc9'][k]}" stroke-width="${[1.1, 0.8, 1][k]}" fill="none" stroke-linecap="round"/>`);
  }
  const print = `<defs>${grad('gr', [[0, '#8e949a'], [0.5, '#e3e6e8'], [1, '#9ba1a6']])}</defs>
    <path d="M8 8H120V35.4Q90 33 62 32.2Q36 31.4 8 29.8Z" fill="${Y}"/>
    ${T(27.6, 26.4, 5, '#1d3f8f', 'תנובה', 12.6, { weight: 900 })}${tnuvaBall(36, 24.8, 1.9)}
    <rect x="90" y="28" width="19" height="19" fill="#111"/><rect x="91.2" y="29.2" width="16.6" height="16.6" fill="none" stroke="#fff" stroke-width=".55"/>
    ${T(98.6, 35.4, 5.4, '#fff', 'השף', 10, { weight: 500 })}${T(99.4, 43.4, 7, '#fff', 'הלבן', 14.6, { weight: 900 })}
    <ellipse cx="74.7" cy="32" rx="13" ry="7.2" fill="#fde24f" stroke="#e2231a" stroke-width="1.3"/>
    ${T(74.7, 31.4, 4.4, '#e2231a', 'אריזת', 11, { weight: 900 })}${T(74.7, 36.4, 4.4, '#e2231a', 'חיסכון', 13, { weight: 900 })}
    <path d="M19.9 42.3L31.8 35.2L46.9 54.9L34.2 64.5Z" fill="url(#gr)" stroke="#6a7076" stroke-width=".6" stroke-linejoin="round"/>
    ${holes.join('')}${shreds}
    <path d="M31 94.6Q32.6 84 40 78Q46 66.4 54 66.6Q62 67 66.4 76Q72.4 84 73.6 94.6Q52 97.8 31 94.6Z" fill="#eadcae"/>
    ${heap.join('')}
    <path d="M28 97q2 -1.4 4 0M74 96.4q2 -1.2 3.6 .4M36 98.6q1.6 -1 3.2 .2" stroke="#efe2b6" stroke-width="1" fill="none" stroke-linecap="round"/>
    ${T(85.4, 55.4, 8, '#f4d80c', 'פתיתי מוצרלה', 42.6, { weight: 800 })}
    ${T(84.8, 61.2, 3.4, '#fff', 'גבינה מחלב בקר, מגורדת, 22% שומן', 43, { weight: 600 })}
    <path d="${rbox(24.4, 84, 8, 11, 1)}" fill="#fff"/><path d="M24.4 87.4V85Q24.4 84 25.4 84H31.4Q32.4 84 32.4 85V87.4Z" fill="${Y}"/>
    ${T(28.4, 86.6, 2.1, '#222', 'נמתחת', 6.6, { weight: 800 })}
    <path d="M25.6 90.4q1.4 -1.2 2.8 0t2.8 0M25.6 92.8q1.4 -1.2 2.8 0t2.8 0" stroke="#666" stroke-width=".45" fill="none"/>
    <path d="${rbox(17.4, 84, 6, 11, 1)}" fill="#fff"/><path d="M17.4 87.4V85Q17.4 84 18.4 84H22.4Q23.4 84 23.4 85V87.4Z" fill="${Y}"/>
    ${T(65.4, 100.6, 2.2, '#fff', 'לשימוש עד מוטבע בגב האריזה', 30, { weight: 600 })}
    ${T(65.4, 103.4, 1.8, '#cfcfcf', 'התאריך האחרון לשימוש מוטבע על הצד האחורי', 34, { weight: 500 })}
    <circle cx="101" cy="82" r="3.4" fill="none" stroke="#fff" stroke-width=".5"/><path d="M98.8 81.4H103.2M99.2 83H102.8" stroke="#fff" stroke-width=".4" stroke-dasharray="1 .5"/>
    ${redMark(99.4, 99.6, 8.6, 'sat')}`;
  const crimps = Array.from({ length: 32 }, (_, i) => `M${(13.4 + i * 3.2).toFixed(1)} 10.6V16.4`).join('');
  return `<defs>${shade('pk', 0.22, 0.3)}<clipPath id="pb"><path d="${bag}"/></clipPath></defs>
  <path d="${bag}" fill="#1b1b1c"/>
  <g clip-path="url(#pb)">${print}<path d="M20 22L44 100M84 20L104 76" stroke="#fff" stroke-width="5" opacity=".06" stroke-linecap="round"/></g>
  <path d="${bag}" fill="url(#pk)"/>
  <path d="${bag}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M11 9.6H117V17.4H11Z" fill="${Y}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${crimps}" stroke="#cdb935" stroke-width=".7"/>`;
}

// ---------------------------------------------------------------- low tubs seen from above (mozzarella)

/** Piraeus mozzarella ball 22% (Tnuva): navy round tub; tile-patterned blue lid with white "פיראוס" + "כדור מוצרלה", caprese on a patterned plate, wood table, red saturated-fat label, green drained-weight strip. */
function piraeusMozzarella() {
  const [cx, cy, rx, ry, sk] = [64, 54, 57, 45, 5];
  const sq = +(ry / rx).toFixed(4);
  const tiles: string[] = [];
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 2; j++) {
      const x = +(i * 8.4 + (j % 2 ? 4.2 : 0)).toFixed(1);
      const y = +(j * 8.4).toFixed(1);
      tiles.push(
        (i + j) % 2
          ? `<path d="M${x} ${+(y - 2.4).toFixed(1)}L${+(x + 0.8).toFixed(1)} ${+(y - 0.8).toFixed(1)}L${+(x + 2.4).toFixed(1)} ${y}L${+(x + 0.8).toFixed(1)} ${+(y + 0.8).toFixed(1)}L${x} ${+(y + 2.4).toFixed(1)}L${+(x - 0.8).toFixed(1)} ${+(y + 0.8).toFixed(1)}L${+(x - 2.4).toFixed(1)} ${y}L${+(x - 0.8).toFixed(1)} ${+(y - 0.8).toFixed(1)}Z" fill="#5d8fd6" opacity=".55"/>`
          : `<circle cx="${x}" cy="${y}" r="2" fill="none" stroke="#5d8fd6" stroke-width=".55" opacity=".55"/>`,
      );
    }
  const mozz = (x: number, y: number, r: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="${+(r * 0.8).toFixed(2)}" ry="${r}" fill="#fbfbf6" stroke="#dcd9cc" stroke-width=".5"/>`;
  const tomato = (x: number, y: number, r: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="${+(r * 0.8).toFixed(2)}" ry="${r}" fill="#d83a25"/><ellipse cx="${x}" cy="${y}" rx="${+(r * 0.56).toFixed(2)}" ry="${+(r * 0.72).toFixed(2)}" fill="#ee6a4b"/><circle cx="${+(x - r * 0.2).toFixed(2)}" cy="${+(y - r * 0.2).toFixed(2)}" r="${+(r * 0.08).toFixed(2)}" fill="#f6d38a"/><circle cx="${+(x + r * 0.18).toFixed(2)}" cy="${+(y + r * 0.22).toFixed(2)}" r="${+(r * 0.08).toFixed(2)}" fill="#f6d38a"/>`;
  const print = `<circle r="51" fill="#2a5fae"/>${tiles.join('')}
    <path d="M-52 17Q0 12 52 15V52H-52Z" fill="#b87841"/><path d="M-52 24Q0 20 52 23M-52 31Q0 27 52 30M-52 38Q0 35 52 37M-52 45Q0 42 52 44" stroke="#9c6232" stroke-width=".6" fill="none" opacity=".8"/>
    ${T(0.6, -29.2, 10.4, '#fff', 'פיראוס', 40, { weight: 900 })}
    <path d="M-27 -25.6Q0 -23.4 28.6 -26.8" stroke="#fff" stroke-width=".8" fill="none"/>
    ${T(3.4, -16.8, 7.8, '#fff', 'כדור מוצרלה', 43, { weight: 800 })}
    ${T(3.4, -10.4, 4.2, '#fff', 'בסגנון איטלקי | 22% שומן', 42, { weight: 600 })}
    ${stamp(-35.6, 0.8, 13, 9)}
    <ellipse cx="4.4" cy="17.8" rx="41" ry="14.6" transform="rotate(-6 4.4 17.8)" fill="#fbfbfb" stroke="#2c5aa6" stroke-width=".6"/>
    <ellipse cx="4.4" cy="17.8" rx="37.4" ry="12.4" transform="rotate(-6 4.4 17.8)" fill="none" stroke="#3d6bb8" stroke-width="1.6" stroke-dasharray=".8 1.6"/>
    ${mozz(35, 1.6, 6)}${tomato(27.7, 3.1, 7.5)}${mozz(20.4, 6, 8.5)}${tomato(10.2, 8.2, 10.3)}${mozz(2.9, 10.4, 10)}${tomato(-10.2, 10.4, 11.4)}${mozz(-21.2, 18.4, 13.9)}
    <path d="M-24 26Q-20 21 -14 24Q-16 30 -22 30Z" fill="#f2d36b" opacity=".55"/>
    <path d="M-20.6 14.6Q-17.6 7.4 -10.6 8.6Q-12.4 15.6 -20.6 14.6Z" fill="#3f8f2a"/><path d="M-19.6 14L-11.8 9.2" stroke="#7cbf54" stroke-width=".4"/>
    <path d="M28.6 1.4Q31 -4.6 37 -3.6Q35.6 2 28.6 1.4Z" fill="#3f8f2a"/>
    ${redMark(27, 26.4, 10.5, 'sat')}
    <path d="${rbox(-15, 40.4, 32.6, 3.8, 1.2)}" fill="#cfe9a6"/>${T(1.3, 43.3, 2.8, '#2d4a1e', 'משקל לאחר סינון 100 גרם', 29, { weight: 700 })}`;
  const band = `M${cx - rx} ${cy}A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}V${cy + sk}A${rx} ${ry} 0 0 1 ${cx - rx} ${cy + sk}Z`;
  const wall = `M${cx - rx + 2} ${cy + sk}L${cx - 51} ${cy + 19}A51 ${(51 * sq).toFixed(2)} 0 0 0 ${cx + 51} ${cy + 19}L${cx + rx - 2} ${cy + sk}Z`;
  return `<defs>${shade('psh', 0.16, 0.26)}<clipPath id="pw"><path d="${wall}"/></clipPath><clipPath id="pd"><circle r="50.4"/></clipPath></defs>
  <path d="${wall}" fill="#21468e"/>
  <g clip-path="url(#pw)">${T(64, 111.2, 5, '#fff', 'כדור מוצרלה', 26, { weight: 800 })}</g>
  <path d="${wall}" fill="url(#psh)"/>
  <path d="${wall}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${band}" fill="#1d4b9b" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2456a8" stroke="${INK}" stroke-width="2.2"/>
  <g transform="matrix(1 0 0 ${sq} ${cx} ${cy})"><g clip-path="url(#pd)">${print}</g><circle r="50.4" fill="none" stroke="#173f86" stroke-width="1.2"/><circle r="54" fill="none" stroke="#4a7cca" stroke-width=".8" opacity=".7"/></g>
  <path d="M${cx - rx + 8} ${cy - 18} Q${cx - 30} ${cy - ry + 2} ${cx - 2} ${cy - ry + 1.6}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".55"/>`;
}

/** Gad baby mozzarella 18%: D-shaped white tub, navy lid; gold ring, "מחלבות גד" with the old cheesemaker, Italian flag, green "Baby Mozzarella" / "מוצרלה בייבי", "18% שומן". */
function gadMozzarella() {
  const [cx, cy, sq, sk] = [64, 57, 0.78, 5];
  const D = 'M-57 -6A57 57 0 0 1 57 -6V34Q57 48 43 48H-43Q-57 48 -57 34Z';
  const G = '#5ab946';
  const print = `<defs>${grad('gp', [[0, '#5d6189'], [1, '#242b6e']], true)}</defs>
    <path d="${D}" fill="#2f3790"/><path d="M-54 -6A54 54 0 0 1 54 -6V33Q54 45.4 41.6 45.4H-41.6Q-54 45.4 -54 33Z" fill="#242b6e"/>
    <path d="M-51.5 -6A51.5 51.5 0 0 1 51.5 -6V31.5Q51.5 43 40 43H-40Q-51.5 43 -51.5 31.5Z" fill="none" stroke="#c39a5b" stroke-width="1.5"/>
    ${T(-11.4, -38.6, 3.2, '#fff', 'מחלבות', 15, { weight: 600 })}
    <path d="M-24 -33.6Q-18.4 -37.6 -12.6 -35.4Q-10 -33.6 -14.6 -30.8Q-9.6 -29.8 -11 -26.6Q-13.4 -23.6 -22.6 -24.8" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M2.6 -33.8Q-2.4 -37.4 -6.4 -33.4Q-8.4 -30.4 -5.8 -28.4Q-2.6 -26.2 1.4 -27.6M-1.4 -27.4Q-3.8 -23 -8 -20.6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-20.4 -21.2Q0 -24.6 21.6 -22.2" stroke="#fff" stroke-width=".6" fill="none"/>
    <path d="M0 -8.6Q1.4 -24 12.6 -25.4Q23.8 -24 25 -8.6Z" fill="url(#gp)"/>
    <path d="M9.8 -25.4L12.6 -20.6L15.4 -25.4Z" fill="#d9d8e4"/>
    <ellipse cx="12.6" cy="-32" rx="4.4" ry="5.4" fill="#cfcad6"/>
    <path d="M7.6 -35.4Q7.8 -41.6 13 -41.8Q18.2 -41.6 18.4 -36.2Q13.6 -37.6 7.6 -35.4Z" fill="#6c7094"/>
    <path d="M7 -35.2Q12.4 -37.4 19 -35.8L18.8 -34.8Q12.6 -36.4 7.4 -34.4Z" fill="#4f5378"/>
    <circle cx="11" cy="-33" r=".45" fill="#3b3d5c"/><circle cx="14.2" cy="-33" r=".45" fill="#3b3d5c"/>
    <path d="M10.6 -30.6Q12.6 -31.6 14.6 -30.6" stroke="#9a97ad" stroke-width=".5" fill="none"/>
    <path d="M10.4 -29.8Q12.6 -27.4 14.8 -29.8Z" fill="#fff" stroke="#6b6584" stroke-width=".3"/>
    <path d="M23.6 -16.2L28.2 -28.6L32.6 -28.4L28 -16Z" fill="#3fa046"/><path d="M28 -16L32.6 -28.4L36.6 -28.2L32 -15.8Z" fill="#fff"/><path d="M32 -15.8L36.6 -28.2L40.2 -27.6L35.8 -15.4Z" fill="#e2373f"/>
    ${T(31.2, -12.6, 2.6, '#fff', 'הסידרה האיטלקית', 17, { weight: 600 })}
    <g font-style="italic">${T(0.6, -5.4, 6.4, '#7cc242', 'Baby Mozzarella', 46, { weight: 400, font: "Georgia, 'DejaVu Serif', 'Times New Roman', serif" })}</g>
    ${T(13.6, 8.8, 14, G, 'מוצרלה', 32.4, { weight: 800 })}${T(17, 20.2, 14, G, 'בייבי', 25.6, { weight: 800 })}
    ${T(-43.2, 4.6, 9.4, G, '18', 8.6, { weight: 800 })}${T(-37, 0.8, 4.2, G, '%', 3.4, { weight: 800 })}${T(-41.4, 10.4, 4.6, G, 'שומן', 10, { weight: 800 })}
    <path d="M-29.6 -5V31" stroke="${G}" stroke-width=".8" stroke-dasharray=".1 1.6" stroke-linecap="round"/>
    ${T(0.6, 26.2, 5, '#fff', 'כדורי גבינת מוצרלה', 52, { weight: 600 })}${T(1.6, 32.6, 5, '#fff', 'בסגנון איטלקי 18% שומן', 55, { weight: 600 })}`;
  const wall = 'M8.6 84L13.4 112.4Q14.2 117.6 19.4 117.6H108.6Q113.8 117.6 114.6 112.4L119.4 84Z';
  return `<defs>${grad('gw', [[0, '#d9dde3'], [0.25, '#ffffff'], [0.7, '#f6f7f9'], [1, '#cfd5dc']])}<clipPath id="gl"><path d="${D}"/></clipPath></defs>
  <path d="${wall}" fill="url(#gw)"/>
  <path d="M40 106H88M44 109.4H84M48 112.8H80" stroke="#7b8088" stroke-width=".8" stroke-dasharray="2.4 .9 1.2 .9" opacity=".7"/>
  <path d="${wall}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${D}" transform="matrix(1 0 0 ${sq} ${cx} ${cy + sk})" fill="#262d7c" stroke="${INK}" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
  <g transform="matrix(1 0 0 ${sq} ${cx} ${cy})"><g clip-path="url(#gl)">${print}</g><path d="${D}" fill="none" stroke="${INK}" stroke-width="2.2" vector-effect="non-scaling-stroke"/></g>
  <path d="M14 46Q18 24 40 15" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".45"/>`;
}

const BLUE5: Farm = { sky: ['#1a4aa0', '#2f86d6'], hill: ['#8dc63f', '#3f9c3a'], tree: ['#6cb33f', '#3f8f34'] };
const SKY3: Farm = { sky: ['#7cc8ec', '#b2e2f6'], hill: ['#86c540', '#3f9c3a'], tree: ['#6cb33f', '#4c9a35'] };
const LIME9: Farm = { sky: ['#9cc63a', '#a8cd44'], hill: ['#2f8a3c', '#1f6b34'], tree: ['#3e8a3f', '#2e6b30'] };

const PICS: Record<string, () => string> = {
  'tnuva-cottage-5': () => tnuvaCottage('5', BLUE5, '#1d4da1'),
  'tnuva-cottage-3': () => tnuvaCottage('3', SKY3, '#36a9dc'),
  'tnuva-cottage-9': () => tnuvaCottage('9', LIME9, '#9cc63a'),
  'strauss-cottage-5': straussCottage,
  'tara-cottage-5': taraCottage,
  'tnuva-white-5': tnuvaWhite,
  'piraeus-feta-5': piraeusFeta,
  'tnuva-yogurt-3': tnuvaYogurt,
  'danone-bio-3': danoneBio,
  'danone-multi-3': danoneMulti,
  'tnuva-milk-1': tnuvaMilk1,
  'tnuva-milk-3': tnuvaMilk3,
  'tara-milk-3': taraMilk,
  'yotvata-milk-3': yotvataMilk,
  'gilboa-yellow-5': gilboaYellow,
  'emek-yellow-9': () => emekYellow('9'),
  'emek-yellow-15': () => emekYellow('15'),
  'tnuva-mozzarella-22': tnuvaMozzarella,
  'piraeus-mozzarella-22': piraeusMozzarella,
  'gad-mozzarella-18': gadMozzarella,
};

/** True when the product has its own drawing. */
export const hasProductPic = (id: string) => Object.prototype.hasOwnProperty.call(PICS, id);

/** The drawing (SVG body for VIEW), or '' when there is none. */
export function productPic(id: string): string {
  return hasProductPic(id) ? PICS[id]() : '';
}

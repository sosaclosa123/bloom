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
function squareTub(o: { body: string; lidPrint?: string; lidFill: string; rimFill: string; bodyFill: string }) {
  const bodyD = 'M12 44.5H116L109.5 112.5Q109 119 102.5 119H25.5Q19 119 18.5 112.5Z';
  const topD = 'M26 13H102Q108 13 110 17.5L119.5 32Q122 37 116 37H12Q6 37 8.5 32L18 17.5Q20 13 26 13Z';
  return `<defs><clipPath id="sb"><path d="${bodyD}"/></clipPath><clipPath id="st"><path d="${topD}"/></clipPath></defs>
  <path d="${bodyD}" fill="${o.bodyFill}"/>
  <g clip-path="url(#sb)">${o.body}</g>
  <path d="${bodyD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M7 36.5H121L120 42Q119.5 45 116 45H12Q8.5 45 8 42Z" fill="${o.rimFill}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${topD}" fill="${o.lidFill}"/>
  ${o.lidPrint ? `<g clip-path="url(#st)">${o.lidPrint}</g>` : ''}
  <path d="${topD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M24 17.5H74" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`;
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
};

/** True when the product has its own drawing. */
export const hasProductPic = (id: string) => Object.prototype.hasOwnProperty.call(PICS, id);

/** The drawing (SVG body for VIEW), or '' when there is none. */
export function productPic(id: string): string {
  return hasProductPic(id) ? PICS[id]() : '';
}

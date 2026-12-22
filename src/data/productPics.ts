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
  /** body half-width under the lid (default rx - 3) */
  bw?: number;
}
const ROUND: Round = { cx: 64, lidY: 27, rx: 58, ry: 17, band: 6, botY: 108, brx: 43, bry: 11 };

/**
 * A round tub with a clear rim lid. `body` is printed on the front (clipped
 * to the tub), `lid` is drawn in TOP-DOWN coordinates around the lid centre
 * (radius rx) and squashed into the 3/4 view.
 */
function roundTub(o: {
  body: string;
  lid?: string;
  lidFill?: string;
  tabs?: boolean;
  geo?: Partial<Round>;
  /** rim fill (default clear plastic) */
  rimFill?: string;
  /** a second rim: a groove half way down the rim */
  groove?: boolean;
  /** the lid's inner disc: fill + edge colour (default clear plastic) */
  inner?: [string, string];
  /** opacity of the white shine on the lid */
  shine?: number;
}) {
  const g = { ...ROUND, ...o.geo };
  const { cx, lidY, rx, ry, band, botY, brx, bry } = g;
  const bw = g.bw ?? rx - 3;
  const bodyD = `M${cx - bw} ${lidY + band} L${cx - brx} ${botY} A${brx} ${bry} 0 0 0 ${cx + brx} ${botY} L${cx + bw} ${lidY + band} Z`;
  const tabs = o.tabs
    ? `<rect x="${cx - rx - 3.2}" y="${lidY + 1.2}" width="5" height="${band - 1}" rx="1.2" fill="#e9eef2" stroke="${INK}" stroke-width="1.4"/><rect x="${cx + rx - 1.8}" y="${lidY + 1.2}" width="5" height="${band - 1}" rx="1.2" fill="#e9eef2" stroke="${INK}" stroke-width="1.4"/>`
    : '';
  const [inFill, inEdge] = o.inner ?? ['#f9fbfc', '#c4d0da'];
  return `<defs>${grad('tb', [[0, '#d6dee6'], [0.22, '#ffffff'], [0.7, '#f7f9fb'], [1, '#c9d3dc']])}${grad('lb', [[0, '#c8d3dd'], [0.3, '#eef3f7'], [1, '#c1cdd8']])}
  <clipPath id="bc"><path d="${bodyD}"/></clipPath><clipPath id="lc"><ellipse cx="${cx}" cy="${lidY}" rx="${rx - 5}" ry="${ry - 2.2}"/></clipPath></defs>
  <path d="${bodyD}" fill="url(#tb)"/>
  <g clip-path="url(#bc)">${o.body}</g>
  <path d="${bodyD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  ${tabs}
  <path d="M${cx - rx} ${lidY} A${rx} ${ry} 0 0 0 ${cx + rx} ${lidY} L${cx + rx} ${lidY + band} A${rx} ${ry} 0 0 1 ${cx - rx} ${lidY + band} Z" fill="${o.rimFill ?? 'url(#lb)'}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  ${o.groove ? `<path d="M${cx - rx + 0.6} ${lidY + band / 2} A${rx} ${ry} 0 0 0 ${cx + rx - 0.6} ${lidY + band / 2}" fill="none" stroke="${INK}" stroke-width="1.3"/>` : ''}
  <ellipse cx="${cx}" cy="${lidY}" rx="${rx}" ry="${ry}" fill="${o.lidFill ?? '#eef3f7'}" stroke="${INK}" stroke-width="2.2"/>
  <ellipse cx="${cx}" cy="${lidY}" rx="${rx - 5}" ry="${ry - 2.2}" fill="${inFill}" stroke="${inEdge}" stroke-width="1"/>
  ${o.lid ? `<g clip-path="url(#lc)"><g transform="translate(${cx} ${lidY}) scale(1 ${(ry / rx).toFixed(3)})">${o.lid}</g></g>` : ''}
  <path d="M${cx - rx + 9} ${lidY - 6} Q${cx - 22} ${lidY - ry + 1.6} ${cx + 2} ${lidY - ry + 1.2}" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="${o.shine ?? 0.9}"/>`;
}

/**
 * Where a print on a round tub's front really sits in the 3/4 view: a point
 * at front-centre height `yc` moves up toward the sides like the rims do
 * (`y`), `arc` = a line around the front at that height, `band` = the strip
 * between two heights.
 */
function tubPrint(geo: Partial<Round>) {
  const g = { ...ROUND, ...geo };
  const top = g.lidY + g.band + g.ry;
  const bot = g.botY + g.bry;
  const bw = g.bw ?? g.rx - 3;
  const t = (yc: number) => (yc - top) / (bot - top);
  const sag = (yc: number) => g.ry + (g.bry - g.ry) * t(yc);
  /** the body's half-width at that height */
  const half = (yc: number) => bw + (g.brx - bw) * t(yc);
  const hw = (yc: number) => half(yc) + 3;
  const f = (v: number) => +v.toFixed(2);
  const y = (x: number, yc: number) => {
    const u = Math.min(1, Math.abs(x - g.cx) / hw(yc));
    return f(yc - sag(yc) * (1 - Math.sqrt(1 - u * u)));
  };
  const ends = (yc: number) => [f(g.cx - hw(yc)), f(yc - sag(yc)), f(g.cx + hw(yc))];
  const arc = (yc: number) => {
    const [l, ye, r] = ends(yc);
    return `M${l} ${ye} A${f(hw(yc))} ${f(sag(yc))} 0 0 0 ${r} ${ye}`;
  };
  const band = (y0: number, y1: number) => {
    const [l1, ye1, r1] = ends(y1);
    return `${arc(y0)} L${r1} ${ye1} A${f(hw(y1))} ${f(sag(y1))} 0 0 1 ${l1} ${ye1}Z`;
  };
  return { y, arc, band, half };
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
function carton(o: { b: Box; front: string; side?: string; frontFill: string; sideFill: string; topFill: string; gable?: (b: Box) => string; capFill?: string; straw?: boolean }) {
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
  const top = o.straw
    ? `<path d="M${x0 + dx * 0.25} ${yT - dy * 0.25}H${x1 + dx * 0.25}" stroke="#c9c9c4" stroke-width="1"/><ellipse cx="${x1 - 4}" cy="${yT - dy * 0.6}" rx="2.2" ry="1" fill="#d9d9d4" stroke="#9a9a94" stroke-width=".6"/>`
    : g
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

// ---------------------------------------------------------------- tahini (jars and squeeze bottles)

/** Fixed pseudo-random numbers (the same drawing every time). */
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** `n` small seeds (ovals) in the box, one path per colour so the drawing stays small; `keep` = only where it says yes. */
function grains(n: number, box: [number, number, number, number], len: number, wid: number, colors: string[], seed: number, keep?: (x: number, y: number) => boolean) {
  const [x, y, w, h] = box;
  const r = rng(seed);
  const d = colors.map(() => '');
  const f = (v: number) => +v.toFixed(2);
  for (let k = 0, made = 0; k < n * 5 && made < n; k++) {
    const cx = x + r() * w;
    const cy = y + r() * h;
    const t = r() * Math.PI;
    const c = Math.floor(r() * colors.length);
    if (keep && !keep(cx, cy)) continue;
    const dx = f(Math.cos(t) * len);
    const dy = f(Math.sin(t) * len);
    const a = `a${f(len / 2)} ${f(wid / 2)} ${Math.round((t * 180) / Math.PI)} 1 0`;
    d[c] += `M${f(cx - dx / 2)} ${f(cy - dy / 2)}${a} ${dx} ${dy}${a} ${f(-dx)} ${f(-dy)}z`;
    made++;
  }
  return d.map((p, i) => (p ? `<path d="${p}" fill="${colors[i]}"/>` : '')).join('');
}

/** A pack: base colour, its print clipped to it, side shading, the outline on top. */
function packBody(id: string, d: string, fill: string, print: string, a = 0.14, b = 0.22) {
  return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath>${shade(`${id}h`, a, b)}</defs>
  <path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${print}</g><path d="${d}" fill="url(#${id}h)"/>
  <path d="${d}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** A ridged screw cap seen a little from above (top ellipse, ridges down the side). */
function screwCap(cx: number, top: number, rx: number, h: number, c: { side: string; top: string; ridge: string }, ry = 3) {
  const x0 = cx - rx;
  const x1 = cx + rx;
  const yb = top + h;
  const side = `M${x0} ${top}V${yb}A${rx} ${ry} 0 0 0 ${x1} ${yb}V${top}Z`;
  const ridges: string[] = [];
  for (let x = x0 + 2; x < x1 - 1.4; x += 2.2) ridges.push(`M${x.toFixed(1)} ${top + 1.6}V${(yb + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2)) - 0.8).toFixed(1)}`);
  return `<path d="${side}" fill="${c.side}"/><path d="${ridges.join('')}" stroke="${c.ridge}" stroke-width=".7" opacity=".55"/>
  <path d="M${(x0 + rx * 0.3).toFixed(1)} ${top + 2}V${yb + ry * 0.7}" stroke="#fff" stroke-width="1.6" opacity=".35"/>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="${c.top}" stroke="${INK}" stroke-width="2"/>`;
}

/** Al Arz tahini 1 kg: white jar, red ridged cap; cream arch label with a blurred bowl: red ribbon "טחינת אל ארז", the Arabic name, a green cedar, "טחינה", sesame on a wooden spoon, red swoosh, green mark, "no preservatives" leaf tag, "no gluten" badge. */
function alArzTahini() {
  const jar = 'M37 15C29.6 16.4 26.5 22 26.5 31V114Q26.5 120.4 33 121.6Q64 125.6 95 121.6Q101.5 120.4 101.5 114V31C101.5 22 98.4 16.4 91 15Z';
  const label = 'M31 36Q31 24.6 64 24Q97 24.6 97 36V113Q97 118.6 91 119.6Q64 123.2 37 119.6Q31 118.6 31 113Z';
  const spoon = 'M35.6 101Q36.4 91.4 58 90.6Q75 90.2 80.2 94.4L91 87.4L92.6 89.6L82.4 97Q82.6 108.6 60 111.2Q37 112 35.6 101Z';
  const seeds = grains(250, [37, 91, 44, 20], 1.6, 0.85, ['#f0dcb0', '#d9b47c', '#b8895a', '#93683f', '#6e4b2e'], 7, (x, y) => ((x - 58.6) / 21.4) ** 2 + ((y - 100.6) / 9.4) ** 2 < 1);
  const print = `<defs>${grad('aal', [[0, '#f2e9d7'], [0.5, '#e8d6b6'], [1, '#ece1cc']], true)}</defs>
  <path d="${label}" fill="url(#aal)"/>
  <ellipse cx="62" cy="64" rx="29" ry="11" fill="#cfa36c" opacity=".4"/><ellipse cx="61" cy="62.4" rx="22" ry="7" fill="#f4e6cb" opacity=".85"/>
  <path d="M43 40.2H37.4L40 44.9L37.4 49.6H43Z" fill="#b51f25"/><path d="M85 40.2H90.6L88 44.9L90.6 49.6H85Z" fill="#b51f25"/>
  <path d="M41.7 45.6L43 47.6V45.6ZM86.3 45.6L85 47.6V45.6Z" fill="#7d1418"/>
  <path d="M41.7 35.6H86.3V45.6H41.7Z" fill="#d6252c"/><path d="M42.9 36.8H85.1V44.4H42.9Z" fill="none" stroke="#fff" stroke-width=".5"/>
  ${T(64, 43.5, 7.2, '#fff', 'טחינת אל ארז', 37, { weight: 900 })}
  ${T(64, 50.2, 3.8, '#3a2618', 'طحينة الأرز', 16, { weight: 700 })}
  <path d="M64 51L61.2 53.8H66.8ZM64 52.8L59.4 56.4H68.6ZM64 55L58 58.8H70ZM64 57.2L56.8 61H71.2Z" fill="#2f7d32"/>
  <path d="M64 51L66.8 53.8H64ZM64 52.8L68.6 56.4H64ZM64 55L70 58.8H64ZM64 57.2L71.2 61H64Z" fill="#1c5e22"/>
  <path d="M63.3 61H64.7V63.6H63.3Z" fill="#6d4a2b"/>
  ${T(64, 69.6, 7.4, '#33282a', 'טחינה', 16, { weight: 600 })}
  ${T(64, 73.6, 3.5, '#33282a', 'טחון באבני ריחיים', 30, { weight: 500 })}
  ${T(64, 77, 3.4, '#33282a', '100% שומשום טהור', 26, { weight: 500 })}
  <path d="M97 80C95.6 99 86 113 50 121.6H97Z" fill="#d93a33"/>
  <path d="${spoon}" fill="#c99a66" stroke="#a9784a" stroke-width="1.2" stroke-linejoin="round"/>
  ${seeds}
  ${greenMark(85.4, 93.8, 5.4)}
  <path d="M83.4 104.6Q86.6 100 91.8 100.8Q89.6 106.2 83.4 104.6Z" fill="#5aa13c"/><path d="M84.4 104.2L90.6 101.4" stroke="#2f7d22" stroke-width=".4"/>
  <path d="${rbox(69.6, 105.4, 22, 3.6, 1.8)}" fill="#d6ebb0" stroke="#4c8a2e" stroke-width=".4"/>
  ${T(80.6, 108, 2, '#2f6b22', 'טבעי ללא חומרים משמרים', 18.6, { weight: 700 })}
  <circle cx="38" cy="91.6" r="4.2" fill="#2b2b2b" stroke="#fff" stroke-width=".5"/>${T(38, 92.4, 1.7, '#fff', 'ללא גלוטן', 5.4, { weight: 700 })}
  ${T(56.4, 115.8, 2.8, '#4a3020', 'משקל נקי: 1 ק״ג', 17, { weight: 700 })}`;
  return `${packBody('aa', jar, '#f7f5f0', `${print}`)}
  <path d="${label}" fill="none" stroke="#000" stroke-opacity=".08" stroke-width=".6"/>
  <path d="M30.6 33Q33 23 42 19.4" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>
  ${screwCap(64, 7, 28, 8, { side: '#d42a2d', top: '#e8463f', ridge: '#8f1418' }, 3)}`;
}

/** Har Bracha tahini: tall red-capped jar with a waist, sesame-seed print all round; big orange-red outlined "טחינה / הר ברכה", "שומשום טהור" oval, vegan heart, green "טחינה שומרונית" ribbon, a plate of tahini, red saturated-fat label, red "stone-ground" lines. */
function harBrachaTahini() {
  const jar = 'M40 33.5C38 36 38 40 39.5 45Q41.5 52 41 58Q40 66 38 76V114Q38 120 44 121.6Q64 124.6 84 121.6Q90 120 90 114V76Q88 66 87 58Q86.5 52 88.5 45C90 40 90 36 88 33.5Z';
  const seeds = grains(320, [37, 32, 54, 92], 1.7, 0.95, ['#fbf6e6', '#f1e2bf', '#cfb27a', '#e2cc9a', '#b8975d'], 3);
  const out = (txt: string, y: number, size: number, w: number) =>
    `<g stroke="#7d1611" stroke-width="1.5" stroke-linejoin="round">${T(64.6, y + 0.5, size, '#7d1611', txt, w, { weight: 900 })}</g>${T(64.6, y + 0.5, size, '#fff', txt, w, { weight: 900 })}<g stroke="#fff" stroke-width=".6">${T(64, y, size, 'url(#hbg)', txt, w, { weight: 900 })}</g>${T(64, y, size, 'url(#hbg)', txt, w, { weight: 900 })}`;
  const peas = [[56, 99.6], [59, 101.6], [69, 101], [72, 99], [66, 103], [52.6, 97.4], [75, 96.6]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.05" fill="#e9c27d" stroke="#b98a45" stroke-width=".3"/>`)
    .join('');
  const print = `<defs>${grad('hbg', [[0, '#f8b335'], [0.55, '#ef6a24'], [1, '#d7301c']], true)}<radialGradient id="hbc" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#fbf7ea"/><stop offset="1" stop-color="#fbf7ea" stop-opacity="0"/></radialGradient></defs>
  <rect x="36" y="32" width="56" height="94" fill="#e2cfa4"/>${seeds}
  <ellipse cx="64" cy="76" rx="34" ry="34" fill="url(#hbc)"/>
  ${out('טחינה', 61.2, 12, 44)}${out('הר ברכה', 72, 8.4, 33)}
  <ellipse cx="65" cy="77.6" rx="13.5" ry="3.5" fill="#fff" stroke="#b9ad98" stroke-width=".4"/>${T(65, 78.8, 3.1, '#333', 'שומשום טהור', 14, { weight: 600 })}
  <path d="M84 75.6C82.4 73.2 79.6 74.6 80.4 77.4C81 79.6 84 81.6 84 81.6C84 81.6 87 79.6 87.6 77.4C88.4 74.6 85.6 73.2 84 75.6Z" fill="#d43f7a"/><path d="M81.4 74.8Q80.4 72.6 82.4 72.2Q82.6 74 81.4 74.8Z" fill="#5a9e2f"/>
  ${T(84, 77.8, 1.3, '#fff', 'VEGAN', 4.2, { weight: 900 })}${T(84, 79.4, 1.1, '#fff', 'FRIENDLY', 4.4, { weight: 900 })}
  <ellipse cx="62.6" cy="98" rx="21" ry="9" fill="#fdfbf5" stroke="#8a7a66" stroke-width=".5"/><ellipse cx="62.6" cy="98.6" rx="17" ry="6.6" fill="#f0e6cc"/>
  <path d="M50 97Q60 93.6 75 97.4" stroke="#fbf6e6" stroke-width="1.2" fill="none"/>
  ${peas}<circle cx="63.4" cy="96.2" r="2" fill="#4f8a2a"/><circle cx="62.4" cy="95.4" r="1" fill="#6aa83a"/>
  <path d="M56.6 96.6l1 .3M60 99.4l.8.4M68.4 98.2l.9-.2M65 100.6l.8.3" stroke="#d6743a" stroke-width=".8" stroke-linecap="round"/>
  <path d="M51 85.6L48.4 84.6L50 88L48.6 91L52.4 90.2Z" fill="#146b2c"/><path d="M78.2 85.6L80.8 84.6L79.2 88L80.6 91L76.8 90.2Z" fill="#146b2c"/>
  <path d="M51.6 84.4Q65 81.8 77.6 84.4V90Q65 87.4 51.6 90Z" fill="#1f8a3c"/>
  ${T(64.6, 88.4, 3, '#fff', 'טחינה שומרונית', 20, { weight: 800 })}
  ${redMark(85, 93.6, 5.6, 'sat')}
  <g stroke="#fff" stroke-width=".7">${T(66, 108.6, 3.3, '#d0281f', 'טחון באבני ריחיים', 28, { weight: 800 })}${T(64, 112.2, 3, '#d0281f', 'ששומר על הטעם האמיתי של הטחינה', 47, { weight: 800 })}</g>
  ${T(66, 108.6, 3.3, '#d0281f', 'טחון באבני ריחיים', 28, { weight: 800 })}${T(64, 112.2, 3, '#d0281f', 'ששומר על הטעם האמיתי של הטחינה', 47, { weight: 800 })}`;
  const cap = `<path d="M39.5 27.6H88.5V33.8Q64 37.4 39.5 33.8Z" fill="#c81e22" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M38 8V26Q38 29.4 41.4 29.8Q64 32.2 86.6 29.8Q90 29.4 90 26V8Z" fill="#e0262a"/>
  <path d="M44 11V26.6" stroke="#fff" stroke-width="2.4" opacity=".45" stroke-linecap="round"/><path d="M83.6 10V27" stroke="#9e1418" stroke-width="2" opacity=".5"/>
  <path d="M38 8V26Q38 29.4 41.4 29.8Q64 32.2 86.6 29.8Q90 29.4 90 26V8" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="64" cy="8" rx="26" ry="3.4" fill="#ef4a3f" stroke="${INK}" stroke-width="2"/>`;
  return `${packBody('hb', jar, '#ecdcb8', print)}${cap}`;
}

/** Achva raw tahini 350 g: white squeeze bottle widening to the bottom, green ridged cap; a dark green drop down the front with herbs and yellow flowers, the maroon dome logo, white "טחינה אחוה", light green "מרקם עדין" circle, three bullet lines. */
function achvaTahini() {
  const bottle = 'M54.5 20.5C54.5 30 43 44 43 64V114.5Q43 121.5 50 121.5H78Q85 121.5 85 114.5V64C85 44 73.5 30 73.5 20.5Z';
  const drop = 'M53 19H75C75 30 77 44 78.4 60C79.6 72 80.4 82 77.4 89C74.4 95.6 69.4 98.4 64.2 98.4C56.4 98.4 48.6 93.6 46.8 85.6C45.6 78.4 46.4 71 49.6 65C53.4 57.6 59.4 49.4 60.6 39.6C61.4 31.6 58.6 24 53 19Z';
  const r = rng(5);
  const leaves: string[] = [];
  const spots: [number, number][] = [[76, 26], [78.6, 32], [77, 38], [80.6, 42], [79, 48], [82.4, 52], [80.6, 58], [83.4, 64], [81, 70], [84, 76], [81.6, 82], [83, 88], [79.6, 93], [75, 97.4], [48.6, 86], [46.4, 80], [50.4, 92], [55, 96], [47.6, 94.6], [59, 99.6]];
  for (const [x, y] of spots) {
    const a = Math.round(r() * 360);
    leaves.push(`<ellipse cx="${x}" cy="${y}" rx="2.3" ry=".95" transform="rotate(${a} ${x} ${y})" fill="${r() < 0.5 ? '#6aab4b' : '#2f6b2a'}"/>`);
  }
  const flowers = [[78.4, 29], [81.6, 45.6], [79.6, 61], [84, 70.6], [80.4, 86], [76.6, 94.6], [49.4, 89], [53, 94]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.05" fill="#f4c62e"/><circle cx="${x}" cy="${y}" r=".4" fill="#d9921c"/>`)
    .join('');
  const print = `<path d="${drop}" fill="#3e7b37"/>
  <path d="M77.4 24Q80 50 82.6 92M47.6 84Q52 95 60 99.6" stroke="#4d7f3a" stroke-width=".45" fill="none"/>${leaves.join('')}${flowers}
  <path d="M50.4 98.6L55.6 101.6M51.4 100.8L54.6 100M53 102.4L52.4 99.8" stroke="#557a49" stroke-width=".45"/>
  <path d="M56 61.6Q56.2 58.6 61.2 58Q63.4 57.6 64 55.6Q64.6 57.6 66.8 58Q71.8 58.6 72 61.6Q71.8 64.6 66.8 65.2Q64.6 65.6 64 67.6Q63.4 65.6 61.2 65.2Q56.2 64.6 56 61.6Z" fill="#5e2417"/>
  ${T(64, 62.8, 3.9, '#fff', 'אחוה', 9.6, { weight: 900 })}${T(64, 64.6, 1.1, '#f2e3d6', 'נוסד 1929 בתל אביב', 8.6, { weight: 600 })}
  ${T(64, 84, 6.6, '#fff', 'טחינה', 24, { weight: 400 })}${T(64.4, 90.4, 7.4, '#fff', 'אחוה', 20, { weight: 900 })}
  <circle cx="52.4" cy="98" r="6.2" fill="#8cc63f"/>${T(52.4, 97.4, 2.7, '#fff', 'מרקם', 7, { weight: 800 })}${T(52.4, 100.4, 2.7, '#fff', 'עדין', 5.2, { weight: 800 })}
  ${T(66.2, 107.2, 2.5, '#5d9b33', 'טחינה גולמית', 12, { weight: 700 })}${T(66.4, 110.6, 2.9, '#3e7b37', '100% טבעי', 12.4, { weight: 900 })}${T(66.2, 113.9, 2.5, '#6b3a26', 'משומשום טהור', 13, { weight: 700 })}
  <circle cx="73.9" cy="106.4" r=".7" fill="#8cc63f"/><circle cx="74.2" cy="109.7" r=".7" fill="#3e7b37"/><circle cx="74.3" cy="113" r=".7" fill="#6b3a26"/>
  ${T(64, 118.2, 2.2, '#5a5a5a', 'משקל נקי: 350 גרם', 16, { weight: 600 })}`;
  const cap = `<path d="M54.6 15.4H73.4V20.8Q64 22.6 54.6 20.8Z" fill="#2f7d2c" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
  ${screwCap(64, 6, 11.6, 9.6, { side: '#3f9a3a', top: '#58b24f', ridge: '#1f5c1d' }, 2.4)}`;
  return `${packBody('av', bottle, '#fbfbf7', print, 0.1, 0.2)}<path d="M47 60Q47.6 48 53 37" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".6"/>${cap}`;
}

/** Baraka whole-sesame tahini 310 g: slim khaki squeeze bottle, cream cap; dark brown band with the ornament and "בארכה", black "טחינה גולמית מעודנת / משומשום מלא", short text lines, green "shake well" tag, asparagus with tahini, green mark. */
function barakaTahini() {
  const bottle = 'M54 16C53 26 46 36 45.5 50V114Q45.5 121 52 121H76Q82.5 121 82.5 114V50C82 36 75 26 74 16Z';
  const lines: [string, number][] = [['כל כך', 6], ['טעימה', 7], ['ובמרקם', 8.6], ['קטיפתי', 8.2], ['שאפשר', 8], ['לאכול', 6.8], ['אותה גם', 9.6], ['כך כמו', 8.2], ['שהיא!', 7]];
  const text = lines.map(([s, w], k) => T(63.6 - w / 2, 67.6 + k * 3.7, 3.3, '#2a2520', s, w, { weight: 600 })).join('');
  const spears = [[77, 60, 71.6, 121], [79.6, 52.6, 75.4, 121], [81.4, 64, 79, 121], [75, 76, 68.6, 121]]
    .map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#8db04a" stroke-width="2.6" stroke-linecap="round"/><path d="M${x1} ${y1}l.2 3.4" stroke="#56782c" stroke-width="2.8" stroke-linecap="round"/>`)
    .join('');
  const petals = Array.from({ length: 8 }, (_, k) => {
    const a = (k * Math.PI) / 4;
    return `<ellipse cx="${(64 + Math.cos(a) * 2.1).toFixed(2)}" cy="${(19.6 + Math.sin(a) * 2.1).toFixed(2)}" rx=".9" ry=".45" transform="rotate(${k * 45} ${(64 + Math.cos(a) * 2.1).toFixed(2)} ${(19.6 + Math.sin(a) * 2.1).toFixed(2)})" fill="#e9dfc5"/>`;
  }).join('');
  const print = `<defs>${grad('bkg', [[0, '#b39f62'], [0.45, '#c8b77f'], [1, '#ad9a5e']])}</defs>
  <rect x="44" y="14" width="40" height="110" fill="url(#bkg)"/>
  <path d="M44 14H84V31.2H44Z" fill="#3b2b22"/>
  <circle cx="64" cy="19.6" r="3" fill="none" stroke="#e9dfc5" stroke-width=".45"/>${petals}<circle cx="64" cy="19.6" r=".7" fill="#e9dfc5"/>
  ${T(64, 28.6, 5.6, '#efe6cc', 'בארכה', 16, { weight: 600 })}
  ${T(66.6, 41.4, 8.4, '#1e1a16', 'טחינה', 16.6, { weight: 900 })}${T(66.4, 49.4, 8.4, '#1e1a16', 'גולמית', 17.2, { weight: 900 })}${T(65.4, 57.4, 8.4, '#1e1a16', 'מעודנת', 19.4, { weight: 900 })}
  ${T(64.4, 62.4, 4, '#1e1a16', 'משומשום מלא', 21, { weight: 800 })}
  ${spears}<path d="M69.6 86Q72.6 82.4 76.4 84.6Q81 83.4 82.4 87.4Q80.8 92.4 75.6 91.6Q71 92.6 69.6 89Q68.2 88 69.6 86Z" fill="#f4f0e4"/>
  ${text}
  <g transform="rotate(-9 71.6 70)"><path d="${rbox(65, 66.4, 13.4, 7.2, 1.6)}" fill="#5cb85c"/>${T(71.6, 69.6, 2.5, '#fff', 'לנער היטב', 10, { weight: 800 })}${T(71.6, 72.4, 1.9, '#fff', 'לפני השימוש', 9.6, { weight: 700 })}</g>
  <circle cx="66.6" cy="65.8" r="1.8" fill="#5cb85c" stroke="#fff" stroke-width=".4"/><path d="M65.8 65.8l.6.7 1.2-1.4" stroke="#fff" stroke-width=".45" fill="none"/>
  ${greenMark(69.6, 104, 6.6)}
  ${T(53.6, 99.6, 2.4, '#2a2520', 'משקל נקי', 6.6, { weight: 700 })}${T(53.6, 102.6, 2.6, '#2a2520', '310 גרם', 6.6, { weight: 800 })}`;
  const cap = `<path d="M54 6V14.6Q64 17.8 74 14.6V6Z" fill="#f1ecdb"/><path d="M54 11.6Q64 14.4 74 11.6" stroke="#c9c1a6" stroke-width=".6" fill="none"/>
  <path d="M57.4 7.6V14.8" stroke="#fff" stroke-width="1.6" opacity=".7"/>
  <path d="M54 6V14.6Q64 17.8 74 14.6V6" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <ellipse cx="64" cy="6" rx="10" ry="2.2" fill="#f8f5ea" stroke="${INK}" stroke-width="1.8"/>`;
  return `${packBody('bk', bottle, '#c2b178', print, 0.12, 0.22)}${cap}`;
}

/** Shufersal raw tahini: white flip-top cap with the thumb notch; khaki top with a caramel blob ("טחינה" white script, sesame drop, "גולמית מעודנת"), red "שופרסל" tag, tahini pouring onto a heap of sesame on white. */
function shufersalTahini() {
  const bottle = 'M44.6 27.2Q42.4 28 42.2 31Q42 46 43.8 60Q44.6 70 41.4 90V114Q41.4 121 48.4 121.4H79.6Q86.6 121 86.6 114V90Q83.4 70 84.2 60Q86 46 85.8 31Q85.6 28 83.4 27.2Z';
  const blob = 'M47.4 44Q48.4 36 58 35.4Q66 34.6 74 35.2Q84.6 36 85 46Q85.6 56 82.4 62.4Q79.6 66.6 70 66.2Q58 66.4 51.4 64.4Q46.6 62.4 46.8 54Q46.8 48 47.4 44Z';
  const heap = (x: number, y: number) => y > 78 + 0.012 * (x - 56) ** 2 + Math.max(0, (x - 68) * 0.5) && y < 113 + Math.max(0, 6 - Math.abs(x - 60) * 0.3);
  const sesame = grains(330, [40, 74, 48, 46], 2.3, 1.2, ['#f3cf86', '#e5b25b', '#d09846', '#f8e2ac', '#b97f34'], 9, heap);
  const loose = grains(10, [44, 111, 40, 9], 2, 1.05, ['#e4b866', '#cf9a4e'], 4);
  const print = `<defs>${grad('shb', [[0, '#c9984c'], [1, '#ad7a33']], true)}${grad('shp', [[0, '#b98d58'], [0.6, '#c9a477'], [1, '#a37547']])}</defs>
  <rect x="40" y="26" width="48" height="98" fill="#f7f5f0"/>
  <path d="M40 26H88V66Q70 56 40 60Z" fill="#cfb672"/><path d="M40 26H88V34H40Z" fill="#d9c288" opacity=".6"/>
  <path d="${blob}" fill="url(#shb)"/>
  <path d="M68.2 35.8Q70 38.4 69.6 40.4Q69 42 67.6 41.6Q66.4 41 66.8 38.8Q67.2 37.2 68.2 35.8Z" fill="#fff"/>
  ${T(66.4, 51.2, 10.6, '#fff', 'טחינה', 27, { weight: 400 })}${T(66.4, 59.6, 4.4, '#fff', 'גולמית מעודנת', 27, { weight: 700 })}
  <path d="M58.4 29.6H71.6V34.4H58.4Z" fill="#d6213f"/>${T(65, 33.1, 3.3, '#fff', 'שופרסל', 10.2, { weight: 800 })}
  <path d="M40 96Q44 84 56 80.6Q66 79 74 82.6Q82 86 88 98V114Q64 118 40 114Z" fill="#e6bb6c"/>${sesame}${loose}
  <path d="M74.6 64V84" stroke="#b98d58" stroke-width="1.5"/>
  <path d="M60.6 87.6Q62 82.4 74 82.2Q84.4 82.4 85.6 86.4Q86.4 90.6 80.4 93Q79.4 97 77.6 99.6Q76.6 96.4 76.6 94Q66.8 95.6 62.4 92.8Q60 91 60.6 87.6Z" fill="url(#shp)"/>
  <path d="M64 86.4Q70 84.2 79 85" stroke="#e7cfa6" stroke-width=".8" fill="none" opacity=".8"/>`;
  const cap = `<path d="M44 7V25.4Q44 27.8 46.6 28.2Q64 30.4 81.4 28.2Q84 27.8 84 25.4V7Z" fill="#fbfbfa"/>
  <path d="M57.4 12.6H70.6Q70.4 19.6 64 19.6Q57.6 19.6 57.4 12.6Z" fill="#e6e5e1"/><path d="M57.4 12.6H70.6" stroke="#cfcdc6" stroke-width=".6"/>
  <path d="M44 21.6Q64 25 84 21.6" stroke="#e2e1dc" stroke-width=".8" fill="none"/><path d="M48 9V24" stroke="#fff" stroke-width="2" opacity=".9"/><path d="M80.6 9V25" stroke="#000" stroke-width="1.6" opacity=".06"/>
  <path d="M44 7V25.4Q44 27.8 46.6 28.2Q64 30.4 81.4 28.2Q84 27.8 84 25.4V7" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="64" cy="7" rx="20" ry="3.4" fill="#ffffff" stroke="${INK}" stroke-width="2"/>`;
  return `${packBody('sh', bottle, '#f7f5f0', print, 0.12, 0.2)}${cap}`;
}

// ---------------------------------------------------------------- silan (date syrup squeeze bottles)

/** A Medjool date from the side: a blunt oval with a gradient `fill`, soft crinkles along it (darker grooves, lighter glints), a shine. */
function dateFruit(x: number, y: number, rx: number, ry: number, a: number, fill: string, seed: number) {
  const r = rng(seed);
  const f = (v: number) => +v.toFixed(2);
  const k = 0.62;
  const body = `M${f(x - rx)} ${y}C${f(x - rx)} ${f(y - ry * k)} ${f(x - rx * k)} ${f(y - ry)} ${x} ${f(y - ry)}C${f(x + rx * k)} ${f(y - ry)} ${f(x + rx)} ${f(y - ry * k)} ${f(x + rx)} ${y}C${f(x + rx)} ${f(y + ry * k)} ${f(x + rx * k)} ${f(y + ry)} ${x} ${f(y + ry)}C${f(x - rx * k)} ${f(y + ry)} ${f(x - rx)} ${f(y + ry * k)} ${f(x - rx)} ${y}Z`;
  const line = (s: number, len: number) => {
    const half = Math.sqrt(Math.max(0, 1 - s * s)) * rx * len;
    const yy = y + s * ry;
    const x0 = x - half + (r() - 0.5) * rx * 0.2;
    const x1 = x + half + (r() - 0.5) * rx * 0.2;
    const xm = (x0 + x1) / 2;
    return `M${f(x0)} ${f(yy)}Q${f((x0 + xm) / 2)} ${f(yy + (r() - 0.5) * ry * 0.5)} ${f(xm)} ${f(yy + (r() - 0.5) * ry * 0.15)}T${f(x1)} ${f(yy + (r() - 0.5) * ry * 0.2)}`;
  };
  let dark = '';
  let light = '';
  for (let i = 0; i < 6; i++) dark += line(-0.62 + i * 0.25 + (r() - 0.5) * 0.08, 0.55 + r() * 0.3);
  for (let i = 0; i < 4; i++) light += line(-0.5 + i * 0.3 + (r() - 0.5) * 0.1, 0.3 + r() * 0.3);
  return `<g transform="rotate(${a} ${x} ${y})"><path d="${body}" fill="${fill}"/>
  <path d="${dark}" stroke="#000" stroke-opacity=".22" stroke-width=".5" fill="none" stroke-linecap="round"/>
  <path d="${light}" stroke="#fff" stroke-opacity=".26" stroke-width=".42" fill="none" stroke-linecap="round"/>
  <ellipse cx="${f(x - rx * 0.2)}" cy="${f(y - ry * 0.5)}" rx="${f(rx * 0.42)}" ry="${f(ry * 0.14)}" fill="#fff" opacity=".24"/>
  <path d="${body}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".4"/></g>`;
}

/** A small "vegan friendly" heart (pink, green leaf, white text lines), centre x/y, width w. */
const veganHeart = (x: number, y: number, w: number, fill: string) => {
  const s = w / 10;
  return `<g transform="translate(${x} ${y}) scale(${s.toFixed(3)})"><path d="M-2.6 -6.4Q-1.4 -9.6 1 -8.6Q-1 -8.4 -2.6 -6.4Z" fill="#5aa046"/>
  <path d="M0 -3.4C-1.6 -6.4 -5 -5.6 -5 -2.6C-5 0.6 -1.6 2.6 0 4.4C1.6 2.6 5 0.6 5 -2.6C5 -5.6 1.6 -6.4 0 -3.4Z" fill="${fill}"/>
  <path d="M-3 -1.4H3M-2.4 0.6H2.4" stroke="#fff" stroke-width=".9" stroke-dasharray="1 .5"/></g>`;
};

/** Yad Mordechai natural silan 630 g: dark flip cap, golden top, wooden arch label with the green shield logo, slanted dark-green box "סילאן טבעי / 100% תמר מג׳הול / ללא תוספת סוכר", the green mark (הסימון הירוק), a pile of dark dates. */
function yadMordechaiSilan() {
  const bottle = 'M45 24Q41.5 25 41.5 30V60C41.5 70 45.6 74 45.6 82C45.6 90 43 94 43 100V116Q43 122.6 49 122.8H79Q85 122.6 85 116V100C85 94 82.4 90 82.4 82C82.4 74 86.5 70 86.5 60V30Q86.5 25 83 24Z';
  const label = 'M47 52C47 45.6 54.6 42 64 42C73.4 42 81 45.6 81 52V62C81 70 79.6 74 79.6 82C79.6 90 81 94 81 100V119.4H47V100C47 94 48.4 90 48.4 82C48.4 74 47 70 47 62Z';
  const planks = [54.6, 62.2, 69.8, 77.4].map((x) => `M${x} 42V120`).join('');
  const print = `<defs>${grad('ymA', [[0, '#e88a10'], [0.45, '#f7c531'], [1, '#e39418']], true)}
  <radialGradient id="ymD" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#6a2a1c"/><stop offset=".55" stop-color="#3a160e"/><stop offset="1" stop-color="#1c0a07"/></radialGradient>
  <clipPath id="ymL"><path d="${label}"/></clipPath></defs>
  <rect x="38" y="20" width="52" height="106" fill="#2a1710"/><path d="M38 20H90V67Q64 64.4 38 67Z" fill="url(#ymA)"/>
  <path d="M44.2 30V62M84 31V60" stroke="#fff6cf" stroke-width="1.3" opacity=".5"/>
  <path d="${label}" fill="#dcc29c"/><g clip-path="url(#ymL)"><path d="${planks}" stroke="#b8956a" stroke-width=".5"/>
  <path d="M50.6 56Q51.2 74 50.8 96M58.4 50Q59 80 58.6 112M66 54Q66.4 70 66.1 84M73.6 49Q74.2 70 73.8 88M66 100Q66.4 108 66.2 118" stroke="#c9a77c" stroke-width=".35" fill="none"/></g>
  <path d="M53.2 45.4C56.4 43 60 42.1 64 42.1C68 42.1 71.6 43 74.8 45.4C74.8 49.4 69.6 52.8 64 54.8C58.4 52.8 53.2 49.4 53.2 45.4Z" fill="#1e5f37"/>
  ${T(64, 47.9, 3.4, '#fff', 'יד מרדכי', 14.2, { weight: 800 })}${T(64, 50, 1.4, '#fff', 'משנת', 4.4, { weight: 600 })}${T(64, 52.2, 2.1, '#fff', '1936', 5.6, { weight: 800 })}
  <path d="M52.7 62L81.4 58.2V91.5L52.7 95.3Z" fill="#14362c"/>
  ${T(66.2, 68, 6.6, '#fff', 'סילאן', 16.6, { weight: 500 })}${T(69.6, 74.8, 6.6, '#fff', 'טבעי', 13, { weight: 500 })}
  ${T(70, 80.6, 3.2, '#fff', '100% תמר', 13.3, { weight: 500 })}${T(71.6, 83.6, 3.2, '#fff', 'מג׳הול', 9, { weight: 500 })}
  ${T(74.5, 86.5, 2.4, '#fff', 'ללא', 3.8, { weight: 800 })}${T(73.6, 88.9, 2.4, '#fff', 'תוספת', 5.7, { weight: 800 })}${T(74.4, 91.2, 2.4, '#fff', 'סוכר', 4.1, { weight: 800 })}
  <path d="M67.7 93.5L81.4 91.6" stroke="#7cc24a" stroke-width=".45"/>
  ${veganHeart(54.6, 75.9, 4.8, '#d9577f')}
  ${dateFruit(59.5, 97.4, 8.6, 4.1, -20, 'url(#ymD)', 12)}${dateFruit(56.8, 103.4, 9.8, 4.1, 36, 'url(#ymD)', 11)}${dateFruit(73.4, 100.4, 9.6, 4.1, -50, 'url(#ymD)', 13)}
  <path d="M66.6 104.6Q67.4 102.6 69.6 103.2Q72.4 103.8 71.8 106.2Q71 108 68.4 107.6Q66 107 66.6 104.6Z" fill="#241009"/><path d="M68 104.2Q69.4 103.6 70.6 104.4" stroke="#fff" stroke-width=".35" opacity=".45" fill="none"/>
  <circle cx="59.8" cy="88.2" r="7.9" fill="#66ad43" stroke="#fff" stroke-width=".45"/>
  <circle cx="59.8" cy="88.2" r="4.1" fill="none" stroke="#fff" stroke-width=".55"/>
  <path d="M54.16 86.15A6 6 0 0 1 65.44 86.15M65.44 90.25A6 6 0 0 1 54.16 90.25" stroke="#fff" stroke-width=".7" stroke-dasharray=".9 .25 .5 .25 1.1 .25 .7 .55" fill="none"/>
  ${T(66, 116.2, 2.7, '#3a3a3a', '630 גרם', 9.8, { weight: 500 })}`;
  const cap = `<path d="M44 7V22.4Q44 25 47 25.4Q64 27 81 25.4Q84 25 84 22.4V7Z" fill="#17302a"/>
  <path d="M59 7.6Q64 12.4 69 7.6" fill="#0f231c"/><path d="M47.6 9V23" stroke="#fff" stroke-width="1.6" opacity=".16"/>
  <path d="M44 7V22.4Q44 25 47 25.4Q64 27 81 25.4Q84 25 84 22.4V7" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="64" cy="7" rx="20" ry="3" fill="#24443a" stroke="${INK}" stroke-width="2"/>`;
  return `${packBody('ym', bottle, '#2a1710', print, 0.12, 0.22)}${cap}`;
}

/** Kaliat Gat silan 840 g: plump squeeze bottle, white flip cap with silan drips; grey splashed sleeve with the red-arch logo, blue "made in Israel" badge and vegan heart; white box "סילאן 100% תמרים טבעי"; green lower half with two big dates and the white net weight; dark silan at the bottom. */
function kaliatGatSilan() {
  const bottle = 'M49.6 19.6V23.5C49 28 44.5 40 44.5 46C44.5 56 47 64 47 75C47 86 44.7 92 44.7 100V114Q44.7 123.5 52 123.5H76Q83.3 123.5 83.3 114V100C83.3 92 81 86 81 75C81 64 83.5 56 83.5 46C83.5 40 79 28 78.4 23.5V19.6Z';
  const print = `<defs><radialGradient id="kgD" cx=".42" cy=".36" r=".72"><stop offset="0" stop-color="#b0705a"/><stop offset=".55" stop-color="#7c3f2b"/><stop offset="1" stop-color="#4c2116"/></radialGradient></defs>
  <rect x="38" y="16" width="52" height="112" fill="#bcbcb6"/>
  <path d="M38 16H90V23.4L38 26.2Z" fill="#4d2a26"/>
  <path d="M38 26.2L90 23.4" stroke="#000" stroke-width=".3" opacity=".25"/>
  <path d="M44 34Q50 30 54 36Q57 41 52 44Q46 46 44 40Z" fill="#d6d6d0"/><path d="M60 39Q68 36 76 40Q82 44 80 52Q72 50 66 46Q60 44 60 39Z" fill="#a4a49e"/>
  <path d="M70 28Q76 26 82 30L84 36Q78 34 72 33Z" fill="#d2d2cc"/><path d="M47 52Q54 50 58 55Q54 58 48 57Z" fill="#a9a9a3"/>
  <path d="M38 63Q64 60 90 61.4V128H38Z" fill="#3f7e3b"/>
  <path d="M38 63Q64 60 90 61.4" stroke="#2b5c2a" stroke-width=".4" fill="none"/>
  <path d="M57.9 29.6A5.5 5.2 0 0 1 68.9 29.6Z" fill="#e2231a" stroke="#1b1b1b" stroke-width=".5"/>
  <path d="M59.3 29.6A4.1 3.8 0 0 1 67.5 29.6Z" fill="#f9d71c"/>
  <path d="M60.6 29.6Q60.4 27.4 62 26.6Q61.8 28 62.8 28.4Q63 26.6 64.2 25.8Q64 27.6 65.2 28.2Q65.8 27.2 66.6 27.2Q66.4 28.6 66.4 29.6Z" fill="#f05a1a"/>
  <path d="M55.9 29.5H71.4L70.9 34.4H56.4Z" fill="#f9d71c" stroke="#1b1b1b" stroke-width=".55" stroke-linejoin="round"/>
  ${T(66.1, 33.6, 4.2, '#1b1b1b', 'קליית', 9.6, { weight: 900 })}${T(58.9, 33.6, 4.2, '#e2231a', 'גת', 3.8, { weight: 900 })}
  ${T(64.2, 36.8, 1.7, '#222', 'רק טוב יצא לך מזה', 10.7, { weight: 600 })}
  ${veganHeart(78.6, 41.4, 5, '#e7a3b8')}
  <path d="M47 47.5H80.2V78H47Z" fill="#fbfbf9" stroke="#9fa39c" stroke-width=".35"/>
  ${T(63.4, 54.1, 5.6, '#2d6a32', 'סילאן', 15, { weight: 900 })}${T(63.2, 61.5, 6.4, '#2d6a32', '100% תמרים', 29.4, { weight: 900 })}${T(63.9, 66.6, 5.4, '#2d6a32', 'טבעי', 10.2, { weight: 900 })}
  ${T(63.3, 71.9, 3.3, '#2d6a32', 'Silan 100% Dates', 21.5, { weight: 500 })}${T(63.3, 76.2, 3.3, '#2d6a32', 'Natural', 12, { weight: 500 })}
  <circle cx="50.5" cy="45.8" r="5.5" fill="#2e3f8f"/>
  <path d="M47.6 44.6Q50.5 39.6 53.4 44.6H52.2Q50.5 41.8 48.8 44.6Z" fill="#fff"/>
  <g transform="rotate(-12 50.5 47.6)">${T(50.6, 46.9, 1.6, '#fff', 'מיוצר', 5, { weight: 800 })}${T(50.4, 49, 1.6, '#fff', 'בישראל', 6.2, { weight: 800 })}</g>
  ${dateFruit(56.4, 97.7, 7.6, 5, -12, 'url(#kgD)', 21)}${dateFruit(67.5, 92, 11.4, 5.6, 36, 'url(#kgD)', 22)}
  <circle cx="47.6" cy="100.3" r="2.1" fill="none" stroke="#fff" stroke-width=".35" opacity=".8"/><path d="M46.4 100H48.8M46.6 101H48.6" stroke="#fff" stroke-width=".3" stroke-dasharray=".6 .3" opacity=".8"/>
  ${T(65, 112.4, 2.9, '#fff', 'משקל נקי: 840 גרם', 22, { weight: 800 })}${T(65.2, 115.2, 2.1, '#fff', 'Net weight: 840 gr / 29.6oz.', 21.7, { weight: 500 })}
  <path d="M38 117Q64 116 90 116.4V128H38Z" fill="#5a2a20"/>`;
  const cap = `<defs>${grad('kgC', [[0, '#cfcfc9'], [0.18, '#f4f4f1'], [0.5, '#ffffff'], [0.85, '#ecece7'], [1, '#c6c6c0']])}</defs>
  <path d="M49.6 19.6V9.6Q49.6 7.2 52 6.6Q64 4.2 76 6.6Q78.4 7.2 78.4 9.6V19.6Z" fill="url(#kgC)"/>
  <path d="M50.2 9.4Q50.6 7.4 52.4 7Q64 4.8 75.6 7Q77.4 7.4 77.8 9.4Q64 12 50.2 9.4Z" fill="#e6e6e0"/>
  <path d="M49.8 10.4Q64 12.8 78.2 10.4" stroke="#c9c9c3" stroke-width=".5" fill="none"/><path d="M53 11L54 10.2L55 11.2M60 11.6L61.2 10.8L62 11.8M67 11.7L68 10.9L69.2 11.6" stroke="#bdbdb6" stroke-width=".4" fill="none"/>
  <path d="M53.6 11.4V18.8" stroke="#fff" stroke-width="1.4"/>
  <path d="M50.6 10.8Q51.4 13 51 16.4Q50.8 18.6 51.2 19.6" stroke="#b9742e" stroke-width=".7" fill="none" stroke-linecap="round"/>
  <circle cx="73" cy="11.6" r=".45" fill="#b9742e"/><circle cx="74.8" cy="12.8" r=".35" fill="#b9742e"/><circle cx="72" cy="13.9" r=".3" fill="#b9742e"/><circle cx="75.6" cy="15.2" r=".3" fill="#b9742e"/>
  <path d="M49.6 19.6V9.6Q49.6 7.2 52 6.6Q64 4.2 76 6.6Q78.4 7.2 78.4 9.6V19.6" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>`;
  return `${packBody('kg', bottle, '#bcbcb6', print, 0.12, 0.22)}${cap}`;
}

// ---------------------------------------------------------------- hummus (round tubs with clear lids)

/** A chickpea: round with a little beak, golden-orange with a crease and a shine. */
const chickpea = (x: number, y: number, r: number) => {
  const f = (v: number) => +v.toFixed(2);
  return `<path d="M${f(x + r * 0.3)} ${f(y - r * 0.95)}Q${f(x + r * 1.05)} ${f(y - r * 1.35)} ${f(x + r * 0.98)} ${f(y - r * 0.3)}Z" fill="#e8952f"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="#f2a641"/><path d="M${f(x - r * 0.15)} ${f(y - r * 0.95)}Q${f(x + r * 0.1)} ${f(y - r * 0.15)} ${f(x + r * 0.75)} ${f(y - r * 0.05)}" stroke="#c9741e" stroke-width="${f(r * 0.12)}" fill="none" stroke-linecap="round"/>
  <circle cx="${f(x - r * 0.38)}" cy="${f(y + r * 0.1)}" r="${f(r * 0.32)}" fill="#fff" opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#b0611a" stroke-width=".4" opacity=".6"/>`;
};

/** The hummus surface seen through a clear lid (top-down, around 0,0). */
const hummusTop = (c: string, line: string) =>
  `<circle r="56" fill="${c}"/><path d="M-34 -6Q-14 -26 14 -16Q34 -6 24 12Q8 26 -16 16Q-30 8 -22 -4M-10 -2Q2 -12 10 -2Q12 6 0 6" stroke="${line}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M30 -30Q44 -18 40 0M-44 20Q-30 34 -8 36" stroke="${line}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/><ellipse cx="-20" cy="-30" rx="18" ry="6" fill="#fff" opacity=".35"/>`;

/** Tzabar restaurant hummus 700 g: big clear tub, maroon band "חומוס מסעדה 700 גרם" (white worn letters), chickpeas, green "צבר" tag. */
function tzabarHummus() {
  const M = '#8c2b36';
  const body = `<rect x="0" y="20" width="128" height="100" fill="#efe1bf"/>
  <path d="M8 40Q30 36.4 52 39Q80 42 120 38M8 104.6Q40 101 70 103.6Q96 106 120 102" stroke="#e0ca98" stroke-width="1.4" fill="none"/>
  <path d="${rbox(16, 46, 96, 54, 4)}" fill="${M}"/>
  ${T(56.9, 63.1, 17.5, '#fbf3ea', 'חומוס', 44.2, { weight: 900 })}${T(57.4, 78.5, 16, '#fbf3ea', 'מסעדה', 44, { weight: 900 })}
  ${T(66, 97.2, 19.8, '#fbf3ea', '700', 25.9, { weight: 900 })}${T(44.7, 96.1, 10, '#fbf3ea', 'גרם', 13.2, { weight: 900 })}
  ${grains(160, [34, 49, 46, 49], 1.4, 0.8, [M], 31)}
  ${chickpea(24.4, 67.6, 5)}${chickpea(21.2, 91.2, 5.6)}${chickpea(30.8, 91.6, 6)}
  <path d="${rbox(81.2, 52.6, 40, 34.7, 3)}" fill="#3ea35f"/>
  ${T(101, 75.3, 16, '#fff', 'צבר', 26.5, { weight: 900 })}
  <path d="M93.6 81.8Q95.4 79.8 97.4 81.6T101.4 81.4T105.4 81.6T110.4 81.2" stroke="#fff" stroke-width=".55" fill="none"/>`;
  return roundTub({ body, lid: hummusTop('#ead6a3', '#d6bb82'), geo: { lidY: 27, rx: 56, ry: 16, band: 6, botY: 110, brx: 48, bry: 11 } });
}

/** Shamir Abu Gosh hummus 200 g: low clear tub full of pale hummus, black print "חומוס אבו גוש / רכיבים איכותיים בלבד", round "סדרת גורמה" stamp, Shamir logo, vegan heart. */
function shamirHummus() {
  const K = '#1d1d1b';
  const body = `<path d="M0 76Q18 72 36 75Q58 79 80 74.6Q100 71 128 75V120H0Z" fill="#f1e3ad"/>
  <path d="M0 76Q18 72 36 75Q58 79 80 74.6Q100 71 128 75" stroke="#e3cf8c" stroke-width="1" fill="none"/>
  <path d="M14 62Q20 56 28 60Q32 66 24 68Q16 69 14 62ZM84 58Q92 54 98 58Q100 64 92 64Q86 64 84 58ZM40 56Q46 53 50 56Q50 60 45 60Q40 60 40 56Z" fill="#f0e2ae" opacity=".75"/>
  <path d="M20 52Q22 64 20 74M110 52Q112 62 110 70" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>
  ${T(65.4, 72, 10.4, K, 'חומוס', 30.3, { weight: 700 })}${T(66.3, 81.2, 11.2, K, 'אבו גוש', 40.2, { weight: 700 })}
  ${T(68.6, 90.5, 4.4, K, 'רכיבים איכותיים בלבד', 42.2, { weight: 600 })}
  <circle cx="104" cy="70.6" r="8" fill="none" stroke="#333" stroke-width=".55" stroke-dasharray=".35 .55"/>
  <circle cx="104" cy="70.6" r="6.6" fill="none" stroke="#333" stroke-width=".6"/>
  ${T(104, 67.8, 2, '#333', 'סדרת', 4.6, { weight: 700 })}${T(104, 73, 4, '#333', 'גורמה', 9.4, { weight: 800 })}
  <ellipse cx="30" cy="71.4" rx="4.2" ry="2.4" fill="#f2c12e"/><path d="M25.8 71.4Q26.4 76 30 76.4Q33.6 76 34.2 71.4Z" fill="#7ab648"/><path d="M26.6 71.6Q30 69.6 33.4 71.6" stroke="#e8502f" stroke-width=".8" fill="none"/>
  ${T(30, 79.8, 3, '#4f9a37', 'שמיר', 7, { weight: 800 })}${T(30, 82, 1.3, '#444', 'בית של טעמים', 8, { weight: 500 })}
  ${stamp(30.6, 87, 6.6, 4.2, '#333')}
  ${veganHeart(39.8, 88, 4.4, '#e7a3b8')}`;
  return roundTub({ body, lid: hummusTop('#efdfa6', '#dcc683'), geo: { lidY: 42, rx: 56, ry: 16, band: 5, botY: 96, brx: 50, bry: 12 } });
}

// ---------------------------------------------------------------- peanut butter (jars and a tub)

/** A peanut in its shell around 0,0 along the x axis: two lobes and a waist, the net of ridges on the shell, a shine (no `fill` = taken from a <use>). */
function podShape(len: number, wid: number, line: string, fill?: string) {
  const f = (v: number) => +v.toFixed(2);
  const L = len / 2;
  const W = wid / 2;
  const d = `M${f(-L)} 0C${f(-L)} ${f(-W * 1.1)} ${f(-L * 0.16)} ${f(-W * 1.2)} 0 ${f(-W * 0.72)}C${f(L * 0.16)} ${f(-W * 1.16)} ${f(L)} ${f(-W)} ${f(L)} 0C${f(L)} ${f(W)} ${f(L * 0.16)} ${f(W * 1.16)} 0 ${f(W * 0.72)}C${f(-L * 0.16)} ${f(W * 1.2)} ${f(-L)} ${f(W * 1.1)} ${f(-L)} 0Z`;
  const net = `M${f(-L * 0.86)} ${f(-W * 0.3)}Q${f(-L * 0.5)} ${f(-W * 0.62)} ${f(-L * 0.14)} ${f(-W * 0.36)}M${f(-L * 0.9)} ${f(W * 0.24)}Q${f(-L * 0.5)} ${f(W * 0.5)} ${f(-L * 0.1)} ${f(W * 0.3)}M${f(L * 0.12)} ${f(-W * 0.3)}Q${f(L * 0.5)} ${f(-W * 0.6)} ${f(L * 0.88)} ${f(-W * 0.26)}M${f(L * 0.1)} ${f(W * 0.3)}Q${f(L * 0.5)} ${f(W * 0.55)} ${f(L * 0.9)} ${f(W * 0.22)}`;
  return `<path d="${d}"${fill ? ` fill="${fill}"` : ''} stroke="${line}" stroke-width="${f(wid * 0.06)}"/><path d="${net}" stroke="${line}" stroke-width="${f(wid * 0.05)}" fill="none" opacity=".7" stroke-dasharray="${f(wid * 0.12)} ${f(wid * 0.08)}"/><ellipse cx="${f(-L * 0.45)}" cy="${f(-W * 0.4)}" rx="${f(L * 0.22)}" ry="${f(W * 0.22)}" fill="#fff" opacity=".28"/>`;
}

/** A peanut in its shell at x,y lying along `a` degrees. */
const peanutPod = (x: number, y: number, len: number, wid: number, a: number, fill = '#d9a868', line = '#a8743d') =>
  `<g transform="translate(${x} ${y}) rotate(${a})">${podShape(len, wid, line, fill)}</g>`;

/** A shelled peanut (`split` = one half, its pale flat inside up). */
function kernel(x: number, y: number, rx: number, ry: number, a: number, split = false) {
  const f = (v: number) => +v.toFixed(2);
  const mark = split
    ? `<path d="M${f(rx * 0.6)} ${f(-ry * 0.3)}Q${f(rx * 0.86)} 0 ${f(rx * 0.6)} ${f(ry * 0.3)}" stroke="#d8ab6c" stroke-width="${f(ry * 0.14)}" fill="none"/>`
    : `<path d="M${f(-rx * 0.6)} ${f(-ry * 0.2)}Q0 ${f(-ry * 0.56)} ${f(rx * 0.6)} ${f(-ry * 0.2)}" stroke="#f6d6a2" stroke-width="${f(ry * 0.2)}" fill="none" opacity=".75" stroke-linecap="round"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="${rx}" ry="${ry}" fill="${split ? '#f5e3bf' : '#e3ad6c'}" stroke="${split ? '#cf9e5c' : '#a4672f'}" stroke-width="${f(ry * 0.12)}"/>${mark}</g>`;
}

/** Skippy classic 454 g: tall clear jar of peanut butter, ridged sky-blue cap; blue label with soft rays, red "חמאת בוטנים" edged in yellow, the white panel with a yellow edge and the big red SKIPPY, blue "קלאסית" ribbon, "מקור לחלבון" peanut badge, peanuts and a swirl of peanut butter. */
function skippyPb() {
  const jar = 'M38.6 26Q36.2 28 36.2 33Q36.2 37.6 37.4 39.6V103.6Q36.2 105.6 36.2 110V117Q36.2 122.6 42 123.2Q64 124.8 86 123.2Q91.8 122.6 91.8 117V110Q91.8 105.6 90.6 103.6V39.6Q91.8 37.6 91.8 33Q91.8 28 89.4 26Z';
  const rays = Array.from({ length: 12 }, (_, k) => {
    const p = (a: number) => `${(62 + Math.cos(a) * 90).toFixed(1)} ${(72 + Math.sin(a) * 90).toFixed(1)}`;
    return `M62 72L${p((k * Math.PI) / 6)}L${p((k * Math.PI) / 6 + Math.PI / 12)}Z`;
  }).join('');
  const edged = (x: number, y: number, size: number, txt: string, w: number, fill: string, edge: string, sw: number) =>
    `<g stroke="${edge}" stroke-width="${sw}" stroke-linejoin="round">${T(x, y, size, edge, txt, w, { weight: 900 })}</g>${T(x, y, size, fill, txt, w, { weight: 900 })}`;
  const print = `<defs>${grad('skp', [[0, '#b5773b'], [0.3, '#d8a466'], [0.62, '#cf9252'], [1, '#a5662e']])}<clipPath id="skl"><path d="M36 39.6H92V103.6H36Z"/></clipPath></defs>
  <rect x="30" y="20" width="68" height="110" fill="url(#skp)"/>
  <path d="M41.4 31Q46 28.4 55 28.6M78 29Q84.6 29.4 87.4 32.4M41 112Q45 109.2 52.6 109" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".75"/>
  <path d="M36 39.6H92V103.6H36Z" fill="#4aaee2"/><g clip-path="url(#skl)"><path d="${rays}" fill="#2f8fd2" opacity=".42"/></g>
  <path d="M36 39.6H92M36 103.6H92" stroke="#2a7fbf" stroke-width=".8"/>
  ${T(82.2, 47.2, 1.9, '#163a73', '*גודל חדש! 454 גרם', 14, { weight: 700 })}${T(83, 49.8, 1.9, '#163a73', 'במקום 462 גרם', 11.4, { weight: 700 })}
  <g transform="rotate(-18 56 50)">${edged(56, 53, 8.4, 'חמאת בוטנים', 36, '#e2252b', '#ffd61f', 2.2)}</g>
  <path d="M35 61.6L84.4 52.6Q86.6 52.2 86.8 54.6L87.2 75.4L35 95Z" fill="#fffdf4" stroke="#f6cd1c" stroke-width="1.5" stroke-linejoin="round"/>
  <g transform="rotate(-10 61 72)">${edged(61, 79, 19, 'SKIPPY', 46, '#e3262b', '#8f1016', 2.4)}</g>
  ${T(86.6, 63, 3, '#e3262b', '®', 2.6)}
  <path d="M35 94Q44 88.6 54 91.4Q63 94 64.6 100.4Q65.4 103.6 60 103.6H35Z" fill="#c4863f"/>
  <path d="M35 98.6Q41 93.4 50 94.6Q57.4 95.8 59.6 100" stroke="#e2b277" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <path d="M44 99.4Q49.6 97.6 53.6 99.6Q55.6 101.6 52.4 102.6" stroke="#8f5426" stroke-width="1" fill="none" stroke-linecap="round"/>
  <g transform="rotate(-15 60 86)"><path d="M41.4 82.4H47V89.6H41.4L43.4 86Z" fill="#165a9e"/><path d="${rbox(44, 81.6, 32, 8.8, 1)}" fill="#1f74c4" stroke="#fff" stroke-width=".8"/>${T(60, 88.6, 7, '#fff', 'קלאסית', 20, { weight: 800 })}</g>
  ${peanutPod(83.4, 97.6, 16, 6.8, 24)}${peanutPod(70.4, 100.8, 14, 6.2, -6)}${kernel(79.4, 102, 4.4, 2.8, 16, true)}${kernel(88.8, 89.4, 3.6, 2.4, -50)}${kernel(64.6, 96.4, 3.4, 2.2, 30)}
  <circle cx="78.6" cy="81.8" r="7.6" fill="#fff" stroke="#1f74c4" stroke-width="1.2"/><circle cx="78.6" cy="81.8" r="5" fill="#eaf5fc"/>
  ${T(78.6, 77.4, 1.9, '#1f74c4', 'מקור', 5, { weight: 800 })}${T(78.6, 87.6, 1.9, '#1f74c4', 'לחלבון', 6.4, { weight: 800 })}
  ${peanutPod(78.6, 82, 7.4, 3.4, -18)}`;
  return `${packBody('skj', jar, '#c98f55', print, 0.16, 0.26)}${screwCap(64, 6, 26.4, 20.4, { side: '#1b98d6', top: '#53bdec', ridge: '#0a6aa6' }, 3.4)}`;
}

/** B&D natural peanut butter 350 g: squat tub with a deep green lid; green top band "חמאת בוטנים טבעית / Natural Peanut Butter", golden print with peanuts, the green-and-gold B&D oval, green mark, kashrut stamp. */
function bdPb() {
  const body = 'M23 32L29.5 114.4A34.5 7 0 0 0 98.5 114.4L105 32Z';
  const print = `<defs>${grad('bdg', [[0, '#d38a2c'], [0.35, '#efbd66'], [0.65, '#eab35a'], [1, '#c97f26']])}</defs>
  <rect x="18" y="26" width="92" height="98" fill="url(#bdg)"/>
  <ellipse cx="66" cy="102" rx="30" ry="14" fill="#c27a2c" opacity=".35"/>
  <path d="M10 20H118V58H104A40 8.2 0 0 1 24 58H10Z" fill="#1e9150"/>
  <path d="M24 58.3A40 8.2 0 0 0 104 58.3" stroke="#fff" stroke-width="1.1" fill="none"/>
  ${T(64, 54, 8, '#fff', 'חמאת בוטנים טבעית', 70, { weight: 900 })}
  <g font-style="italic">${T(64, 62.6, 4.2, '#fff', 'Natural Peanut Butter', 42, { weight: 800 })}</g>
  ${peanutPod(51.4, 95, 15, 7.4, -34, '#d7a45e', '#9b6630')}${peanutPod(91, 96, 13, 6.4, 64, '#d7a45e', '#9b6630')}
  ${kernel(56, 103.4, 7, 5.8, 10)}${kernel(79.6, 99.8, 6.6, 5.6, -20)}${kernel(70.6, 113.2, 11, 4.4, -12, true)}${kernel(66.4, 106, 3.6, 3, 40)}
  ${greenMark(39.6, 94, 8.2)}
  <ellipse cx="62.9" cy="78.6" rx="19.6" ry="8.8" fill="#1d8a4a" stroke="#e3b448" stroke-width="1.3"/><ellipse cx="62.9" cy="78.6" rx="17.6" ry="7.2" fill="none" stroke="#fff" stroke-width=".4" opacity=".7"/>
  ${T(62.9, 82.2, 10.6, '#fff', 'B&amp;D', 24, { weight: 700, font: "Georgia, 'Times New Roman', 'Liberation Serif', serif" })}
  ${T(62.9, 85.6, 1.7, '#f3d27a', 'סמל של איכות', 10, { weight: 700 })}
  ${stamp(90, 80.6, 7, 5, '#3a2a1a')}
  <path d="M86.2 86.4H95.2M86.8 88.6H94.8M87.8 90.8H95" stroke="#c8202a" stroke-width=".8" stroke-dasharray="2 .6" opacity=".85"/>
  <path d="M48 116.4H82M52 118.8H78" stroke="#5a3a1a" stroke-width=".7" stroke-dasharray="2.4 .8" opacity=".55"/>`;
  const lid = `<defs>${grad('bdl', [[0, '#106533'], [0.3, '#2aa660'], [0.7, '#1f914f'], [1, '#0d5a2c']])}</defs>
  <path d="M10.4 17A53.6 9.2 0 0 0 117.6 17V33A53.6 9.2 0 0 1 10.4 33Z" fill="url(#bdl)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M11 21.6A53 9.2 0 0 0 117 21.6" stroke="#0e5a2c" stroke-width="1" fill="none" opacity=".8"/>
  <path d="M11.4 23A52.6 9.2 0 0 0 116.6 23" stroke="#6fd09a" stroke-width=".9" fill="none" opacity=".6"/>
  <path d="M16 31.6Q20 36 30 38.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".35"/>
  <ellipse cx="64" cy="17" rx="53.6" ry="9.2" fill="#22995a" stroke="${INK}" stroke-width="2.2"/>
  <ellipse cx="64" cy="17.6" rx="45" ry="6.6" fill="#17773f"/><ellipse cx="64" cy="18.2" rx="40" ry="5.2" fill="#1c8648"/>
  <path d="M22 13.6Q40 8.6 64 8.8" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".55"/>`;
  return `${packBody('bdt', body, '#ecb45e', print, 0.16, 0.24)}${lid}`;
}

/** Shkedei Tavor peanut butter 1 kg: wide clear jar, peanut butter showing at the shoulders, light brown cap; a label of peanuts in their shells, the maroon panel (white winged logo "שקד תבור", "חמאת בוטנים / Peanut butter / אגוזי אדמה"), dark banner "סדרת רכיב אחד בלבד!", pink flowers, green mark, lime "סדרת מהדרין" disc, kashrut stamp, vegan heart, "1 ק״ג". */
function tavorPb() {
  const jar = 'M30.4 21.4Q24.4 23.6 23.2 29.6Q22.6 33 22.8 37V114Q22.8 121.8 30 122.6Q64 125 98 122.6Q105.2 121.8 105.2 114V37Q105.4 33 104.8 29.6Q103.6 23.6 97.6 21.4Z';
  const r = rng(11);
  const pods: string[] = [];
  // A pile of peanuts in their shells: a jittered grid, none fully under the panel.
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 11; col++) {
      const x = 20 + col * 8.6 + (row % 2) * 4.3 + (r() - 0.5) * 3;
      const y = 39 + row * 5.8 + (r() - 0.5) * 2.4;
      const a = Math.round(r() * 180);
      const big = r();
      if (x > 42.4 && x < 85.6 && y > 52 && y < 94) continue;
      // One pod drawn once (#stpd), placed many times: keeps the picture small.
      pods.push(`<use href="#stpd" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a}) scale(${(0.89 + big * 0.22).toFixed(2)})" fill="${big < 0.5 ? '#e2b985' : '#d6a86c'}"/>`);
    }
  }
  const flower = (x: number, y: number) =>
    `<path d="M${x - 3.6} ${y + 1.2}Q${x} ${y + 3} ${x + 3.6} ${y + 1.2}" stroke="#5a2a1a" stroke-width=".7" fill="none"/>${[0, 72, 144, 216, 288]
      .map((a) => `<ellipse cx="${x}" cy="${y - 1.5}" rx=".95" ry="1.5" transform="rotate(${a} ${x} ${y})" fill="#f3a3bd"/>`)
      .join('')}<circle cx="${x}" cy="${y}" r=".7" fill="#e7c35a"/><ellipse cx="${x + 2.2}" cy="${y + 2.4}" rx="1.3" ry=".6" transform="rotate(30 ${x + 2.2} ${y + 2.4})" fill="#6aa84f"/>`;
  const W = '#f4efe6';
  const emblem = `<g transform="translate(65.3 55.9)"><ellipse rx="1.5" ry="4" transform="rotate(-36)" fill="${W}"/><ellipse rx="1.5" ry="4" transform="rotate(36)" fill="${W}"/>
  <path d="M-2.2 -2.4L1.6 2.6M2.2 -2.4L-1.6 2.6" stroke="#8b2a24" stroke-width=".35"/>
  <circle cx="-3" cy="-3.6" r=".9" fill="${W}"/><circle cx="-3.9" cy="-2.8" r=".7" fill="${W}"/><circle cx="3" cy="-3.6" r=".9" fill="${W}"/><circle cx="3.9" cy="-2.8" r=".7" fill="${W}"/>
  <path d="M-1.6 3.4L-2.8 4.2M1.6 3.4L2.8 4.2" stroke="${W}" stroke-width=".7" stroke-linecap="round"/></g>`;
  const print = `<defs>${grad('stp', [[0, '#a7703c'], [0.3, '#cb9a62'], [0.66, '#c38e57'], [1, '#9c6634']])}${grad('stm', [[0, '#7e231e'], [0.5, '#94302a'], [1, '#7a211c']])}<g id="stpd">${podShape(11.9, 5.4, '#8a5a30')}</g></defs>
  <rect x="20" y="18" width="88" height="108" fill="url(#stp)"/>
  <path d="M30 27Q40 23.4 54 23.4M76 23.6Q90 24 98 28.4M28 116.6Q34 112.6 46 112.4" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>
  <path d="M20 40.6H108V108.4H20Z" fill="#5e391c"/>${pods.join('')}
  <path d="M20 40.6H108M20 108.4H108" stroke="#7a4b24" stroke-width=".8"/>
  <path d="M20 42H26.4V100H20Z" fill="#f6f1e6"/><path d="M21.6 47V96M23.4 46V97M25 47V95" stroke="#7a2a22" stroke-width=".7" stroke-dasharray="2.2 .8" opacity=".55"/>
  <path d="${rbox(38.2, 47.9, 51.6, 45.4, 1.6)}" fill="url(#stm)"/>
  ${emblem}
  ${T(73.6, 57.4, 3.6, W, 'שקד', 6.5, { weight: 900 })}${T(56.9, 57.4, 3.6, W, 'תבור', 6.8, { weight: 900 })}
  ${T(65, 61.4, 2.2, W, 'הר של דברים טובים', 18.4, { weight: 700 })}
  ${T(64, 71.8, 7.6, '#fff', 'חמאת בוטנים', 40, { weight: 900 })}
  <path d="M58.6 76.6H63M67 76.6H71.4" stroke="${W}" stroke-width=".45"/><path d="M65 75.4L65.6 76.6L65 77.8L64.4 76.6Z" fill="${W}"/>
  ${T(65.2, 81.6, 3.1, '#fff', 'Peanut butter', 23, { weight: 700 })}${T(65.7, 86.2, 3.4, '#fff', 'אגוזי אדמה', 20, { weight: 900 })}
  ${flower(37.4, 71.4)}${flower(91, 71.4)}
  <path d="M38.2 87.4H98.6V97.8H38.2Z" fill="#3c1d14"/>
  ${T(65, 92.3, 3.9, '#fff', 'סדרת רכיב אחד בלבד!', 45.4, { weight: 900 })}${T(65.6, 96, 2.4, '#fff', 'טבעי • כבוש קר • ללא תוספת סוכר', 41.4, { weight: 700 })}
  ${greenMark(88.6, 55.6, 6.7)}
  <circle cx="35.6" cy="48.6" r="5.4" fill="#a9c93a"/>${T(35.6, 48, 2.2, '#2a2a1a', 'סדרת', 5.4, { weight: 900 })}${T(35.6, 50.8, 2.2, '#2a2a1a', 'מהדרין', 6.8, { weight: 900 })}
  <path d="${rbox(31.4, 56.6, 8.8, 9, 1)}" fill="#1e1e1e" stroke="#fff" stroke-width=".4"/>${stamp(35.8, 61.4, 6.4, 5.4)}${T(35.8, 58.4, 1.5, '#fff', 'פרווה', 3.6, { weight: 800 })}
  ${veganHeart(93.4, 92, 6.4, '#ef7fa6')}
  <path d="${rbox(59.6, 101.2, 12.2, 5, 2.5)}" fill="#5e391c" opacity=".55"/>${T(65.6, 105, 3.4, '#fff', '1 ק״ג', 7.8, { weight: 900 })}`;
  const cap = `<defs>${grad('stc', [[0, '#a87a45'], [0.25, '#dcb17a'], [0.6, '#cfa06a'], [1, '#9d7040']])}</defs>
  <path d="M28 7V19Q28 22.4 31.6 22.8Q64 25.6 96.4 22.8Q100 22.4 100 19V7Z" fill="url(#stc)"/>
  <path d="M28 17.4Q64 21.6 100 17.4" stroke="#8d6236" stroke-width=".8" fill="none" opacity=".7"/><path d="M33 9V20" stroke="#fff" stroke-width="2" opacity=".35"/>
  <path d="M28 7V19Q28 22.4 31.6 22.8Q64 25.6 96.4 22.8Q100 22.4 100 19V7" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="64" cy="7" rx="36" ry="3.4" fill="#ddb27c" stroke="${INK}" stroke-width="2.2"/>`;
  return `${packBody('stj', jar, '#c38e57', print, 0.14, 0.24)}${cap}`;
}

/** Shufersal "Let's Go Nuts" 510 g: clear jar of light peanut butter, dark brown ridged cap; green label with dark blobs, a big circle of swirled peanut butter: white "Let's", cream "GO", coral "NUTS!" climbing at its end, dark band with "חמאת בוטנים", green "510 גרם"; red Shufersal tag, the red saturated-fat label. */
function shufersalPb() {
  const jar = 'M37.8 20.6Q34.6 22.4 34.6 27V100Q33.8 103 33.8 108V116.6Q33.8 122.4 40 123.2Q64 125 88 123.2Q94.2 122.4 94.2 116.6V108Q94.2 103 93.4 100V27Q93.4 22.4 90.2 20.6Z';
  const C = '#f3e9d4';
  const coral = '#e9493f';
  const edged = (x: number, y: number, size: number, txt: string, w: number, fill: string, edge: string, sw: number, weight = 900) =>
    `<g stroke="${edge}" stroke-width="${sw}" stroke-linejoin="round">${T(x, y, size, edge, txt, w, { weight })}</g>${T(x, y, size, fill, txt, w, { weight })}`;
  const nut = (x: number, y: number, size: number, ch: string, w: number, a: number) =>
    `<g transform="rotate(${a} ${x} ${y})">${edged(x, y, size, ch, w, coral, '#5a2420', 1.3)}</g>`;
  const print = `<defs>${grad('sfp', [[0, '#b68a62'], [0.3, '#d8b48c'], [0.65, '#cfa77d'], [1, '#a87d55']])}<radialGradient id="sfs" cx=".45" cy=".45" r=".6"><stop offset="0" stop-color="#a86f44"/><stop offset=".6" stop-color="#94603a"/><stop offset="1" stop-color="#6f4327"/></radialGradient></defs>
  <rect x="30" y="16" width="68" height="112" fill="url(#sfp)"/>
  <path d="M40 24.6Q46 22.6 54 22.8M41 112Q45 109.4 52 109.2M80 23.2Q86 23.6 89.4 25.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".7"/>
  <path d="M33 28H95V104H33Z" fill="#2c9967"/>
  <path d="M40 28Q44 34 52 31Q58 29 60 28ZM66 28Q70 33 77 32Q83 31 84 28ZM88 36Q92 32 96 34V46Q90 44 88 36ZM33 40Q37 38 38 44Q36 48 33 47Z" fill="#1c6d45"/>
  <path d="M33 28H95M33 104H95" stroke="#1d6e44" stroke-width=".8"/>
  <circle cx="62" cy="66.6" r="33.6" fill="url(#sfs)" stroke="${C}" stroke-width="2.6"/>
  <path d="M38 72Q44 57 61 55Q78 54 84 66Q88 77 78 85Q66 91 54 85M47 68Q53 62 63 63Q73 64 75 72Q75 78 65 79" stroke="#c48a5a" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".7"/>
  <path d="M43 78Q49 72 57 74M69 57Q77 57 81 61" stroke="#5a341c" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".6"/>
  <g transform="rotate(-35 46.5 50.5)">${edged(46.5, 53, 7.8, 'Let’s', 16, '#fff', '#3a2a22', 1.1, 800)}</g>
  ${edged(69.2, 62.6, 18.4, 'GO', 24, '#f1d39b', '#5a3a22', 1.4)}
  ${nut(52.2, 80.2, 26, 'N', 17, -8)}${nut(68.8, 80.4, 21, 'U', 13, -2)}${nut(78.8, 76.4, 18, 'T', 9.4, 4)}${nut(87.6, 64.4, 19, 'S', 7.4, -20)}${nut(91.4, 57.6, 14, '!', 3.4, -28)}
  <path d="M84.6 37.6Q86.2 40.6 85.2 43.6M88.2 36.8Q90 39.8 89.2 43M92 76Q93.4 80 92 84" stroke="${C}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <path d="${rbox(36.8, 82, 46.4, 7.6, 3.8)}" fill="#2b1d17"/>${T(60, 88, 5.8, coral, 'חמאת בוטנים', 37.6, { weight: 900 })}
  <path d="${rbox(46.6, 92.4, 20, 6, 3)}" fill="${C}"/>${T(56.6, 97.2, 4.6, '#1f8b4c', '510 גרם', 15, { weight: 900 })}
  <path d="${rbox(35.4, 29.6, 12.6, 4.8, 0.8)}" fill="#e01e3c"/>${T(41.7, 33.2, 3.4, '#fff', 'שופרסל', 10.2, { weight: 800 })}
  <path d="M86.6 32.6H93M87.4 34.4H93" stroke="#fff" stroke-width=".6" stroke-dasharray="1.4 .6" opacity=".85"/>
  ${redMark(88.4, 94.6, 4.8, 'sat')}`;
  return `${packBody('sfj', jar, '#cfa77d', print, 0.16, 0.26)}${screwCap(64, 5.6, 28, 15.4, { side: '#3d2b22', top: '#5a4332', ridge: '#140d09' }, 3.2)}`;
}

// ---------------------------------------------------------------- cereal boxes (cornflakes)

/** The box: front x 24..90, y 30..118 (66 x 88, a real cereal front is about 3:4), the right side 14 deep. */
const CX0 = 24;
const CX1 = 90;
const CYT = 30;
const CYB = 118;
const CDX = 14;
const CDY = 5.6;

/**
 * A cereal box in 3/4 view: front, right side and the top with its tuck
 * flap. `front` is drawn in real coordinates (clipped to the front); `side`
 * is designed as a 20-wide strip x 90..110, y 30..118 and skewed onto the side.
 */
function cerealBox(o: { front: string; side: string; frontFill: string; sideFill: string; topFill: string; defs?: string }) {
  const a = CDX / 20;
  const skew = `matrix(${a} ${-CDY / 20} 0 1 ${+(CX1 - CX1 * a).toFixed(2)} ${+((CX1 * CDY) / 20).toFixed(2)})`;
  const front = `M${CX0} ${CYT}H${CX1}V${CYB}H${CX0}Z`;
  const side = `M${CX1} ${CYT}L${CX1 + CDX} ${CYT - CDY}V${CYB - CDY}L${CX1} ${CYB}Z`;
  const top = `M${CX0} ${CYT}L${CX0 + CDX} ${CYT - CDY}H${CX1 + CDX}L${CX1} ${CYT}Z`;
  const k = 0.42; // where the tuck flap folds
  return `<defs>${shade('csh', 0.04, 0.1)}<clipPath id="cfr"><path d="${front}"/></clipPath><clipPath id="csd"><path d="${side}"/></clipPath>${o.defs ?? ''}</defs>
  <path d="${side}" fill="${o.sideFill}"/>
  <g clip-path="url(#csd)"><g transform="${skew}">${o.side}</g><path d="${side}" fill="#000" opacity=".12"/></g>
  <path d="${front}" fill="${o.frontFill}"/>
  <g clip-path="url(#cfr)">${o.front}</g>
  <path d="${front}" fill="url(#csh)"/>
  <path d="${top}" fill="${o.topFill}"/>
  <path d="M${+(CX0 + CDX * k).toFixed(2)} ${+(CYT - CDY * k).toFixed(2)}H${+(CX1 + CDX * k).toFixed(2)}" stroke="${INK}" stroke-width=".7" opacity=".45"/>
  <path d="${top}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** One cornflake (a crinkled disk with a curled edge and a little shine), drawn many times with <use>; the fill comes from each use. */
const FLAKE = `<g id="fk"><path d="M-2.3 -.5C-2.1 -1.6 -.9 -2.2 .3 -2.1C1.5 -2 2.4 -1.1 2.3 .1C2.2 1.2 1.4 2 .2 2.1C-1 2.2 -2 1.6 -2.3 .6Z"/><path d="M-1.4 .5C-.5 -.1 .6 0 1.4 .6" fill="none" opacity=".55"/><path d="M-1 -1.2C-.2 -1.6 .8 -1.4 1.3 -.8" fill="none" stroke="#fff" stroke-opacity=".45"/></g>`;

/** `n` flakes scattered in the ellipse (cx, cy, rx, ry), the back ones first; `s` = size, flakes tilt at random. */
function flakes(n: number, cx: number, cy: number, rx: number, ry: number, s: number, colors: string[], seed: number, line: string) {
  const r = rng(seed);
  const f = (v: number) => +v.toFixed(2);
  const out: [number, string][] = [];
  for (let i = 0; i < n; i++) {
    const t = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const y = cy + Math.sin(t) * d * ry;
    const sc = s * (0.8 + r() * 0.4);
    out.push([y, `<use href="#fk" transform="translate(${f(cx + Math.cos(t) * d * rx)} ${f(y)}) rotate(${Math.round(r() * 360)}) scale(${f(sc)} ${f(sc * (0.55 + r() * 0.45))})" fill="${colors[Math.floor(r() * colors.length)]}"/>`]);
  }
  return `<g stroke="${line}" stroke-width=".3">${out.sort((a, b) => a[0] - b[0]).map((o) => o[1]).join('')}</g>`;
}

/** One flake at a spot (loose ones next to the bowl). */
const flake = (x: number, y: number, a: number, s: number, fill: string) =>
  `<use href="#fk" transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="${fill}" stroke="#b8741f" stroke-width=".3"/>`;

const TELMA_FLAKES = ['#f3be55', '#eaa63f', '#f6cd6e', '#df9636'];

/**
 * Telma "קורנפלקס של אלופים" 850 g (photos: front + side): golden box; green
 * band "אריזת 850 גרם"; white band with the kashrut block, "made in Israel",
 * "6 vitamins and iron", "½ tsp sugar a serving" and the sun; red Telma
 * ribbon; dark red title; a golden bowl of flakes in milk, a spoon of flakes,
 * the "No. 1" ring, a yellow gingham napkin, a cup of milk at the edge.
 * Side: the title, the nutrition table, the allergy band.
 */
function telmaCornflakes() {
  // Measured on the photo as parts of the front (fx, fy), placed on the box.
  const X = (fx: number) => +(24 + 68.4 * fx).toFixed(1);
  const Y = (fy: number) => +(30 + 96.2 * fy).toFixed(1);
  const edge = (fx: number) => Y(0.215 + 0.09 * fx); // the white band's sloping lower edge
  const red = '#a3172c';
  const dark = '#3a3a3a';
  const sun = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => {
      const c = Math.cos((a * Math.PI) / 180);
      const s = Math.sin((a * Math.PI) / 180);
      return `M${+(85.9 + 1.9 * c).toFixed(2)} ${+(44.2 + 1.9 * s).toFixed(2)}L${+(85.9 + 2.9 * c).toFixed(2)} ${+(44.2 + 2.9 * s).toFixed(2)}`;
    })
    .join('');
  const defs = `${FLAKE}<radialGradient id="tg" cx=".55" cy=".5" r=".75"><stop offset="0" stop-color="#f9d257"/><stop offset=".55" stop-color="#f2bd3a"/><stop offset="1" stop-color="#e49a26"/></radialGradient>
  <clipPath id="tnp"><path d="M${X(0.69)} ${Y(0.775)}L${X(0.94)} ${Y(0.745)}L90 118H${X(0.71)}Z"/></clipPath>`;
  const front = `<rect x="24" y="30" width="66" height="88" fill="url(#tg)"/>
  <rect x="24" y="30" width="66" height="${+(Y(0.105) - 30).toFixed(1)}" fill="#1f6e4e"/>
  ${T(X(0.49), Y(0.083), 8, '#fff', 'אריזת 850 גרם', +(X(0.87) - X(0.12)).toFixed(1), { weight: 900 })}
  <path d="M24 ${Y(0.105)}H90V${edge(0.965)}L24 ${edge(0)}Z" fill="#fbf6e9"/>
  <path d="M24 ${Y(0.105)}H${X(0.29)}V${edge(0.29)}L24 ${edge(0)}Z" fill="#b01e2e"/>
  <path d="M24 ${edge(0)}L90 ${edge(0.965)}" stroke="#d0202c" stroke-width=".9"/>
  <circle cx="${X(0.065)}" cy="${Y(0.155)}" r="2.6" fill="#fff"/><circle cx="${X(0.065)}" cy="${Y(0.155)}" r="1.9" fill="none" stroke="#b01e2e" stroke-width=".35"/>
  <path d="M${X(0.065) - 1.1} ${Y(0.15)}H${X(0.065) + 1.1}M${X(0.065) - 1.2} ${Y(0.165)}H${X(0.065) + 1.2}" stroke="#b01e2e" stroke-width=".4" stroke-dasharray=".8 .3"/>
  <path d="M${X(0.13)} 41.6V48.8" stroke="#fff" stroke-width=".3" opacity=".8"/>
  ${T(X(0.21), 42.6, 1.7, '#fff', 'בהשגחת הבד״ץ', 8.6, { weight: 600 })}
  ${T(X(0.21), 44.6, 1.5, '#fff', 'ירושלים', 5, { weight: 600 })}
  ${T(X(0.21), 46.6, 1.6, '#fff', 'העדה החרדית', 8, { weight: 600 })}
  ${T(X(0.21), Y(0.2), 1.9, '#fff', 'פרווה', 4.6)}
  <path d="M46.6 46.4A3.4 3.4 0 0 1 53.4 46.4Z" fill="#2e2e2e"/><path d="M48.4 46.4A1.6 1.6 0 0 1 51.6 46.4Z" fill="#fbf6e9"/>
  ${T(50, 47.9, 1.5, '#2e2e2e', 'מיוצר', 4)}${T(50, 49.6, 1.5, '#2e2e2e', 'בישראל', 5.2)}
  <path d="M${X(0.445)} 41.8V49.4M${X(0.625)} 41.8V49.4M${X(0.8)} 41.8V49.4" stroke="#8a8a8a" stroke-width=".25"/>
  ${T(X(0.505), 43, 1.7, dark, 'מכיל 6', 4.6, { weight: 700 })}${T(X(0.505), 45.1, 1.7, dark, 'ויטמינים', 6, { weight: 700 })}${T(X(0.505), 47.2, 1.7, dark, 'וברזל', 4.2, { weight: 700 })}
  <path d="M61.6 44.6L63 46.2L65.4 42.8" fill="none" stroke="${dark}" stroke-width=".45" stroke-linecap="round" stroke-linejoin="round"/>
  <ellipse cx="${X(0.69)}" cy="${Y(0.14)}" rx="2.6" ry=".9" fill="#2e2e2e" transform="rotate(-8 ${X(0.69)} ${Y(0.14)})"/>
  <path d="M73.6 43.1Q76.5 42.4 ${X(0.81)} ${Y(0.115)}" fill="none" stroke="#2e2e2e" stroke-width=".45" stroke-linecap="round"/>
  ${T(X(0.705), Y(0.18), 1.7, dark, 'כפית ½', 4.6, { weight: 700 })}${T(X(0.705), Y(0.2), 1.7, dark, 'סוכר למנה*', 7, { weight: 700 })}
  <circle cx="85.9" cy="44.2" r="1.3" fill="none" stroke="#ea5a3c" stroke-width=".4"/><path d="${sun}" stroke="#ea5a3c" stroke-width=".4" stroke-linecap="round"/>
  ${T(85, Y(0.218), 1.9, '#e0443a', 'מחויבים לבוקר', 8.5, { weight: 600 })}${T(85, Y(0.245), 1.9, '#e0443a', 'טוב יותר', 5.6, { weight: 600 })}
  <path d="M45.5 53.2Q58.5 49.6 71.2 55.5L71.7 66.2Q59 65.2 46.6 62.2Z" fill="#e4252d" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>
  <g transform="rotate(5 59 60.5)">${T(59, 62.4, 6.6, '#fff', 'תלמה', 15, { weight: 900 })}</g>
  ${T(X(0.482), Y(0.452), 7.8, red, 'קורנפלקס', 42.4, { weight: 900 })}
  ${T(X(0.475), Y(0.497), 4.4, red, 'של אלופים', 24, { weight: 900 })}
  <g clip-path="url(#tnp)" transform="rotate(-7 80 110)">${gingham(68, 98, 26, 24, 1.8, '#f7d77a', '#efbb42')}</g>
  ${flake(80.5, 108, 30, 1.2, '#eaa63f')}
  ${flake(37.2, 76.8, 20, 1.05, '#f3be55')}${flake(40.6, 75.6, 110, 0.95, '#eaa63f')}${flake(38.8, 79.4, 70, 0.9, '#f6cd6e')}
  <path d="M24 ${Y(0.73)}L31.8 90.2" stroke="#5b3b22" stroke-width="1.5" stroke-linecap="round"/>
  <ellipse cx="34.9" cy="84.8" rx="4.3" ry="3.5" fill="#7a5a3c" transform="rotate(-35 34.9 84.8)"/>
  ${flakes(7, 34.9, 83.8, 3.4, 2.8, 1.05, TELMA_FLAKES, 3, '#b8741f')}
  <circle cx="34.8" cy="100" r="5.6" fill="none" stroke="#b31d2c" stroke-width=".5"/>
  ${T(34.8, 96.8, 1.5, '#b31d2c', 'קורנפלקס', 5.6)}${T(34.8, 102.9, 7.4, '#b31d2c', '1', 3.2, { weight: 900 })}${T(34.8, 104.6, 1.3, '#b31d2c', 'מספר 1 בישראל', 6.6)}
  ${T(X(0.164), Y(0.813), 3.4, red, '850 גרם', 8.7, { weight: 900 })}
  ${T(X(0.185), Y(0.847), 3.1, red, 'פתיתי תירס קלויים', 11.6, { weight: 900 })}
  <path d="M31 113.6H47M31 115.1H46M31 116.5H44" stroke="#7a4a1a" stroke-width=".5" stroke-dasharray="1.6 .5 .8 .5" opacity=".6"/>
  <ellipse cx="${X(0.93)}" cy="${Y(0.55)}" rx="7.6" ry="7.4" fill="#f4cf56" stroke="#d9a62c" stroke-width=".6"/><ellipse cx="${X(0.93)}" cy="${Y(0.55)}" rx="5.9" ry="5.7" fill="#fffaf0"/>
  <circle cx="62" cy="97.3" r="16.2" fill="#f0b52a" stroke="#c98a1a" stroke-width=".6"/>
  <circle cx="62" cy="97.3" r="13.8" fill="#fdf8ec"/>
  <path d="M48.2 86.4C46.8 85.2 45.2 85.6 45.4 86.8C45.6 88 47.4 88.2 48.6 87.6ZM47.2 107.4C45.6 107.6 44.6 109 45.6 109.8C46.6 110.6 48 109.6 48.4 108.4ZM51 83C50.6 81.6 51.6 80.8 52.4 81.6C53 82.4 52.2 83.4 51 83Z" fill="#fffdf6"/>
  ${flakes(48, 62, 97.4, 12.6, 12.6, 1.55, TELMA_FLAKES, 7, '#b8741f')}`;
  const side = `<rect x="90" y="30" width="20" height="88" fill="#f0b630"/>
  ${T(100, 36.5, 3.6, red, 'קורנפלקס', 16, { weight: 900 })}${T(100, 40, 2.6, red, 'של אלופים', 10, { weight: 900 })}${T(100, 42.6, 1.6, '#5a3a1a', 'פתיתי תירס קלויים', 10, { weight: 700 })}
  <path d="M95.8 44.9a.8 .8 0 1 0 0 .01M100.8 44.9a.8 .8 0 1 0 0 .01M105.8 44.9a.8 .8 0 1 0 0 .01" fill="none" stroke="#5a3a1a" stroke-width=".3"/>
  <rect x="92" y="47.5" width="16" height="49" fill="#fbe7a6" stroke="#6a4a1a" stroke-width=".3"/>
  <path d="${Array.from({ length: 19 }, (_, i) => `M92 ${+(50 + i * 2.45).toFixed(2)}H108`).join('')}M97.4 47.5V96.5M101 47.5V96.5" stroke="#6a4a1a" stroke-width=".22"/>
  ${sidePrint([93.5, 95.5, 98.6, 102, 104.6, 106.6], 48.4, 95.8, '#6a4a1a')}
  <path d="M92 98.4H108M92 100H107M92 101.6H105" stroke="#6a4a1a" stroke-width=".4" stroke-dasharray="1.4 .4" opacity=".6"/>
  <rect x="92" y="103" width="16" height="2.6" fill="#2b2420"/>${T(100, 104.9, 1.5, '#fff', 'מידע על אלרגנים', 9, { weight: 700 })}
  <rect x="92" y="105.6" width="16" height="3" fill="#fff" stroke="#2b2420" stroke-width=".3"/>
  <path d="M93 111H102M93 112.8H101" stroke="${red}" stroke-width=".5" stroke-dasharray="1.2 .4"/>`;
  return cerealBox({ front, side, defs, frontFill: '#f2bd3a', sideFill: '#f0b630', topFill: '#1d6449' });
}

const KELLOGGS_FLAKES = ['#e9a347', '#dc8f33', '#f2bd62', '#cf7f29'];
/** A bold script for the Kellogg's name (Windows: Segoe Script, Android: Dancing Script). */
const SCRIPT = "'Segoe Script', 'Dancing Script', 'Brush Script MT', cursive";

/**
 * Kellogg's Corn Flakes MAXI 750 g (photos: front + side): white box, yellow
 * "MAXI" band, the big red script name (its last letter runs off the
 * front), black "CORN FLAKES", a green corner (drawn here as an ear of
 * corn in green husks, not the box's mascot) beside a white bowl of golden
 * flakes, the red sodium label on it, "x25" servings. Side: green with a lighter wave, barcode.
 */
function kelloggsCornflakes() {
  const X = (fx: number) => +(24 + 66 * fx).toFixed(1);
  const Y = (fy: number) => +(30 + 88 * fy).toFixed(1);
  const defs = `${FLAKE}${grad('kg', [[0, '#1f7c35'], [1, '#3aa54b']])}${grad('kgs', [[0, '#2c9a44'], [1, '#1d7533']])}`;
  const front = `<rect x="24" y="30" width="66" height="${+(Y(0.085) - 30).toFixed(1)}" fill="#f7e11e"/><path d="M24 ${Y(0.085)}H90" stroke="#e9b21a" stroke-width=".5"/>
  ${T(X(0.5), 36.3, 6.2, '#d7262e', 'MAXI', 22.4, { weight: 900 })}
  ${T(26, Y(0.288), 22, '#d42a31', 'Kellogg', 66, { weight: 700, font: SCRIPT, anchor: 'start' })}
  ${T(X(0.465), Y(0.41), 9.4, '#1d1d1b', 'CORN', 19.1, { weight: 900 })}
  ${T(X(0.467), Y(0.471), 5.8, '#1d1d1b', 'FLAKES', 18.5, { weight: 900 })}
  <ellipse cx="58.6" cy="95.1" rx="18.4" ry="20" fill="#fdfdfb" stroke="#d8d8d2" stroke-width=".6"/>
  <ellipse cx="58.6" cy="95.4" rx="16" ry="17.6" fill="#f1efe8"/>
  ${flakes(64, 58.6, 95.6, 14.6, 16.2, 1.9, KELLOGGS_FLAKES, 11, '#a9651c')}
  <path d="M27 118C27.5 106 30 95 35.5 86.5C35 96 35.6 107 37 118Z" fill="#1a6a2d"/>
  <g transform="translate(35 99.5) rotate(13)"><path d="M-4.5 12C-4.8 0 -4.4 -9 -2.6 -13.4C-1.6 -15.6 1.6 -15.6 2.6 -13.4C4.4 -9 4.8 0 4.5 12Z" fill="#f4c21d" stroke="#d79a12" stroke-width=".35"/>
  <path d="${Array.from({ length: 11 }, (_, r) => {
    const y = -12.4 + r * 2.2;
    const half = r < 2 ? 1 : 2;
    return Array.from({ length: half * 2 }, (_, c) => `M${fx2((c - half) * 2.1 + 0.15)} ${fx2(y)}a.9 .8 0 1 0 1.8 0a.9 .8 0 1 0 -1.8 0Z`).join('');
  }).join('')}" fill="#f9d64a" stroke="#d9a514" stroke-width=".25"/></g>
  <path d="M24 118V104C25.5 98 27.4 93 29.6 89.2C29.8 96 31 104 34.4 110C35.6 112.4 36.6 115.2 37 118Z" fill="url(#kg)"/>
  <path d="M33 118C35.5 111 38.4 105.5 42.6 101.6C43.4 100.8 44 100.3 44.6 100C43.8 106 43.6 112 44 118Z" fill="url(#kg)"/>
  <path d="M26.2 114C26.8 105 28 97.4 29.4 91.6M38 117C39.4 111.6 41.4 106.2 43.8 101.8" stroke="#7cc46f" stroke-width=".45" fill="none" opacity=".75"/>
  ${redMark(X(0.215), Y(0.927), 5.3, 'sodium')}
  <path d="M84.4 111.6V108.4M84.4 109.8C82.8 109.4 82 108.4 82 107.2C83.4 107.4 84.2 108.3 84.4 109.8ZM84.4 109.2C85.9 108.7 86.7 107.7 86.7 106.5C85.4 106.8 84.6 107.7 84.4 109.2Z" fill="#3f8f3a" stroke="#3f8f3a" stroke-width=".3"/>
  <path d="M80.4 112.2H88.4C88.4 115 86.6 116.8 84.4 116.8C82.2 116.8 80.4 115 80.4 112.2Z" fill="#3f8f3a"/>
  ${T(84.4, 115.2, 2.2, '#fff', 'x25', 4.2, { weight: 800 })}`;
  const side = `<rect x="90" y="30" width="20" height="88" fill="#fbfbf8"/>
  <path d="M90 78C96 66 102 50 110 36V118H90Z" fill="url(#kgs)"/>
  <path d="M90 96C97 84 104 64 110 52V62C104 74 98 90 92 104Z" fill="#5cb85c" opacity=".5"/>
  <rect x="91" y="104" width="18" height="11" fill="#fff"/>
  <path d="${[105, 105.8, 106.9, 107.5, 108.4, 109.6, 110.2, 111.1, 112.3, 113, 113.8].map((y, i) => `M92 ${y}h${i % 3 === 0 ? 16 : 15.4}`).join('')}" stroke="#1d1d1b" stroke-width="${0.45}"/>`;
  return cerealBox({ front, side, defs, frontFill: '#fbfbf8', sideFill: '#fbfbf8', topFill: '#eed41b' });
}

const RL_FLAKES = ['#f4c24f', '#eba83a', '#f7d272', '#e09a32'];

/**
 * Rami Levy cornflakes 750 g (photo: front + side): red box, white "רמי לוי
 * שיווק השקמה" with the blue logo, a yellow lens glowing white in the middle,
 * red title, milk pouring into a white bowl heaped with flakes, a splash on
 * the right, green "מועשר בויטמינים ובברזל" with leaves, white "750 גרם".
 * Side: yellow with red ends, the name and title, red ingredients block.
 */
function ramiLevyCornflakes() {
  const X = (fx: number) => +(24 + 66 * fx).toFixed(1);
  const Y = (fy: number) => +(30 + 88 * fy).toFixed(1);
  const red = '#d9232a';
  const defs = `${FLAKE}<radialGradient id="ry" cx=".52" cy=".46" r=".62"><stop offset="0" stop-color="#fffbe8"/><stop offset=".38" stop-color="#fcee9e"/><stop offset=".78" stop-color="#f5d541"/><stop offset="1" stop-color="#efc72e"/></radialGradient>`;
  const front = `<path d="M24 48.5Q57 39.2 90 47.6V105.5C86 108 80 111.8 72 112.6C58 114 45 105 24 103.5Z" fill="url(#ry)"/>
  ${T(X(0.43), Y(0.115), 4.9, '#fff', 'רמי לוי שיווק השקמה', 34.3, { weight: 900 })}
  ${T(X(0.465), Y(0.137), 1.5, '#fff', 'סל הקניות הזול במדינה', 25.7, { weight: 600 })}
  <rect x="${X(0.71)}" y="${Y(0.07)}" width="4.2" height="4.4" rx="1" fill="#2b5ca8" stroke="#fff" stroke-width=".3"/>
  <path d="M71.9 37.4V38.6A1.1 1.1 0 0 0 74.1 38.6V37.4M73 37.4V39.2" fill="none" stroke="#fff" stroke-width=".45" stroke-linecap="round"/>
  <path d="M35.4 47.8C37 58 40 68 42 79L46 78.6C44.6 68 42.4 57 40.6 47.2Z" fill="#fffdf5" opacity=".92"/>
  <path d="M53 59C53.4 64 53.6 69 53.4 74H55C55 69 54.8 64 54.4 59Z" fill="#fffdf5" opacity=".7"/>
  ${T(X(0.465), Y(0.312), 7.6, red, 'קורנפלקס', 33.6, { weight: 900 })}
  ${T(X(0.455), Y(0.373), 2.6, '#4a4a32', 'פתיתי תירס קלויים', 19.1, { weight: 600 })}
  <path d="M80 82C82 76 85 70 88.5 61.5C88 66 86.5 72 84 78Z" fill="#fffdf5" opacity=".9"/>
  <path d="M86 66.2a.8 .8 0 1 0 0 .01M88.6 70.2a.6 .6 0 1 0 0 .01M83.6 73.8a.7 .7 0 1 0 0 .01" stroke="#fffdf5" stroke-width="1.3" stroke-linecap="round"/>
  <ellipse cx="${X(0.15)}" cy="${Y(0.79)}" rx="9" ry="3" fill="#fffdf3" opacity=".85"/>
  <ellipse cx="59" cy="82.8" rx="25" ry="6" fill="#efe9dc"/>
  ${flakes(46, 59, 81.6, 23, 5.6, 1.6, RL_FLAKES, 5, '#b77a1c')}
  ${flakes(40, 63, 76.6, 17.5, 6, 1.6, RL_FLAKES, 9, '#b77a1c')}
  <path d="M34 82.8A25 6 0 0 0 84 82.8C83.4 94.5 72.4 101.4 59 101.4C45.6 101.4 34.6 94.5 34 82.8Z" fill="#fbfaf6" stroke="#dcd8cc" stroke-width=".5"/>
  <path d="M70 99.4C77 96.6 82 91.6 83.4 85.6" fill="none" stroke="#e4dfd2" stroke-width="1.4" stroke-linecap="round"/>
  ${flake(X(0.74), Y(0.84), 40, 1.3, '#eba83a')}
  <path d="M51.6 111.6C49.6 111 48.4 109 48.8 106.8C50.8 107.4 52 109.2 51.6 111.6ZM52 111.4C52.4 108.6 54.4 106.8 57 106.6C56.8 109.2 54.8 111.2 52 111.4Z" fill="#79b43d"/>
  <path d="M51.4 110.8L49.6 107.8M52.6 110.8L55.8 107.6" stroke="#fff" stroke-width=".3" opacity=".8"/>
  <g transform="rotate(-14 67.9 107.9)">${T(67.9, 109, 3, '#5d9a2c', 'מועשר בויטמינים ובברזל', 26.5, { weight: 800 })}</g>
  ${T(X(0.45), Y(0.976), 3.5, '#fff', '750 גרם', 9.5, { weight: 800 })}`;
  const side = `<rect x="90" y="30" width="20" height="88" fill="#efd23c"/>
  <rect x="90" y="30" width="20" height="3" fill="${red}"/><rect x="90" y="111.5" width="20" height="6.5" fill="${red}"/>
  ${T(100, 36.3, 1.9, '#3a3a2a', 'רמי לוי', 7, { weight: 800 })}${T(100, 38.4, 1.6, '#3a3a2a', 'שיווק השקמה', 10, { weight: 700 })}
  ${T(100, 43.4, 3.5, red, 'קורנפלקס', 15.5, { weight: 900 })}
  <rect x="93" y="45.6" width="14" height="4.4" rx="1.2" fill="${red}"/>${T(100, 48.6, 1.7, '#fff', 'מועשר בויטמינים', 11, { weight: 700 })}
  <rect x="92" y="51" width="16" height="13" fill="#c8232a"/>
  <path d="${Array.from({ length: 5 }, (_, i) => `M93.5 ${53.2 + i * 2.2}H106.5`).join('')}" stroke="#fff" stroke-width=".5" stroke-dasharray="1.4 .4" opacity=".85"/>
  <path d="${Array.from({ length: 5 }, (_, i) => `M93 ${67 + i * 2.2}H107`).join('')}" stroke="#5a5030" stroke-width=".4" stroke-dasharray="1.2 .4" opacity=".7"/>
  <rect x="94" y="82" width="12" height="6" fill="#fff"/>
  <path d="M95 82.6V87.4M95.8 82.6V87.4M97 82.6V87.4M98.4 82.6V87.4M99.2 82.6V87.4M100.6 82.6V87.4M101.8 82.6V87.4M102.6 82.6V87.4M104 82.6V87.4M105 82.6V87.4" stroke="#1d1d1b" stroke-width=".45"/>`;
  return cerealBox({ front, side, defs, frontFill: red, sideFill: '#efd23c', topFill: '#c51f26' });
}

// ---------------------------------------------------------------- pita bags

/** A bag of pitas lying flat, seen from above: x 18..110, y 29..117; the tied end sticks out at the top. */
const PBAG = 'M18 40C18 33 23 29 30 29H98C105 29 110 33 110 40V106C110 113 105 117 98 117H30C23 117 18 113 18 106Z';

/**
 * The bag: its twisted, tied end, the round top pita showing through the
 * clear plastic (toasted spots), the print (in bag coordinates, clipped to
 * the bag), a little shine, the outline.
 */
function pitaBag(o: { print: string; defs?: string }) {
  const spots = grains(18, [26, 40, 76, 72], 3.4, 2.2, ['#c98d4a', '#b8783a'], 21, (x, y) => (x - 64) ** 2 + (y - 76) ** 2 < 36 ** 2);
  return `<defs><clipPath id="pbg"><path d="${PBAG}"/></clipPath><radialGradient id="pit" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f1d6a3"/><stop offset=".7" stop-color="#e2b675"/><stop offset="1" stop-color="#cf9a55"/></radialGradient>${o.defs ?? ''}</defs>
  <path d="M50 31C56 26 59 22 60 18H68C69 22 72 26 78 31Z" fill="#f1ede5" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M56 28L61 20M64 29V20M72 28L67 20" stroke="#cfc8ba" stroke-width=".7"/>
  <path d="M60 18C55 15 52 10 54 6C58 8 61 9 64 9C67 9 70 8 74 6C76 10 73 15 68 18Z" fill="#f6f3ed" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
  <rect x="58.6" y="15.8" width="10.8" height="3.4" rx="1.4" fill="#e3ddd1" stroke="${INK}" stroke-width="1.2"/>
  <path d="${PBAG}" fill="#f4efe6"/>
  <g clip-path="url(#pbg)">
    <circle cx="64" cy="76" r="40" fill="url(#pit)"/>${spots}
    <path d="${PBAG}" fill="#fff" opacity=".3"/>
    ${o.print}
    <path d="M25 48C28 41 34 37 42 35.5M95 110.5C100.5 108.6 103.6 104 104.4 98" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
  </g>
  <path d="${PBAG}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** A small ear of wheat (stalk + grains), pointing up. */
const wheat = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" stroke="${c}"><path d="M0 4V-3.6" fill="none" stroke-width=".5"/><path d="M0 -4.4C-.6 -3.6 -.6 -2.8 0 -2.2C.6 -2.8 .6 -3.6 0 -4.4ZM-.3 -1.8C-1.3 -2.2 -1.8 -1.6 -1.9 -.8C-1.1 -.6 -.5 -1 -.3 -1.8ZM.3 -1.8C1.3 -2.2 1.8 -1.6 1.9 -.8C1.1 -.6 .5 -1 .3 -1.8ZM-.3 .2C-1.3 -.2 -1.8 .4 -1.9 1.2C-1.1 1.4 -.5 1 -.3 .2ZM.3 .2C1.3 -.2 1.8 .4 1.9 1.2C1.1 1.4 .5 1 .3 .2Z" stroke-width=".2"/></g>`;

/**
 * "איכות ה-PITTA" pitas 1000 g (Sasha Breads; photos: front + label): clear
 * bag with pale orange stripes; brown "איכות" with three chevrons, big
 * outlined "ה-PITTA", "אופים מאז 1972"; an orange pita-shaped oval with a
 * big "10" and "פיתות"; "מכיל 1000 גרם" and the label at the bottom.
 */
function eichutPita() {
  // Measured on the photo as parts of the bag (fx, fy).
  const X = (fx: number) => +(18 + 92 * fx).toFixed(1);
  const Y = (fy: number) => +(29 + 88 * fy).toFixed(1);
  const brown = '#6b3315';
  const stripes = Array.from({ length: 14 }, (_, i) => `M${19 + i * 7} 28V118`).join('');
  const defs = `<radialGradient id="eov" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#f8c98a"/><stop offset=".7" stop-color="#f0a250"/><stop offset="1" stop-color="#e48a35"/></radialGradient>`;
  const print = `<path d="${stripes}" stroke="#f1b46f" stroke-width="3.4" opacity=".72"/>
  <path d="M${X(0.315)} 53.6L${X(0.29)} 55.4L${X(0.315)} 57.2M${X(0.36)} 53.6L${X(0.335)} 55.4L${X(0.36)} 57.2M${X(0.405)} 53.6L${X(0.38)} 55.4L${X(0.405)} 57.2" fill="none" stroke="${brown}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M${X(0.43)} 55.6C${X(0.48)} 54.6 ${X(0.52)} 54.8 ${X(0.55)} 55.8" fill="none" stroke="${brown}" stroke-width="1" stroke-linecap="round"/>
  ${T(X(0.67), Y(0.35), 7.2, brown, 'איכות', 18.4, { weight: 800 })}
  <g stroke="${brown}" stroke-width="1.3" stroke-linejoin="round" paint-order="stroke">${T(X(0.495), Y(0.43), 10.6, '#f3a957', 'ה-PITTA', 50.6, { weight: 900 })}</g>
  ${T(X(0.535), Y(0.466), 2.4, brown, 'אופים מאז 1972', 15.6, { weight: 700 })}
  <ellipse cx="${X(0.495)}" cy="${Y(0.64)}" rx="34.5" ry="14.2" fill="url(#eov)" stroke="${brown}" stroke-width="1.4"/>
  <ellipse cx="${X(0.495)}" cy="${Y(0.64)}" rx="32" ry="12" fill="none" stroke="#fbd7a4" stroke-width=".6"/>
  <g stroke="#fff" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke">${T(X(0.508), Y(0.72), 22, '#5e2810', '10', 27.6, { weight: 900 })}</g>
  ${T(X(0.51), Y(0.775), 4.6, '#5e2810', 'פיתות', 16.6, { weight: 900 })}
  ${T(X(0.71), Y(0.9), 2.4, brown, 'מכיל 1000 גרם', 16, { weight: 700 })}
  <rect x="${X(0.55)}" y="${Y(0.915)}" width="34" height="6" fill="#fffaf2" opacity=".85" stroke="${brown}" stroke-width=".4"/>
  <path d="M${X(0.57)} ${Y(0.94)}H${X(0.9)}M${X(0.57)} ${Y(0.96)}H${X(0.86)}" stroke="${brown}" stroke-width=".45" stroke-dasharray="1.4 .5" opacity=".75"/>`;
  return pitaBag({ print, defs });
}

/**
 * Bernoli "פיתות ישראליות טעימות במיוחד", 10 pitas (photos: front + label):
 * clear bag with a plum print; a white dome with the baker in a chef's hat
 * and "ברנולי · מאפיית בוטיק"; in the plum: "10 יחידות", the name, "about
 * 110 g a pita", three white chips (handmade, no preservatives, no food
 * colouring), the "מאפיית ברנולי" box, ears of wheat.
 */
function bernoliPita() {
  const plum = '#74284a';
  const chip = (x0: number, x1: number, txt: string) =>
    `<rect x="${x0}" y="88.8" width="${+(x1 - x0).toFixed(1)}" height="5.3" rx="2.6" fill="#fff"/>${T(+((x0 + x1) / 2).toFixed(1), 92.5, 2.9, plum, txt, +(x1 - x0 - 3).toFixed(1), { weight: 700 })}`;
  const print = `<path d="M18 60.7C28 61.6 38 63.2 46 65L60 40H104L110 48.4V108C95 106 80 109 64 107.4C48 106 32 109 18 107Z" fill="${plum}"/>
  <path d="M43.8 73C45 50 55 32 73 30.5C91 29.5 104 42 107.2 71.2C90 70 60 71 43.8 73Z" fill="#fbf8f4"/>
  <path d="M54 44C51 42 51 37.4 55 36.6C55.6 33.6 60 32.6 62 35C64.6 33 68.6 35 67.6 38.6C70 40 69 43.6 66.6 44L65.6 47.4H56Z" fill="#fff" stroke="${plum}" stroke-width="1" stroke-linejoin="round"/>
  <path d="M57 48.4C55 52 55.6 56 58 58.6C60 61 64 62 66.4 60.4M62.4 60.8C68 64.6 74 66.4 80 64.6" fill="none" stroke="${plum}" stroke-width="1.1" stroke-linecap="round"/>
  ${wheat(57.6, 62.4, 0.9, plum)}
  ${T(84.6, 56, 9.5, plum, 'ברנולי', 22, { weight: 700 })}
  ${T(84.7, 60.2, 2.8, plum, 'מאפיית בוטיק', 19.4, { weight: 700 })}
  ${wheat(27.2, 55.6, 0.9, plum)}
  <rect x="93.4" y="72.2" width="10.2" height="12.4" rx="1" fill="none" stroke="#fff" stroke-width=".6"/>
  ${T(98.5, 79.4, 7.4, '#fff', '10', 7.4, { weight: 900 })}${T(98.5, 83.2, 2.5, '#fff', 'יחידות', 7.6, { weight: 700 })}
  ${T(73.2, 79.6, 5.8, '#fff', 'פיתות ישראליות', 38.6, { weight: 900 })}
  ${T(75, 85.2, 5.6, '#fff', 'טעימות במיוחד', 34.9, { weight: 900 })}
  ${T(32.2, 78.6, 2.9, '#fff', 'משקל יחידה:', 16, { weight: 700 })}${T(32.2, 83.2, 2.9, '#fff', 'כ-110 גר׳', 12, { weight: 700 })}
  ${chip(93.4, 107.2, 'עבודת יד')}${chip(60.3, 90.7, 'ללא חומרים משמרים')}${chip(33.6, 57.6, 'ללא צבעי מאכל')}
  <rect x="49.3" y="96.8" width="39.5" height="9.8" rx="1.4" fill="none" stroke="#fff" stroke-width=".6"/>
  ${T(69, 101.4, 4.4, '#fff', 'מאפיית ברנולי', 30, { weight: 900 })}${T(69, 105.2, 2.6, '#fff', 'בריאות | טריות | טעם', 22, { weight: 600 })}
  ${wheat(33.2, 101.4, 1, '#fff')}${wheat(102.2, 101.4, 1, '#fff')}`;
  return pitaBag({ print });
}

// ---------------------------------------------------------------- flour (Dagan, Sugat)

const FX0 = 38;
const FX1 = 82;
const FYT = 30;
const FYB = 122;
const FDX = 9;
const FDY = 4;

/**
 * A standing 1 kg flour pack in 3/4 view: the front and the narrow side
 * gusset (its art is drawn on a 20-wide strip from x FX1 and skewed on, like
 * the cereal box), with the closed top (`top`: folded paper or crumpled
 * plastic) drawn first.
 */
function flourBag(o: { front: string; frontFill: string; side: string; sideFill: string; top: string; defs?: string }) {
  const a = FDX / 20;
  const skew = `matrix(${a} ${-FDY / 20} 0 1 ${+(FX1 - FX1 * a).toFixed(2)} ${+((FX1 * FDY) / 20).toFixed(2)})`;
  const front = `M${FX0} ${FYT}H${FX1}V${FYB}H${FX0}Z`;
  const side = `M${FX1} ${FYT}L${FX1 + FDX} ${FYT - FDY}V${FYB - FDY}L${FX1} ${FYB}Z`;
  return `<defs>${shade('fsh', 0.05, 0.1)}<clipPath id="ffr"><path d="${front}"/></clipPath><clipPath id="fsd"><path d="${side}"/></clipPath>${o.defs ?? ''}</defs>
  ${o.top}
  <path d="${side}" fill="${o.sideFill}"/>
  <g clip-path="url(#fsd)"><g transform="${skew}">${o.side}</g><path d="${side}" fill="#000" opacity=".14"/></g>
  <path d="${front}" fill="${o.frontFill}"/>
  <g clip-path="url(#ffr)">${o.front}</g>
  <path d="${front}" fill="url(#fsh)"/>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** An ear of wheat drawn as outlines (kernels, stalk, whiskers), tip up before turning by `ang`. */
const earLine = (x: number, y: number, ang: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${s})" fill="none" stroke="${c}" stroke-width="${+(0.5 / s).toFixed(2)}" stroke-linecap="round"><path d="M0 9V-6M0 -6.2C-.9 -5 -.9 -3.6 0 -2.8C.9 -3.6 .9 -5 0 -6.2ZM-.4 -2.4C-1.9 -3 -2.7 -2 -2.8 -.8C-1.6 -.5 -.7 -1.1 -.4 -2.4ZM.4 -2.4C1.9 -3 2.7 -2 2.8 -.8C1.6 -.5 .7 -1.1 .4 -2.4ZM-.4 .6C-1.9 0 -2.7 1 -2.8 2.2C-1.6 2.5 -.7 1.9 -.4 .6ZM.4 .6C1.9 0 2.7 1 2.8 2.2C1.6 2.5 .7 1.9 .4 .6ZM-.4 3.6C-1.9 3 -2.7 4 -2.8 5.2C-1.6 5.5 -.7 4.9 -.4 3.6ZM.4 3.6C1.9 3 2.7 4 2.8 5.2C1.6 5.5 .7 4.9 .4 3.6ZM-2.6 -1.4L-5 -4.4M2.6 -1.4L5 -4.4M-2.6 1.6L-5.2 -1.4M2.6 1.6L5.2 -1.4M0 -6.4V-9"/></g>`;

/**
 * Dagan "קמח חיטה לבן בהיר" 1 kg (Stibel; photos: front + label): paper
 * bag with a folded white top; royal blue band with the white name, yellow
 * middle with the Dagan emblem (an arch with a wheat sheaf, the "DAGAN"
 * ribbon, "דגן" and a triangle), the chef in his hat beside a bundt cake
 * with white icing on a plate, "1 ק״ג" in the blue band at the bottom.
 */
function daganFlour() {
  // Measured on the photo as parts of the front (fx 0..0.7 = the front face, fy from the top of the blue).
  const X = (fx: number) => +(FX0 + 62.86 * fx).toFixed(1);
  const Y = (fy: number) => +(FYT + 92 * fy).toFixed(1);
  const navy = '#1f2c78';
  const yellow = '#f4c414';
  const top = `<path d="M${FX0} ${FYT}V17.5H${FX1}L${FX1 + FDX} 13.5V${FYT - FDY}L${FX1} ${FYT}Z" fill="#f7f4ee"/>
  <path d="M${FX1} 17.5L${FX1 + FDX} 13.5V${FYT - FDY}L${FX1} ${FYT}Z" fill="#000" opacity=".1"/>
  <path d="M${FX0 + 1} 22.6H${FX1 - 1}" stroke="#ddd6c8" stroke-width="1.4"/>
  <path d="M${FX0} 21.6H${FX1}L${FX1 + FDX} 17.6" fill="none" stroke="${INK}" stroke-width=".7" opacity=".5"/>
  <path d="M${FX1} 17.5V${FYT}" stroke="${INK}" stroke-width="1.2"/>
  <path d="M${FX0} ${FYT}V17.5H${FX1}L${FX1 + FDX} 13.5V${FYT - FDY}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  const front = `<path d="M${X(0)} ${Y(0.3)}L${X(0.38)} ${Y(0.27)}L${X(0.7)} ${Y(0.31)}V${Y(0.865)}H${X(0)}Z" fill="${yellow}"/>
  ${T(X(0.34), Y(0.16), 8.4, '#fff', 'קמח חיטה', 35.2, { weight: 800 })}
  ${T(X(0.345), Y(0.245), 8.4, '#fff', 'לבן בהיר', 32.6, { weight: 800 })}
  <path d="M${X(0.05)} ${Y(0.468)}H${X(0.285)}L${X(0.167)} ${Y(0.535)}Z" fill="${yellow}" stroke="${navy}" stroke-width=".7" stroke-linejoin="round"/>
  <path d="M${X(0.06)} ${Y(0.432)}C${X(0.06)} ${Y(0.372)} ${X(0.11)} ${Y(0.352)} ${X(0.167)} ${Y(0.352)}C${X(0.225)} ${Y(0.352)} ${X(0.275)} ${Y(0.372)} ${X(0.275)} ${Y(0.432)}Z" fill="${yellow}" stroke="${navy}" stroke-width=".8"/>
  ${wheat(X(0.167), Y(0.405), 0.95, navy)}<g transform="rotate(-28 ${X(0.135)} ${Y(0.425)})">${wheat(X(0.135), Y(0.41), 0.75, navy)}</g><g transform="rotate(28 ${X(0.2)} ${Y(0.425)})">${wheat(X(0.2), Y(0.41), 0.75, navy)}</g>
  <g transform="rotate(-32 ${X(0.03)} ${Y(0.43)})">${wheat(X(0.03), Y(0.41), 0.8, navy)}</g><g transform="rotate(32 ${X(0.305)} ${Y(0.43)})">${wheat(X(0.305), Y(0.41), 0.8, navy)}</g>
  <path d="M${X(0.02)} ${Y(0.428)}H${X(0.315)}L${X(0.3)} ${Y(0.447)}L${X(0.315)} ${Y(0.466)}H${X(0.02)}L${X(0.035)} ${Y(0.447)}Z" fill="${navy}"/>
  ${T(X(0.167), Y(0.46), 2.9, '#fff', 'DAGAN', 11.5, { weight: 800 })}
  <rect x="${X(0.085)}" y="${Y(0.468)}" width="${+(X(0.25) - X(0.085)).toFixed(1)}" height="${+(Y(0.5) - Y(0.468)).toFixed(1)}" fill="${yellow}" stroke="${navy}" stroke-width=".6"/>
  ${T(X(0.167), Y(0.493), 2.9, navy, 'דגן', 6.4, { weight: 900 })}
  <ellipse cx="${X(0.2)}" cy="${Y(0.785)}" rx="12.6" ry="2.5" fill="#fff" stroke="${navy}" stroke-width=".8"/>
  <ellipse cx="${X(0.2)}" cy="${Y(0.78)}" rx="9.6" ry="1.4" fill="none" stroke="${navy}" stroke-width=".4" opacity=".6"/>
  <path d="M40.4 99.6C40 95 41.4 91.5 44.5 90.2C47.5 89 53.5 89 56.6 90.2C59.7 91.5 61.1 95 60.8 99.6C57 101.6 44.2 101.6 40.4 99.6Z" fill="#e07a32" stroke="${navy}" stroke-width=".7"/>
  <path d="M44.2 91V100.4M48.2 90V101M52.8 90V101.1M57 90.6V100.6" stroke="#b5521c" stroke-width="1"/>
  <path d="M42.2 93.2C43 90.8 45 89.6 50.6 89.4C56.2 89.6 58.3 90.8 59 93.2C58.4 94.4 57.8 96.6 57.2 94.4C56.4 95.4 55.6 97.6 55 94.8C53.4 95.6 52.6 98.2 51.8 95C50.4 95.6 49.6 97.4 48.8 95C47.4 95.6 46.6 98 45.8 94.8C45 95.6 44.2 97 43.6 94.6C43 95.2 42.4 95.6 42.2 93.2Z" fill="#fff" stroke="${navy}" stroke-width=".5"/>
  <ellipse cx="50.6" cy="90.5" rx="2.4" ry=".9" fill="#7a3a14"/>
  <path d="M53 113C53.6 106 57.6 102.4 63 101.2L69.4 104.6L75.8 101.2C79.2 102 81.4 103.6 82.6 105V113Z" fill="#fff" stroke="${navy}" stroke-width=".8" stroke-linejoin="round"/>
  <path d="M63 101.2L66 109.6M75.8 101.2L73 109.6" fill="none" stroke="${navy}" stroke-width=".5"/>
  <path d="M66.4 103.2L69.4 104.6L66.4 106ZM72.4 103.2L69.4 104.6L72.4 106Z" fill="${navy}"/>
  <path d="M66.6 99.8L67 103.6L69.4 104.6L71.8 103.6L72.2 99.8Z" fill="#f3c9ad" stroke="${navy}" stroke-width=".6"/>
  <ellipse cx="${X(0.52)}" cy="${Y(0.69)}" rx="6.4" ry="8" fill="#f3c9ad" stroke="${navy}" stroke-width=".8"/>
  <path d="M74.6 87.6C77.6 88.6 78.4 92 77.4 95.4C76.8 92.6 75.8 90.4 74.6 89.6Z" fill="${navy}"/>
  <path d="M66.4 92.4C67.2 91.8 68.2 91.8 68.8 92.4M71.6 92.2C72.4 91.6 73.4 91.6 74 92.2" fill="none" stroke="${navy}" stroke-width=".55" stroke-linecap="round"/>
  <path d="M70.2 93.4L69.6 96.6H70.8" fill="none" stroke="${navy}" stroke-width=".45" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M67.2 98.4C68.2 97.4 69.4 97.4 70.2 98C71 97.4 72.2 97.4 73.2 98.4C72 98.2 71 98.4 70.2 98.8C69.4 98.4 68.4 98.2 67.2 98.4Z" fill="${navy}"/>
  <path d="M68.4 99.8C69.4 100.4 70.6 100.4 71.6 99.8" fill="none" stroke="${navy}" stroke-width=".45" stroke-linecap="round"/>
  <path d="M64.4 88.2V83.4C60.6 82.4 60 77.8 62.6 75.6C62 71.6 66.4 69 69.6 71C72.2 68.2 77.6 68.8 78.4 72.6C82 72.6 83.2 77.4 80.6 79.6C81.4 81.4 80 83 77.6 83.4V88.2Z" fill="#fff" stroke="${navy}" stroke-width=".8" stroke-linejoin="round"/>
  <path d="M67 83.6V79.4M70.6 83.6V78.8M74.2 83.6V79.4M64.4 85.6H77.6" fill="none" stroke="${navy}" stroke-width=".45" opacity=".7"/>
  ${T(X(0.345), Y(0.965), 3.3, '#fff', '1 ק״ג', 9.4, { weight: 800 })}`;
  const side = `<rect x="${FX1}" y="57" width="20" height="53" fill="${yellow}"/>
  <path d="M86.4 62V104M90 62V100M93.6 66V104M97.2 62V96" stroke="${navy}" stroke-width=".9" stroke-dasharray="3 .8" opacity=".75"/>
  <circle cx="92" cy="114.6" r="3.2" fill="none" stroke="#fff" stroke-width=".7"/>`;
  return flourBag({ front, frontFill: '#2d40a0', side, sideFill: '#2d40a0', top });
}

/**
 * Sugat "קמח חיטה לבן" 1 kg (made by Stibel; photos: front + label): white
 * plastic pack with a crumpled top, teal outline drawings of wheat on the
 * white, a wide teal band with the red "סוגת" logo (gold swoosh), the
 * name in thin white letters, the red "ללא צורך בניפוי" pill, two small
 * lines, "1 ק״ג" and the black Stibel diamond.
 */
function sugatFlour() {
  // Measured on the photo as parts of the front (fx 0.03..0.86 = the front face, fy 0.22..0.97).
  const X = (fx: number) => +(FX0 + 53 * (fx - 0.03)).toFixed(1);
  const Y = (fy: number) => +(FYT + 122.7 * (fy - 0.22)).toFixed(1);
  const teal = '#3fc0c3';
  const red = '#d71f27';
  const top = `<path d="M${FX0} ${FYT}V18.8C42 17.4 46 18.6 50 17.2C54 15.8 58 17.4 62 16C66 14.8 70 16.4 74 15.2C77 14.4 80 14.8 ${FX1} 14.2L${FX1 + FDX} 11.4V${FYT - FDY}L${FX1} ${FYT}Z" fill="#f2fafa"/>
  <path d="M${X(0.41)} ${FYT}V16.6C62 16 66 14.8 70 16.4C73 15.6 76 14.6 ${FX1} 14.2V${FYT}Z" fill="${teal}" opacity=".85"/>
  <path d="M${FX1} 14.2L${FX1 + FDX} 11.4V${FYT - FDY}L${FX1} ${FYT}Z" fill="#000" opacity=".08"/>
  <path d="M42 29L45.6 19.4M50.6 29.4L53.2 18.4M64 29.4L62.4 17.4M72.6 29L75.6 16.6M86.4 26.4L88 13.6" stroke="#fff" stroke-width=".8" opacity=".7"/>
  <path d="M46 29.4L48.6 21M68.4 29.4L68 19.6" stroke="#2a9ea1" stroke-width=".6" opacity=".6"/>
  <path d="M${FX1} 14.2V${FYT}" stroke="${INK}" stroke-width="1.2"/>
  <path d="M${FX0} ${FYT}V18.8C42 17.4 46 18.6 50 17.2C54 15.8 58 17.4 62 16C66 14.8 70 16.4 74 15.2C77 14.4 80 14.8 ${FX1} 14.2L${FX1 + FDX} 11.4V${FYT - FDY}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  const front = `${earLine(42.8, 40, 50, 1, teal)}${earLine(51.3, 64.4, 55, 1.15, teal)}${earLine(52.3, 84, 40, 1.1, teal)}${earLine(49.7, 101.2, 45, 1.05, teal)}${earLine(38.6, 70.5, 30, 1, teal)}${earLine(39.8, 113.4, 35, 1, teal)}
  <path d="M${X(0.41)} ${FYT}H${FX1}V${FYB}H${X(0.41)}Z" fill="${teal}"/>
  <path d="M${X(0.82)} ${FYT}H${FX1}V${FYB}H${X(0.82)}Z" fill="#fff" opacity=".28"/>
  <rect x="${X(0.307)}" y="${Y(0.294)}" width="25.3" height="16.1" rx=".8" fill="${red}" stroke="#9e1218" stroke-width=".4"/>
  <path d="M${X(0.32)} ${Y(0.395)}C${X(0.45)} ${Y(0.428)} ${X(0.64)} ${Y(0.43)} ${X(0.775)} ${Y(0.385)}" fill="none" stroke="#c9a24a" stroke-width="1.3"/>
  ${T(X(0.545), Y(0.383), 12.5, '#fff', 'סוגת', 19.6, { weight: 900 })}
  ${T(66.6, 63.3, 6, '#fff', 'קמח', 7.1, { weight: 400 })}
  ${T(66.1, 69.3, 6, '#fff', 'חיטה', 8.4, { weight: 400 })}
  ${T(67.2, 75.2, 6, '#fff', 'לבן', 5.8, { weight: 400 })}
  <rect x="61.2" y="77" width="16.4" height="4.5" rx="1" fill="${red}"/>
  ${T(69.4, 80.2, 2.7, '#fff', 'ללא צורך בניפוי', 13.2, { weight: 700 })}
  ${T(69.6, 87.7, 1.9, '#fff', 'אין צורך בניפוי כל עוד', 14, { weight: 600 })}
  ${T(69, 90.4, 1.9, '#fff', 'האריזה אטומה ובמילוי אוויר', 17.6, { weight: 600 })}
  ${T(68.6, 95.6, 3.2, '#fff', '1 ק״ג', 4.6, { weight: 600 })}
  <path d="M72.3 100.4L78.7 106.6L72.3 112.8L65.9 106.6Z" fill="#1d3326" stroke="#fff" stroke-width=".5" stroke-linejoin="round"/>
  <path d="M72.3 101.6L77.5 106.6L72.3 111.6L67.1 106.6Z" fill="none" stroke="#fff" stroke-width=".35"/>
  ${wheat(72.3, 105, 0.7, '#f2c230')}<g transform="rotate(-24 70.6 105.6)">${wheat(70.6, 105.2, 0.6, '#f2c230')}</g><g transform="rotate(24 74 105.6)">${wheat(74, 105.2, 0.6, '#f2c230')}</g>
  <rect x="68.4" y="107.6" width="7.8" height="2.3" fill="#f2c230"/>
  ${T(72.3, 109.4, 1.9, '#1d3326', 'שטיבל', 6.4, { weight: 800 })}
  <path d="M40.4 34.6C46 32.4 52 33 56.4 35.8M41 116.4C44 114.2 47.6 113.6 51 114.4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`;
  const side = `${earLine(91, 52, 25, 1.25, teal)}${earLine(94, 84, 35, 1.2, teal)}
  <path d="M86 40H98M86 42.4H96" stroke="#4a4a4a" stroke-width=".7" stroke-dasharray="1.2 .5" opacity=".6"/>`;
  return flourBag({ front, frontFill: '#fbfefe', side, sideFill: '#f6fbfb', top });
}

const BLUE5: Farm = { sky: ['#1a4aa0', '#2f86d6'], hill: ['#8dc63f', '#3f9c3a'], tree: ['#6cb33f', '#3f8f34'] };
const SKY3: Farm = { sky: ['#7cc8ec', '#b2e2f6'], hill: ['#86c540', '#3f9c3a'], tree: ['#6cb33f', '#4c9a35'] };
const LIME9: Farm = { sky: ['#9cc63a', '#a8cd44'], hill: ['#2f8a3c', '#1f6b34'], tree: ['#3e8a3f', '#2e6b30'] };

// ---------------------------------------------------------------- labneh (round tubs)

const fx2 = (v: number) => +v.toFixed(2);

/** A smooth line through the points (quadratic curves through the midpoints). */
function smooth(pts: [number, number][]) {
  let d = `M${fx2(pts[0][0])} ${fx2(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    d += `Q${fx2(x)} ${fx2(y)} ${fx2((x + nx) / 2)} ${fx2((y + ny) / 2)}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return `${d}L${fx2(lx)} ${fx2(ly)}`;
}

/** A cow from the side, facing right, about 20 x 13 (hooves at y 12.8): a Holstein (white, black patches) or one colour. */
function cow(solid?: string) {
  const body =
    'M3 4.2Q3 2.4 5 2.4H13.6Q15 2.4 15.6 3.2L17.4 2.2Q18.4 1.6 19.2 2.4L20 4.6Q20.4 6 19.2 6.4L17.2 6.6Q16.6 7.4 15.8 7.6V12.8H14.4V9.2H13.4V12.8H12V9H6.8V12.8H5.4V9.2H4.4V12.8H3V8.4Q2.6 6.6 3 4.2Z';
  const c = solid ?? '#222';
  const tail = `<path d="M3.2 3.6Q1.2 4.4 1.4 8.4" stroke="${c}" stroke-width=".6" fill="none" stroke-linecap="round"/><path d="M16.4 2.6L16 1M17.8 2.1L18.2 .6" stroke="${c}" stroke-width=".6" stroke-linecap="round"/>`;
  if (solid) return `${tail}<path d="${body}" fill="${solid}"/>`;
  return `${tail}<path d="${body}" fill="#fff" stroke="#222" stroke-width=".55" stroke-linejoin="round"/>
    <path d="M6 2.4Q8.6 3.2 8 5.6Q6.8 7.4 4.4 6.6Q3.4 4.4 4.4 2.8ZM10.6 2.4H13Q13.2 4.6 11.8 5.6Q10.2 5.2 10.6 2.4ZM15.4 3.4L17.4 2.2Q18.6 1.6 19.2 2.6L19.4 4.2Q17.6 4.6 16.6 6.4Q15.6 5.6 15.4 3.4Z" fill="#222"/>
    <path d="M7.6 9Q8.6 10.4 9.8 9" fill="#f2b8b0" stroke="#222" stroke-width=".35"/>`;
}

/**
 * Rama "לבנה אלהנא" 800 g: a wide white tub, the labneh seen through the
 * clear lid; blue sky band with white clouds and a sun, kashrut stamps, the
 * yellow "ראמה" box under a red "מחלבת" tab, a purple 5% circle, the red
 * name, green hills with three Holsteins, a cowshed and a tree.
 */
function ramaLabneh() {
  const geo = { lidY: 31, ry: 15, band: 6, botY: 104, brx: 51, bry: 8.5 };
  const { y, band } = tubPrint(geo);
  // Measured on the photo (fx, fy across the front), scaled onto the tub.
  const X = (fx: number) => fx2(9 + (fx - 0.105) * 124.6);
  const Yc = (fy: number) => fx2(52 + (fy - 0.2) * 77.6);
  const P = (fx: number, fy: number): [number, number] => [X(fx), y(X(fx), Yc(fy))];
  const RED = '#d8262c';
  const BRN = '#4a2a12';
  const INKD = '#15240f';
  const clouds = [[0.1, 5.6], [0.17, 4.4], [0.24, 5.8], [0.31, 4.2], [0.38, 5], [0.45, 4], [0.52, 4.8], [0.59, 4.2], [0.66, 5.2], [0.73, 4.4], [0.8, 5.6], [0.87, 4.2], [0.94, 5.2], [1, 4.6]]
    .map(([fx, r]) => {
      const [x, cy] = P(fx, 0.445);
      return `<circle cx="${x}" cy="${cy}" r="${r}"/>`;
    })
    .join('');
  const [sx, sy] = P(0.335, 0.475);
  const ray = (r: number, a: number) => `${fx2(sx + r * Math.cos(a))} ${fx2(sy + r * Math.sin(a))}`;
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return `M${ray(4.8, a - 0.14)}L${ray(i % 2 ? 7.8 : 9.8, a)}L${ray(4.8, a + 0.14)}Z`;
  }).join('');
  const sun = `<path d="${rays}" fill="#f1bd1d"/><circle cx="${sx}" cy="${sy}" r="4.3" fill="#f6c623"/><circle cx="${sx}" cy="${sy}" r="3.3" fill="#fde7a2"/>
    <path d="M${sx} ${sy}m-.3 .4a.9 .9 0 0 1 1.2 -1.2a1.8 1.8 0 0 1 .8 2.5a2.6 2.6 0 0 1 -3.4 .5" stroke="#e5a613" stroke-width=".6" fill="none" stroke-linecap="round"/>`;
  const hill = (pts: [number, number][], fill: string) => `<path d="${smooth(pts.map(([a, b]) => P(a, b)))}L132 128L-4 128Z" fill="${fill}"/>`;
  const hills =
    hill([[0, 0.725], [0.12, 0.715], [0.25, 0.705], [0.38, 0.722], [0.5, 0.735], [0.62, 0.728], [0.74, 0.705], [0.84, 0.69], [0.93, 0.7], [1.04, 0.72]], '#66ae40') +
    hill([[0, 0.87], [0.15, 0.865], [0.3, 0.9], [0.45, 0.905], [0.58, 0.88], [0.72, 0.87], [0.86, 0.885], [1.04, 0.87]], '#3f8c30');
  // the cowshed (X 50.7-87.5, roof Yc(.735) to base Yc(.86)) and the tree
  const [b0, b1] = [Yc(0.735), Yc(0.86)];
  const e = fx2(b0 + 3);
  const posts = [63, 67.6, 72.2, 76.8, 81.4].map((x) => `M${x} ${e}V${b1}`).join('');
  const shed = `<path d="M58.6 ${e}H86.4V${b1}H58.6Z" fill="#2e2e2c"/>
    <path d="M50.8 ${e}L54.6 ${b0}L58.6 ${e}V${b1}H50.8Z" fill="#fff" stroke="#222" stroke-width=".5" stroke-linejoin="round"/><rect x="53.4" y="${fx2(b1 - 4.6)}" width="2.6" height="4.6" fill="#2e2e2c"/>
    <path d="M54.6 ${b0}H84.4L88 ${e}H58.6Z" fill="#ecebe4" stroke="#222" stroke-width=".5" stroke-linejoin="round"/>
    <path d="${posts}" stroke="#fff" stroke-width=".7"/><path d="M58.6 ${fx2(b1 - 3.2)}H86.4M58.6 ${fx2(b1 - 1.4)}H86.4" stroke="#fff" stroke-width=".55"/>
    <path d="M58.6 ${e}H86.4V${b1}H58.6Z" fill="none" stroke="#222" stroke-width=".45"/>`;
  const [tx, ty] = P(0.82, 0.73);
  const tb = y(tx, Yc(0.86));
  const tree = `<path d="M${tx} ${fx2(ty + 2)}V${tb}" stroke="#3a2a1a" stroke-width="1.1"/>
    <g transform="translate(${tx} ${ty}) scale(1.25)"><path d="M-5 .6Q-5.8 -3.4 -2 -4Q0 -5.6 2.4 -3.8Q5.8 -2.6 4.8 .8Q4 3.6 0 3.2Q-4.2 3.6 -5 .6Z" fill="#5aa83a" stroke="#1d3a12" stroke-width=".45"/><path d="M-2.4 -1.6Q-1 -2.8 .6 -2.2M1.4 .4Q2.6 -.2 3 -1.4" stroke="#2f6b22" stroke-width=".35" fill="none"/></g>`;
  const cows = ([[0.225, 0.785, -1], [0.345, 0.79, -1], [0.29, 0.885, 1]] as const)
    .map(([fx, fy, dir]) => {
      const [x, cy] = P(fx, fy);
      return `<g transform="translate(${x} ${cy}) scale(${dir * 0.6} .6) translate(-11 -7)">${cow()}</g>`;
    })
    .join('');
  // kashrut stamps on the left, the logo box, the fat circle, the name
  const [k1x, k1y] = P(0.205, 0.457);
  const [k2x, k2y] = P(0.205, 0.572);
  const [k3x, k3y] = P(0.205, 0.648);
  const crest = `M-3 2.8V-1.2Q-3 -2.6 -1.5 -2.6Q0 -4 1.5 -2.6Q3 -2.6 3 -1.2V2.8Z`;
  const stamps = `<g transform="translate(${k1x} ${k1y})"><path d="${crest}" fill="#fff" stroke="#3a3a3a" stroke-width=".45"/><path d="M-1.8 -.6H1.8M-1.8 .9H1.8" stroke="#3a3a3a" stroke-width=".4" stroke-dasharray=".8 .3"/></g>
    ${stamp(k2x, k2y, 5.6, 7, '#3a3a3a')}${T(k3x, fx2(k3y + 1), 1.9, '#3a3a3a', 'חלבי', 3.6, { weight: 700 })}`;
  const [lx, ly] = P(0.5315, 0.4945);
  const logo = `<path d="${rbox(lx - 13.15, ly - 6.3, 26.3, 12.6, 2.4)}" fill="#f5c21b" stroke="${BRN}" stroke-width="1.2"/>
    <path d="${rbox(lx - 11.7, ly - 4.9, 23.4, 9.8, 1.4)}" fill="none" stroke="${BRN}" stroke-width=".35"/>
    ${T(lx, fx2(ly + 3.2), 8.8, BRN, 'ראמה', 20.4, { weight: 900 })}
    <path d="${rbox(lx - 7, ly - 10.3, 11.1, 4.9, 1.2)}" fill="${RED}"/>${T(fx2(lx - 1.45), fx2(ly - 6.8), 3.3, '#fff', 'מחלבת', 8.2, { weight: 700 })}`;
  const [px, py] = P(0.8, 0.535);
  const fat = `<circle cx="${px}" cy="${py}" r="5.9" fill="#5b2a7c" stroke="#f2c64a" stroke-width=".7"/>
    ${T(fx2(px + 0.2), fx2(py + 0.6), 4.6, '#fff', '5%', 6, { weight: 700 })}${T(px, fx2(py + 3.7), 2.4, '#fff', 'שומן', 4.6, { weight: 700 })}`;
  const [nx, ny] = P(0.5225, 0.697);
  const [wx, wy] = P(0.875, 0.875);
  const body = `<defs>${shade('rs', 0.16, 0.24)}</defs>
    <path d="${band(Yc(0.395), Yc(0.76))}" fill="#fff"/><path d="${band(Yc(0.262), Yc(0.415))}" fill="#1f5fae"/>
    <g fill="#fff">${clouds}</g>${sun}${hills}${shed}${tree}${cows}${stamps}${logo}${fat}
    ${T(nx, ny, 10.4, RED, 'לבנה אלהנא', 53, { weight: 900 })}
    ${T(X(0.56), Yc(0.955), 2.8, INKD, 'מחלב בקר מפוסטר', 22, { weight: 600 })}${T(wx, wy, 2.6, INKD, '800 גרם', 7.4, { weight: 700 })}
    <rect x="0" y="30" width="128" height="98" fill="url(#rs)"/>`;
  const lid = `<circle r="60" fill="#f7f3e8"/><path d="M-34 -6Q-20 -26 8 -20Q32 -12 28 6Q22 24 -4 22Q-26 18 -22 2Q-18 -10 2 -8Q16 -6 12 4" stroke="#e5dcc6" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M-44 14Q-36 30 -12 34M30 26Q40 18 44 4" stroke="#ebe3d0" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return roundTub({ body, lid, geo, inner: ['#f7f3e8', '#c9d3db'] });
}

/**
 * Jacobs Farm "לאבנה" 500 g: dark brown double-rim lid with its white print,
 * plaid (white, blue, brown) top and bottom, a dark band with dotted lines,
 * the round brown "משק יעקבס" logo, the name, and a farmer, a child and a
 * cow on the bottom plaid.
 */
function jacobsLabneh() {
  const geo = { lidY: 22, ry: 13, band: 12, botY: 111, brx: 43.5, bry: 8, bw: 49.7 };
  const { y, arc, band, half } = tubPrint(geo);
  const X = (gx: number) => fx2(64 + (gx - 0.497) * 117);
  const Yc = (gy: number) => fx2(47 + (gy - 0.07) * 78.7);
  const P = (gx: number, gy: number): [number, number] => [X(gx), y(X(gx), Yc(gy))];
  const BRN = '#3e2a22';
  // plaid: stripes around the tub (closer together toward the sides) and along it
  const V: [number, number, string][] = [[0, 1.1, '#6d9ad8'], [1.9, 0.35, '#6d9ad8'], [3.8, 0.6, '#97775f'], [5.9, 0.3, '#3f68a6'], [7.6, 1.4, '#c3d8f1']];
  const R = half(47);
  let plaid = '';
  for (let u = -R * 1.56; u < R * 1.56; u += 10)
    for (const [o, w, c] of V) {
      const th = (u + o) / R;
      if (Math.abs(th) > 1.5) continue;
      const xt = 64 + half(47) * Math.sin(th);
      const xb = 64 + half(119) * Math.sin(th);
      plaid += `<path d="M${fx2(xt)} ${fx2(y(xt, 47) - 3)}L${fx2(xb)} ${fx2(y(xb, 119) + 3)}" stroke="${c}" stroke-width="${fx2(w * Math.cos(th))}" opacity=".85"/>`;
    }
  const H: [number, number, string][] = [[0.1, 1.1, '#6d9ad8'], [0.13, 0.35, '#97775f'], [0.158, 1.2, '#c3d8f1'], [0.18, 0.3, '#3f68a6'], [0.812, 1.1, '#6d9ad8'], [0.84, 0.35, '#97775f'], [0.868, 1.3, '#c3d8f1'], [0.897, 0.3, '#3f68a6'], [0.924, 1.1, '#6d9ad8'], [0.952, 0.45, '#97775f']];
  plaid += H.map(([gy, w, c]) => `<path d="${arc(Yc(gy))}" stroke="${c}" stroke-width="${w}" fill="none" opacity=".85"/>`).join('');
  const seg = (gx0: number, gx1: number, gy: number) => {
    const [x0, x1, yc] = [X(gx0), X(gx1), Yc(gy)];
    const xm = (x0 + x1) / 2;
    const [y0, y1, ym] = [y(x0, yc), y(x1, yc), y(xm, yc)];
    return `M${x0} ${y0}Q${fx2(xm)} ${fx2(2 * ym - (y0 + y1) / 2)} ${x1} ${y1}`;
  };
  const dots = (gy: number) => `<path d="${arc(Yc(gy))}" stroke="#fff" stroke-width=".55" stroke-dasharray=".05 1.25" stroke-linecap="round" fill="none"/>`;
  const [lx, ly] = P(0.272, 0.406);
  const ring = 'JACOBS FARM'
    .split('')
    .map((ch, i, a) => (ch === ' ' ? '' : `<g transform="rotate(${fx2(-62 + (124 * i) / (a.length - 1))})">${T(0, -11.2, 2.4, '#fff', ch, ch === 'M' ? 1.9 : 1.4, { weight: 400 })}</g>`))
    .join('');
  const logo = `<g transform="translate(${lx} ${ly}) scale(.92 1)"><circle r="16.2" fill="${BRN}"/><circle r="14.8" fill="none" stroke="#fff" stroke-width=".5"/><circle r="13.8" fill="none" stroke="#fff" stroke-width=".25"/>${ring}
    <path d="M-3.6 -3.4V-6.6L-2 -9L-.4 -6.6V-3.4ZM-.4 -6L3.8 -6.6L4.6 -5V-3.4H-.4M-2.4 -3.4V-5H-1.6V-3.4M1.2 -4.8H2.4V-3.4" fill="none" stroke="#fff" stroke-width=".45" stroke-linejoin="round"/>
    ${T(0, 0.4, 3.6, '#fff', 'משק', 7, { weight: 700 })}${T(0, 6.9, 6.6, '#fff', 'יעקבס', 20, { weight: 900 })}${T(0, 10.7, 2, '#fff', 'Since 1996', 7.6, { weight: 400, font: SCRIPT })}</g>`;
  const [nx, ny] = P(0.539, 0.468);
  const [fx, fy] = P(0.548, 0.624);
  const [qx, qy] = P(0.611, 0.624);
  const [cx, cy] = P(0.543, 0.727);
  // the farmer, the child and the cow (black), standing on the bottom plaid
  const feet = y(X(0.57), Yc(0.928));
  const BLK = '#16130f';
  const person = (x: number, s: number, hat: boolean) =>
    `<g transform="translate(${x} ${feet}) scale(${s})">${hat ? '<path d="M-1 -10.4H1V-9.4H1.7V-8.9H-1.7V-9.4H-1Z"/>' : ''}<circle cy="-7.7" r="1"/><path d="M-1.5 -6.5H1.5L1.7 -2.8H1V0H.25V-2.8H-.25V0H-1V-2.8H-1.7Z"/></g>`;
  const people = `<g fill="${BLK}">${person(X(0.515), 0.92, true)}${person(X(0.5415), 0.78, false)}</g>
    <g transform="translate(${X(0.5975)} ${feet}) scale(-.48 .6) translate(-11 -12.8)">${cow(BLK)}</g>`;
  const body = `<defs>${shade('js', 0.2, 0.3)}${grad('jr', [[0, '#2a1b16'], [0.28, '#5c4239'], [0.6, '#3e2a23'], [1, '#22160f']])}</defs>
    <rect x="0" y="20" width="128" height="108" fill="#f3f5f8"/>${plaid}
    <path d="${band(Yc(0.962), 126)}" fill="#e6e9ee"/>
    <path d="${band(Yc(0.195), Yc(0.788))}" fill="#1f2623"/>${dots(0.262)}${dots(0.763)}
    ${logo}${T(nx, ny, 6.6, '#fff', 'לאבנה', 20.8, { weight: 500 })}
    <path d="${seg(0.422, 0.639, 0.529)}${seg(0.422, 0.639, 0.542)}" stroke="#fff" stroke-width=".35" fill="none"/>
    ${T(fx, fy, 3.9, '#fff', 'שומן', 8.6, { weight: 500 })}${T(qx, qy, 3.9, '#fff', '5%', 3.6, { weight: 500 })}
    ${T(cx, cy, 3.8, '#fff', 'תכולה: 500 גרם', 20.4, { weight: 500 })}${people}
    <rect x="0" y="20" width="128" height="108" fill="url(#js)"/>`;
  const lid = `<circle r="40" fill="none" stroke="#fff" stroke-width="2"/><circle r="35.5" fill="none" stroke="#fff" stroke-width=".9"/>
    ${T(0, 8, 22, '#fff', 'לאבנה', 46, { weight: 800 })}
    <path d="M-6 -20V-26L-3 -30L0 -26V-20ZM0 -25L7 -26L8.4 -23V-20H0" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
    ${T(0, 23, 6, '#fff', 'משק יעקבס', 28, { weight: 700 })}`;
  return roundTub({ body, lid, geo, lidFill: '#4a332b', rimFill: 'url(#jr)', groove: true, inner: ['#3b2720', '#271913'], shine: 0.35 });
}

// ---------------------------------------------------------------- canned tuna

/** A smooth closed shape through the points (quadratic curves through the midpoints). */
function blob(pts: [number, number][]) {
  const mid = (a: [number, number], b: [number, number]) => `${fx2((a[0] + b[0]) / 2)} ${fx2((a[1] + b[1]) / 2)}`;
  let d = `M${mid(pts[pts.length - 1], pts[0])}`;
  pts.forEach((p, i) => (d += `Q${fx2(p[0])} ${fx2(p[1])} ${mid(p, pts[(i + 1) % pts.length])}`));
  return `${d}Z`;
}

/** A curly lettuce leaf: an ellipse (cx, cy, rx, ry, turned `a` degrees) with `n` frills on its edge. */
function frill(cx: number, cy: number, rx: number, ry: number, a: number, n: number, deep = 0.16) {
  const t = (a * Math.PI) / 180;
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const th = (i / (n * 2)) * 2 * Math.PI;
    const k = i % 2 ? 1 - deep : 1;
    const x = rx * k * Math.cos(th);
    const y = ry * k * Math.sin(th);
    pts.push([cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)]);
  }
  return blob(pts);
}

/** A five-point star around x,y (outer radius r, turned `a` degrees). */
function star5(x: number, y: number, r: number, a = 0) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const rr = i % 2 ? r * 0.42 : r;
    const t = ((a - 90 + i * 36) * Math.PI) / 180;
    return `${fx2(x + rr * Math.cos(t))} ${fx2(y + rr * Math.sin(t))}`;
  });
  return `M${pts.join('L')}Z`;
}

/** The 4-can sleeve's front: x 9..107, y 46.5..90.5 (a 4 x 160 g sleeve is 2.2 : 1, two cans wide). */
const SX0 = 9;
const SX1 = 107;
const SYT = 46.5;
const SYB = 90.5;
/** Two cans deep: the top goes back 12 to the right and 9 up. */
const SDX = 12;
const SDY = 9;
/** A fraction of the front's width -> x in the drawing (the caps). */
const sx = (fx: number) => fx2(SX0 + (SX1 - SX0) * fx);

/** The sleeve's die-cut caps over the cans on its top and bottom edges. */
interface Caps {
  /** Each cap from fraction a to b of the width. */
  at: [number, number][];
  /** How far a cap sticks out; `round` = an arc (StarKist), else a flat tab with sloped ends. */
  h: number;
  round?: boolean;
}

/** The top edge left -> right, or with `back` right -> left; `up` = the caps rise (top edge), else they hang (bottom edge); `o` shifts it (the back of the top). */
function capEdge(c: Caps, y: number, up: boolean, back = false, o: [number, number] = [0, 0]) {
  const yy = fx2(y + o[1]);
  const out = fx2(yy + (up ? -c.h : c.h));
  return (back ? [...c.at].reverse() : c.at)
    .map(([a, b]) => {
      const [p, q] = back ? [fx2(sx(b) + o[0]), fx2(sx(a) + o[0])] : [fx2(sx(a) + o[0]), fx2(sx(b) + o[0])];
      if (c.round) {
        const half = Math.abs(q - p) / 2;
        const r = fx2((half * half + c.h * c.h) / (2 * c.h));
        return `H${p}A${r} ${r} 0 0 ${up !== back ? 1 : 0} ${q} ${yy}`;
      }
      const d = back ? -2 : 2;
      return `H${p}L${fx2(p + d)} ${out}H${fx2(q - d)}L${q} ${yy}`;
    })
    .join('');
}

/**
 * A sleeve of 4 tuna cans in 3/4 view: the printed front (`front`, drawn in
 * real coordinates and clipped to it, caps included), the top going back
 * over the cans (each cap makes a ridge) and the open right end with the
 * silver cans and their seams.
 */
function tunaSleeve(o: { caps: Caps; front: string; frontFill: string; topFill: string; defs?: string }) {
  const c = o.caps;
  const front = `M${SX0} ${SYT}${capEdge(c, SYT, true)}H${SX1}V${SYB}${capEdge(c, SYB, false, true)}H${SX0}Z`;
  const top = `M${SX0} ${SYT}${capEdge(c, SYT, true)}H${SX1}L${SX1 + SDX} ${SYT - SDY}${capEdge(c, SYT, true, true, [SDX, -SDY])}H${SX0 + SDX}Z`;
  const band = (y0: number, y1: number) => `M${SX1} ${fx2(y0)}L${SX1 + SDX} ${fx2(y0 - SDY)}V${fx2(y1 - SDY)}L${SX1} ${fx2(y1)}Z`;
  const side = band(SYT, SYB);
  const seam = (k: number) => `M${fx2(SX1 + SDX * k)} ${fx2(SYT + 1.6 - SDY * k)}V${fx2(SYB - 1.6 - SDY * k)}`;
  const ridge = c.at
    .map(([a, b]) =>
      c.round ? `M${fx2((sx(a) + sx(b)) / 2)} ${SYT - c.h}l${SDX} ${-SDY}` : `M${fx2(sx(a) + 2)} ${SYT - c.h}l${SDX} ${-SDY}M${fx2(sx(b) - 2)} ${SYT - c.h}l${SDX} ${-SDY}`,
    )
    .join('');
  return `<defs>${shade('tsh', 0.03, 0.1)}<clipPath id="tfr"><path d="${front}"/></clipPath>${o.defs ?? ''}</defs>
  <path d="${side}" fill="#3b3733"/>
  <path d="${band(SYT + 1.6, SYB - 1.6)}" fill="#a3a8ad"/><path d="${band(SYT + 8, SYT + 15)}" fill="#eef0f2" opacity=".85"/><path d="${band(SYB - 9, SYB - 1.6)}" fill="#767b80"/>
  <path d="${seam(0.04)}${seam(0.5)}${seam(0.96)}" stroke="#55595e" stroke-width=".9"/><path d="${seam(0.09)}${seam(0.55)}" stroke="#fafbfc" stroke-width=".5" opacity=".8"/>
  <path d="${band(SYT, SYT + 1.2)}" fill="${o.topFill}"/>
  <path d="${top}" fill="${o.topFill}"/>
  <path d="${ridge}" stroke="${c.round ? '#fff' : INK}" stroke-width="${c.round ? 0.9 : 0.5}" opacity="${c.round ? 0.55 : 0.35}" stroke-linecap="round"/>
  <path d="${front}" fill="${o.frontFill}"/>
  <g clip-path="url(#tfr)">${o.front}</g>
  <path d="${front}" fill="url(#tsh)"/>
  <path d="${top}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** A small blue tuna swimming left (about 9 x 4.6 from x,y): body, tail, fins, a light belly line and an eye. */
const tunaFish = (x: number, y: number) => `<g transform="translate(${x} ${y})">
  <path d="M.3 2.4C1.4 1 3.1 .4 4.9 .5C6.2 .6 7 1.2 7.6 1.9L9.2 .4L8.6 2.4L9.2 4.4L7.6 2.9C7 3.6 6.2 4.1 4.9 4.2C3.1 4.3 1.4 3.7 .3 2.4Z" fill="#2f6fc8"/>
  <path d="M3.6 .7L4.6 -.4L5.2 .6ZM4.2 4.1L5 4.9L5.4 4" fill="#2f6fc8"/>
  <path d="M1.3 2.9C2.8 3.5 4.7 3.6 6.6 3" stroke="#c4dcf7" stroke-width=".55" fill="none" stroke-linecap="round"/>
  <circle cx="1.6" cy="2" r=".42" fill="#fff"/><circle cx="1.55" cy="2" r=".2" fill="#1d1d1b"/></g>`;

/** A bowl of tuna salad (centre x,y, radius r): tuna chunks, broccoli, radish and cucumber slices, peas. Positions are fractions of r. */
function tunaSalad(x: number, y: number, r: number) {
  const P = (fx: number, fy: number): [number, number] => [fx2(x + fx * r), fx2(y + fy * r)];
  const jag = rng(7);
  const chunk = (fx: number, fy: number, s: number, a: number) => {
    const [cx, cy] = P(fx, fy);
    const w = r * s;
    const pts = Array.from({ length: 7 }, (_, i): [number, number] => {
      const t = (i / 7) * Math.PI * 2;
      const k = w * (0.75 + jag() * 0.4);
      return [k * Math.cos(t), k * 0.72 * Math.sin(t)];
    });
    return `<g transform="translate(${cx} ${cy}) rotate(${a})"><path d="${blob(pts)}" fill="#e9a284" stroke="#c27a62" stroke-width=".35"/><path d="M${fx2(-w * 0.6)} ${fx2(-w * 0.12)}Q0 ${fx2(-w * 0.42)} ${fx2(w * 0.6)} ${fx2(-w * 0.18)}M${fx2(-w * 0.5)} ${fx2(w * 0.25)}Q0 0 ${fx2(w * 0.55)} ${fx2(w * 0.2)}" fill="none" stroke="#f7d2bd" stroke-width="${fx2(w * 0.16)}" stroke-linecap="round"/></g>`;
  };
  const broc = (fx: number, fy: number, s: number) => {
    const [cx, cy] = P(fx, fy);
    const k = r * s;
    return `<circle cx="${fx2(cx - k * 0.5)}" cy="${fx2(cy)}" r="${fx2(k * 0.6)}" fill="#2f7a2a"/><circle cx="${fx2(cx + k * 0.45)}" cy="${fx2(cy - k * 0.1)}" r="${fx2(k * 0.62)}" fill="#3d8a2f"/><circle cx="${fx2(cx)}" cy="${fx2(cy - k * 0.5)}" r="${fx2(k * 0.58)}" fill="#55a23a"/>`;
  };
  const slice = (fx: number, fy: number, s: number, rim: string, fill: string) => {
    const [cx, cy] = P(fx, fy);
    return `<circle cx="${cx}" cy="${cy}" r="${fx2(r * s)}" fill="${fill}" stroke="${rim}" stroke-width="${fx2(r * s * 0.28)}"/>`;
  };
  const rnd = rng(31);
  const peas = Array.from({ length: 16 }, () => {
    const [px, py] = P(-0.82 + rnd() * 1.1, -0.75 + rnd() * 1.5);
    return `M${fx2(px - 0.55)} ${py}a.55 .55 0 1 0 1.1 0a.55 .55 0 1 0 -1.1 0Z`;
  }).join('');
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbfbf8" stroke="#d3d4cc" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="${fx2(r * 0.88)}" fill="#eef0e8"/>
    ${slice(-0.6, -0.62, 0.15, '#d94a5e', '#fbf5f3')}${slice(-0.1, -0.78, 0.13, '#d94a5e', '#fbf5f3')}${slice(-0.78, 0.2, 0.13, '#4b8a35', '#d6e8a8')}
    ${broc(-0.42, -0.5, 0.17)}${chunk(-0.18, -0.62, 0.15, -12)}${chunk(-0.4, -0.2, 0.17, 18)}${broc(-0.7, -0.05, 0.15)}${chunk(0.1, -0.05, 0.16, -25)}
    ${broc(-0.05, 0.22, 0.17)}${chunk(-0.55, 0.3, 0.15, 30)}${broc(0.15, -0.38, 0.15)}${chunk(-0.15, 0.55, 0.16, -8)}${broc(-0.45, 0.62, 0.14)}
    ${slice(0.05, 0.62, 0.13, '#d94a5e', '#fbf5f3')}${slice(-0.86, -0.35, 0.11, '#4b8a35', '#d6e8a8')}
    <path d="${peas}" fill="#6dbb47" stroke="#4e9a31" stroke-width=".2"/>`;
}

/**
 * StarKist light tuna in water, 4 x 160 g (photos: front and 7 more): white
 * top with the red "StarKist" (a small blue tuna between the words,
 * a red star for the dot of the i), green lower part under white breaking
 * waves, a light blue panel ("במים", "160 גר׳ ליחידה / 112 גר׳ מסונן") with
 * halftone dots each side, the green mark, light blue "נתחי טונה בהירה",
 * the "24 g protein | no preservative | 4 units" row, a bowl of tuna salad
 * cut by the right edge. A round cap over each can on both long edges.
 */
function starkistTuna() {
  const green = '#27934a';
  const red = '#e1352b';
  let c = sx(0.06);
  let wave = `M${SX0 - 1} 65.9C${SX0 + 2} 66.3 ${fx2(c - 2.4)} 66 ${c} 64.2`;
  for (let k = 0; k < 9; k++) {
    const n = fx2(c + 10.9);
    wave += `L${fx2(c + 0.35)} 65.3Q${fx2(c + 0.4)} 66.8 ${fx2(c + 1.9)} 66.8C${fx2(c + 5)} 66.8 ${fx2(c + 8.6)} 66.2 ${n} 64.2`;
    c = n;
  }
  const dots = (x: number, w: number) => `<path d="M${fx2(x)} 64V96" stroke="#a9d7ef" stroke-width="${w}" stroke-dasharray="0 1" stroke-linecap="round"/>`;
  const halftone = [0.8, 0.62, 0.45, 0.3].map((w, k) => dots(27.6 - 0.95 * (k + 1), w) + dots(43.7 + 0.95 * (k + 1), w)).join('');
  const front = `<rect x="27.6" y="60" width="16.1" height="36" fill="#a9d7ef"/>${halftone}
  <path d="${wave}V${SYT - 6}H${SX0 - 1}Z" fill="#f7f7f4"/>
  ${T(45.5, 59.5, 10.7, red, 'Star', 24, { weight: 900 })}${T(74.3, 59.5, 10.7, red, 'Kıst', 20.4, { weight: 900 })}
  <path d="${star5(73.5, 50.9, 1.8, 8)}" fill="${red}"/><circle cx="85.3" cy="57.7" r=".75" fill="none" stroke="${red}" stroke-width=".3"/>
  ${tunaFish(55.6, 51.6)}
  <circle cx="19.3" cy="78.1" r="7.2" fill="#8dc23f" stroke="#fff" stroke-width=".6"/>
  <circle cx="19.3" cy="78.1" r="5.3" fill="none" stroke="#fff" stroke-width="1.1" stroke-dasharray=".55 .3" opacity=".9"/>
  <circle cx="19.3" cy="78.1" r="3.3" fill="none" stroke="#fff" stroke-width=".55"/>
  ${T(35.8, 75.2, 4.6, '#1b7a3e', 'במים', 10.6, { weight: 900 })}
  ${T(35.4, 81.7, 2.6, '#1b6e3a', '160 גר׳ ליחידה', 13.5, { weight: 800 })}${T(35.4, 84.2, 2.6, '#1b6e3a', '112 גר׳ מסונן', 13.2, { weight: 800 })}
  ${T(66, 75.2, 5.1, '#c9e8f7', 'נתחי טונה בהירה', 34.6, { weight: 800 })}
  ${T(81.5, 83.6, 4.6, '#fff', '24', 4.4, { weight: 900 })}
  ${T(74.3, 81.7, 2.5, '#fff', 'גרם חלבון', 9.5, { weight: 700 })}${T(74, 83.7, 2.3, '#fff', 'ב-100 גר׳ מסונן', 9.9, { weight: 600 })}
  ${T(61.7, 81.7, 2.4, '#fff', 'ללא חומר', 7.3, { weight: 700 })}${T(61.7, 83.7, 2.4, '#fff', 'משמר', 3.9, { weight: 700 })}
  <path d="M67.1 79.9V84.4M56.4 79.9V84.4" stroke="#fff" stroke-width=".25"/>
  ${T(53.3, 83.7, 4.4, '#fff', '4', 2.4, { weight: 900 })}${T(50.2, 83.7, 2.2, '#fff', 'x יח׳', 3.6, { weight: 700 })}
  ${tunaSalad(103.4, 67.5, 18.2)}`;
  return tunaSleeve({ caps: { at: [[0.11, 0.39], [0.61, 0.89]], h: 3.5, round: true }, front, frontFill: green, topFill: '#eceeea' });
}

/** A chunk of light tuna (the photo on Viliger's and Filtuna's packs): a rough pink-beige outline through `pts`, darker flake layers (`dark`) and light glints (`light`). */
const tunaFlakes = (pts: [number, number][], dark: string, light: string) =>
  `<path d="${blob(pts)}" fill="#d99683" stroke="#ad6b59" stroke-width=".4"/><path d="${dark}" fill="none" stroke="#b5705e" stroke-width=".45" stroke-linecap="round" opacity=".85"/><path d="${light}" fill="none" stroke="#f4cbb9" stroke-width=".65" stroke-linecap="round"/>`;

/** A rolled piece of tuna loin seen from its cut end (Rami Levy's photo): a rough round with the layers curling inside. */
function tunaRoll(cx: number, cy: number, r: number, a: number) {
  const rnd = rng(Math.round(cx * 7 + cy));
  const pts = Array.from({ length: 9 }, (_, i): [number, number] => {
    const t = (i / 9) * Math.PI * 2;
    const k = r * (0.88 + rnd() * 0.2);
    return [cx + k * Math.cos(t), cy + k * 0.9 * Math.sin(t)];
  });
  const arc = (k: number) => {
    const q = r * k;
    return `M${fx2(cx - q)} ${fx2(cy + q * 0.2)}A${fx2(q)} ${fx2(q * 0.9)} 0 1 1 ${fx2(cx + q * 0.7)} ${fx2(cy + q * 0.6)}`;
  };
  return `<g transform="rotate(${a} ${cx} ${cy})"><path d="${blob(pts)}" fill="#e6bf8c" stroke="#b9874c" stroke-width=".4"/><path d="${arc(0.74)}${arc(0.47)}${arc(0.22)}" fill="none" stroke="#c4955b" stroke-width=".5" stroke-linecap="round"/><path d="${arc(0.6)}${arc(0.34)}" fill="none" stroke="#f8e7c6" stroke-width=".5" stroke-linecap="round" opacity=".9"/></g>`;
}

/**
 * Viliger light tuna in brine, 4 x 140 g (photo: front): sky-blue sleeve,
 * a flat tab over each can; the white oval logo with the slanted navy
 * "ויליגר" and "דליקטס", a gold-and-navy tuna swimming out of it and a white
 * streak; the navy pill "נתחי טונה בהירה במי מלח", two kashrut stamps and
 * their lines; tuna on curly lettuce, the tilted yellow "רק 94 קלוריות
 * ל-100 גרם" badge, the pack weights in navy and the red Neto logo.
 */
function viligerTuna() {
  const navy = '#1b3a7a';
  const defs = `${grad('vb', [[0, '#72b7e6'], [1, '#4c98cf']], true)}${grad('vf', [[0, navy], [0.46, navy], [0.54, '#d9a63a'], [1, '#e7bd5a']], true)}`;
  const fish = `<path d="M25.7 61C27.5 58.4 31 57.1 36 57.6L50 59.2L54.8 56.2L52.8 59.9L54.6 62.8L50 60.6C44 62.6 38 64.4 32 64C29 63.8 26.8 62.8 25.7 61Z" fill="url(#vf)" stroke="${navy}" stroke-width=".35" stroke-linejoin="round"/>
    <path d="M38 57.8L39.4 56.4L40 58M41.6 58.2L42.8 57L43.2 58.4M45 58.6L46 57.6L46.3 58.8M37 63.4L39.6 65.2L40.4 63.2" fill="${navy}"/>
    <path d="M31 58.6Q32.2 60.6 31.2 62.8" stroke="${navy}" stroke-width=".4" fill="none"/><circle cx="28.3" cy="60.2" r=".6" fill="#fff"/><circle cx="28.2" cy="60.2" r=".3" fill="${navy}"/>`;
  const leaves = `<path d="${frill(80, 60, 24, 10.5, -6, 22, 0.14)}" fill="#a9cc5c"/><path d="${frill(76, 58, 18, 8.5, 8, 18, 0.16)}" fill="#c3dc7a"/>
    <path d="${frill(90, 63, 14, 7, -14, 14, 0.18)}" fill="#b6d46a"/><path d="M60 62Q75 57 98 60M66 58.6Q72 60.6 74 64M86 57Q88 60 92 65" stroke="#e4efb8" stroke-width=".5" fill="none" opacity=".9"/>`;
  const tuna = `<ellipse cx="81" cy="66.2" rx="10.5" ry="1.8" fill="#7da540" opacity=".6"/>${tunaFlakes(
    [[71, 62.4], [72, 59.2], [75.4, 57.2], [79.6, 56.2], [83.4, 57.2], [87.8, 57.4], [90.8, 60.4], [89.8, 63.6], [86.6, 66], [82, 66.6], [77, 66.8], [73, 65.4]],
    'M73.4 61.6Q78.4 58.6 84.6 59.6M74.4 64.2Q80.4 61.4 88.6 62.4M79 66Q83.6 64.4 88.4 64.8M83.6 57.4L82.4 60.2',
    'M75.2 60.2Q79.2 58.2 83.8 58.6M76.2 62.8Q81.6 60.6 87.8 61M80 65.2Q84 63.6 87.4 63.8',
  )}`;
  const stamp1 = `<circle cx="26.9" cy="77.6" r="3.1" fill="none" stroke="${navy}" stroke-width=".45"/><circle cx="26.9" cy="77.6" r="2.3" fill="none" stroke="${navy}" stroke-width=".25" stroke-dasharray=".4 .25"/><path d="M25.6 74.6L26.2 73.6L26.9 74.4L27.6 73.6L28.2 74.6" fill="none" stroke="${navy}" stroke-width=".35"/><path d="M25.6 77.6H28.2M25.9 78.5H27.9" stroke="${navy}" stroke-width=".3"/>`;
  const stamp2 = `<rect x="46.6" y="73.6" width="6.8" height="6.4" rx=".6" fill="none" stroke="${navy}" stroke-width=".45"/><path d="M47.6 75.4H52.4M48 76.8H52M47.6 78.2H52.4" stroke="${navy}" stroke-width=".3"/><path d="M48.2 74.2H51.8" stroke="${navy}" stroke-width=".6"/>`;
  const front = `<rect x="0" y="30" width="128" height="70" fill="url(#vb)"/>
  <circle cx="15.2" cy="52.2" r="2.4" fill="none" stroke="#fff" stroke-width=".45"/><path d="M13.6 53Q15 50.6 16.8 51.8Q15.6 52.2 15.4 53.6Z" fill="#fff"/>
  <g transform="rotate(-7 37.4 55.2)"><ellipse cx="37.4" cy="55.2" rx="11.7" ry="4.6" fill="#fff" stroke="${navy}" stroke-width=".9"/>
  <g transform="translate(37 57.2) skewX(-12)">${T(0, 0, 6.3, navy, 'ויליגר', 18.4, { weight: 900 })}</g>${T(36.7, 59, 1.8, navy, 'דליקטס', 5, { weight: 700 })}</g>
  <path d="M18.7 62.7H25.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>${fish}
  <rect x="18.8" y="66.8" width="39.5" height="4.4" rx="2.2" fill="${navy}"/>${T(38.5, 70.2, 3.3, '#fff', 'נתחי טונה בהירה במי מלח', 36, { weight: 800 })}
  ${stamp1}${stamp2}
  ${T(39.3, 75.8, 2, navy, 'בישול ישראל', 8.6, { weight: 700 })}${T(39.3, 77.9, 2, navy, 'לפי דעת הבית יוסף', 10.2, { weight: 700 })}${T(39.3, 80.1, 2, navy, 'כשר למהדרין', 8.5, { weight: 700 })}
  ${T(39.5, 85.7, 1.9, navy, 'עדיף להשתמש לפני התאריך מודפס ע״ג האריזה.', 28, { weight: 600 })}
  ${leaves}${tuna}
  <g transform="rotate(-12 86.8 52.9)"><rect x="79.3" y="50.5" width="15" height="4.8" fill="#f6e21b" stroke="#d8282a" stroke-width=".45"/>
  ${T(86.8, 52.6, 1.9, '#d52a26', 'רק 94 קלוריות', 12.4, { weight: 900 })}${T(86.8, 54.7, 1.8, '#d52a26', 'ל-100 גרם', 7.6, { weight: 900 })}</g>
  ${T(79.3, 47.6, 1.9, navy, 'כשר לפסח ללא חשש קטניות', 21.5, { weight: 700 })}
  ${T(80, 75, 2.45, navy, 'המארז מכיל 4 יח׳', 12.7, { weight: 700 })}${T(82.4, 77.8, 2.45, navy, 'תכולת המארז הנקייה: 560 גרם', 25.6, { weight: 700 })}
  ${T(82.7, 80.7, 2.45, navy, 'משקל נקי ליחידה: 140 גרם', 23.1, { weight: 700 })}${T(82.7, 83.6, 2.45, navy, 'משקל מסונן ליחידה: 98 גרם', 24.1, { weight: 700 })}
  <path d="M95.6 78.7L102 78.7Q99.6 80.4 96.4 81.8Z" fill="#f4e7a0"/><rect x="95.4" y="74.4" width="8" height="4.3" rx=".5" fill="#d9262b" stroke="#fff" stroke-width=".35"/>
  <g transform="translate(99.4 77.7) skewX(-10)">${T(0, 0, 3.2, '#fff', 'Neto', 6.2, { weight: 900 })}</g>`;
  return tunaSleeve({ caps: { at: [[0.1, 0.39], [0.6, 0.89]], h: 3.2 }, front, frontFill: '#5ea8dc', topFill: '#4f97cc', defs });
}

/**
 * Rami Levy light tuna in brine, 4 x 160 g (photos: front and the label
 * side): navy sleeve, a flat tab over each can; a light blue water drop
 * "במי מלח", the white "רמי לוי שיווק השקמה" with its logo and the white
 * "סל הקניות הזול במדינה" tag, big white "נתחי טונה בהירה", a light blue
 * strip of the weights, "27 g protein per 100 g drained | no preservatives
 * | 4 units", rolled tuna and parsley on the right, a white wave along the
 * bottom.
 */
function ramiLevyTuna() {
  const navy = '#1c2c5b';
  const sky = '#5ab3de';
  let wave = `M${SX0 - 1} 88.4`;
  for (let x = SX0 - 1; x < SX1 + 2; x += 8.8) wave += `q2.2 -1.4 4.4 0t4.4 0`;
  const front = `<rect x="0" y="30" width="128" height="70" fill="${navy}"/>
  <path d="${wave}V100H${SX0 - 1}Z" fill="#eef0f2"/>
  <path d="M23.8 56.8C27.5 63.5 32.3 70 32.3 76.8A8.5 8.5 0 0 1 15.3 76.8C15.3 70 20.1 63.5 23.8 56.8Z" fill="${sky}"/>
  <path d="M19.6 70.2C20 67.2 21.4 64.6 23 62.4" stroke="#9ad6f2" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".8"/>
  ${T(24, 72, 9.6, '#fff', 'במי', 8.7, { weight: 600 })}${T(24, 82, 9.6, '#fff', 'מלח', 9.5, { weight: 600 })}
  ${T(56.4, 54.9, 3.4, '#fff', 'רמי לוי שיווק השקמה', 30.3, { weight: 900 })}
  <rect x="71.7" y="52.5" width="2.2" height="2.4" rx=".6" fill="#fff"/><path d="M72.3 53V53.8A.5 .5 0 0 0 73.3 53.8V53" fill="none" stroke="${navy}" stroke-width=".35" stroke-linecap="round"/>
  <rect x="50" y="55.3" width="17.1" height="2.6" rx=".8" fill="#fff"/>${T(58.55, 57.25, 2, navy, 'סל הקניות הזול במדינה', 15.3, { weight: 800 })}
  ${T(58.8, 68.2, 9.2, '#fff', 'נתחי טונה בהירה', 42.4, { weight: 600 })}
  <rect x="36.8" y="70.1" width="44.3" height="3.8" rx="1.3" fill="${sky}"/>${T(58.95, 72.7, 1.95, navy, 'משקל נקי כולל: 640 גרם | משקל נקי ליח׳: 160 גרם | לאחר סינון ליח׳: 112 גרם', 42, { weight: 700 })}
  <rect x="47.6" y="76.7" width="5.2" height="6.2" rx=".9" fill="${sky}"/>${T(50.2, 81.9, 5.2, '#fff', '27', 4.2, { weight: 700 })}
  ${T(42.2, 79.1, 2.7, '#fff', 'גרם חלבון', 9.2, { weight: 700 })}${T(41.4, 82.1, 2.7, '#fff', 'ב-100 גרם מסונן', 10.8, { weight: 700 })}
  ${T(63, 81.5, 2.7, '#fff', 'ללא חומרים משמרים', 14.8, { weight: 700 })}
  <path d="M71.2 81.4C71 79.8 72.2 79 73.4 79C73.4 80.4 72.6 81.4 71.2 81.4ZM71.4 81.2L72.6 80" fill="#fff" stroke="#fff" stroke-width=".25"/>
  ${T(75.4, 81.5, 2.4, '#fff', 'יח׳', 2.6, { weight: 700 })}${T(77.6, 81.6, 3.6, '#fff', '4', 2, { weight: 800 })}${T(79.4, 81.5, 1.8, '#fff', 'x', 1, { weight: 700 })}
  <ellipse cx="81.3" cy="80.6" rx="1.2" ry=".75" fill="#fff"/><ellipse cx="81.3" cy="80.3" rx=".7" ry=".35" fill="${navy}"/>
  ${T(64.8, 86.2, 1.5, '#fff', 'תאריך ייצור ועדיף להשתמש לפני התאריך המוטבע על גבי האריזה | תמונה להמחשה', 40.7, { weight: 600 })}
  ${tunaRoll(92.6, 60.6, 6.4, -20)}${tunaRoll(89.4, 72.4, 5.8, 10)}${tunaRoll(100.6, 73.8, 6.3, 35)}
  <path d="M100.4 62.6C98.6 60.4 98.8 57 101.4 55.6C102.2 57.6 104 58 104.6 60.4C103.6 61.8 102 62.6 100.4 62.6ZM101.6 62.4C102.6 59.6 104.6 57.4 107 56.6" fill="#3e8a2c" stroke="#2c6a1f" stroke-width=".3"/>`;
  return tunaSleeve({ caps: { at: [[0.1, 0.39], [0.6, 0.89]], h: 3 }, front, frontFill: navy, topFill: '#24376b' });
}

/**
 * Filtuna light tuna in brine, one can (photos: the lid and the label side):
 * a squat can in 3/4 view; gold rim, the printed lid: navy outer band, a
 * thin gold ring, royal blue with lighter rings, the big gold "פילטונה"
 * (dark edge, a tail fin rising from the ט), white "נתחי טונה בהירה במי מלח",
 * tuna on lettuce with parsley. Side: royal blue between gold seams, the
 * white label with its dark barcode strip, white text on the right.
 */
function filtunaCan() {
  const cx = 64;
  const top = 50; // lid centre
  const rx = 50;
  const ry = 32;
  const h = 26; // side
  const k = ry / rx;
  const s = (x: number) => Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
  const arcBand = (x0: number, x1: number, d0: number, d1: number) =>
    `M${x0} ${fx2(top + d0 + ry * s(x0))}A${rx} ${ry} 0 0 0 ${x1} ${fx2(top + d0 + ry * s(x1))}V${fx2(top + d1 + ry * s(x1))}A${rx} ${ry} 0 0 1 ${x0} ${fx2(top + d1 + ry * s(x0))}Z`;
  const side = `M${cx - rx} ${top}V${top + h}A${rx} ${ry} 0 0 0 ${cx + rx} ${top + h}V${top}A${rx} ${ry} 0 0 1 ${cx - rx} ${top}Z`;
  const defs = `${shade('fsh', 0.32, 0.4)}<radialGradient id="fl" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#5389e4"/><stop offset=".55" stop-color="#2f5fc6"/><stop offset="1" stop-color="#1f45a2"/></radialGradient>
    ${grad('fg', [[0, '#9c7a2c'], [0.3, '#ecd58c'], [0.55, '#c9a64a'], [1, '#8c6a22']])}<clipPath id="fc"><circle r="44.6"/></clipPath>`;
  const food = `<g clip-path="url(#fc)">
    <path d="${frill(-6, 28, 34, 10, -4, 20, 0.16)}" fill="#a9cc5c"/><path d="${frill(-14, 24, 20, 7, 10, 14, 0.18)}" fill="#c9df86"/><path d="${frill(16, 27, 18, 7, -12, 14, 0.18)}" fill="#bcd774"/>
    <path d="M-17 8.8C-15.8 7.4 -14.6 7.8 -13.4 8.6C-12 7.6 -10.6 8.4 -10.4 10C-11.6 11.6 -14 12.2 -16.2 11.2C-17 10.6 -17.4 9.6 -17 8.8ZM18 12.4C19 11 20.6 11.2 21.4 12.4C22.6 11.8 23.8 12.8 23.4 14.2C22.2 15.4 19.8 15.6 18.4 14.6C17.8 14 17.6 13.2 18 12.4Z" fill="#3f8a2e"/>
    ${tunaFlakes(
      [[-27, 21], [-25.4, 16], [-20.4, 13], [-14.6, 12.6], [-9.4, 14.8], [-6.2, 19.4], [-6.8, 25], [-11, 29.6], [-17.6, 31], [-23.4, 29.6], [-26.8, 25.8]],
      'M-24 19.4Q-17.6 15.4 -9.8 18M-25 24Q-17.8 20.6 -8.6 23M-21.6 28.6Q-15.4 25.8 -9.6 27.2M-15 13.2L-16 17.6',
      'M-22.8 17.6Q-17 14.6 -11.4 16M-23.4 22Q-16.6 19 -9.6 20.6M-20 26.4Q-15 24.2 -10.2 25.2',
    )}
    ${tunaFlakes(
      [[-4.6, 22], [-4.4, 13], [-1.6, 6], [4.4, -1.6], [8.6, 1], [13.4, 6.6], [16.4, 13.6], [16.6, 20.6], [13, 26.4], [7.4, 28.6], [0.6, 27.8]],
      'M-0.6 19.6Q1.4 10.4 5.6 3.2M3.6 23.6Q7.4 14 10.6 7.4M8.4 26.6Q12.6 20 14.6 13.2M-2.6 14Q1 15.4 4.6 12.8',
      'M1.2 21.4Q3.6 12 7.6 5M5.8 25.2Q9.6 17 12.6 10.6M10.6 27Q14 21.2 15.6 16.6',
    )}
    ${tunaFlakes(
      [[15.4, 24], [16.6, 19.6], [20.6, 17.2], [25, 17.8], [27.8, 21.4], [27, 25.8], [23.6, 29.4], [19, 29.6], [16.2, 27.4]],
      'M17.8 22.4Q21.8 19.8 26 21.6M18.2 26.2Q22.2 24.2 26.4 25.4',
      'M18.8 23.8Q22.4 21.8 25.8 23.2M19.6 27.6Q22.8 26.4 25.4 27',
    )}</g>`;
  const lid = `<g transform="translate(${cx} ${top}) scale(1 ${fx2(k)})">
    <circle r="${rx}" fill="url(#fg)"/><circle r="46" fill="#a8852f"/><circle r="44.6" fill="#1b3484"/><circle r="35.6" fill="url(#fl)"/>
    <circle r="35.6" fill="none" stroke="#d3b665" stroke-width="1.1"/><circle r="27.5" fill="none" stroke="#86acee" stroke-width="5" opacity=".28"/><circle r="19" fill="none" stroke="#86acee" stroke-width="3" opacity=".18"/>
    <path d="M-19.3 -38.6Q-13 -31.6 -7.4 -30.6V-27.6H-3.8V-30.6Q0.4 -31.6 4.2 -38.6Q-1.4 -35.4 -5.6 -35.4Q-10 -35.4 -19.3 -38.6Z" fill="#dcc77f" stroke="#3b2c16" stroke-width=".9" stroke-linejoin="round"/>
    <text x="-1.2" y="-12" font-size="24" fill="#dcc77f" stroke="#3b2c16" stroke-width="1.8" paint-order="stroke" stroke-linejoin="round" font-weight="900" font-family="${SANS}" text-anchor="middle" direction="rtl" textLength="64.8" lengthAdjust="spacingAndGlyphs">פילטונה</text>
    <text x="0" y="-3" font-size="9.5" fill="#fff" stroke="#14286a" stroke-width="1.2" paint-order="stroke" stroke-linejoin="round" font-weight="800" font-family="${SANS}" text-anchor="middle" direction="rtl" textLength="77" lengthAdjust="spacingAndGlyphs">נתחי טונה בהירה במי מלח</text>
    ${food}
    <path d="M-48 -8A48.6 48.6 0 0 1 -14 -46.4" stroke="#fff6d6" stroke-width="1.6" fill="none" opacity=".65" stroke-linecap="round"/></g>`;
  const label = arcBand(22, 60, 4.5, 20.5);
  const sideText = `<g transform="rotate(-15 88 92.6)">${T(88, 92.6, 3, '#fff', 'נתחי טונה בהירה במי מלח', 26, { weight: 800 })}</g>`;
  return `<defs>${defs}<clipPath id="fsd"><path d="${side}"/></clipPath></defs>
  <path d="${side}" fill="#2349a8"/>
  <g clip-path="url(#fsd)"><path d="${label}" fill="#f7f5ee"/><path d="${arcBand(22, 26, 4.5, 20.5)}" fill="#26231f"/>
  <path d="${arcBand(28, 58, 7.4, 8.2)}${arcBand(28, 58, 10.4, 11.2)}${arcBand(28, 58, 13.4, 14.2)}${arcBand(28, 58, 16.4, 17.2)}" fill="#8f8a80"/>${sideText}
  <path d="${arcBand(cx - rx, cx + rx, h - 3.6, h + 0.5)}" fill="url(#fg)"/><path d="${side}" fill="url(#fsh)"/></g>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  ${lid}
  <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="2"/>`;
}

// ---------------------------------------------------------------- whole wheat bread (Duet, Lachmenu)

// A sliced loaf standing in a clear bag, 3/4 view: the front (the loaf's long
// side, slices = horizontal bands), the right side rising LDY over LDX, the
// top (the end of the loaf) under the bag's gathered end.
const LX0 = 24;
const LX1 = 88;
const LYT = 36;
const LYB = 121;
const LDX = 14;
const LDY = 8;
const LOAF_FRONT = `M${LX0} ${LYT}H${LX1}V${LYB - 4}Q${LX1} ${LYB} ${LX1 - 4} ${LYB}H${LX0 + 4}Q${LX0} ${LYB} ${LX0} ${LYB - 4}Z`;
const LOAF_SIDE = `M${LX1} ${LYT}L${LX1 + LDX} ${LYT - LDY}V${LYB - LDY - 3}Q${LX1 + LDX} ${LYB - LDY} ${LX1 + LDX - 3} ${LYB - LDY + 1.5}L${LX1 - 1} ${LYB - 0.4}Z`;
const LOAF_TOP = `M${LX0} ${LYT}L${LX0 + LDX} ${LYT - LDY}H${LX1 + LDX}L${LX1} ${LYT}Z`;

/** Slice lines across the loaf from x0 to x1 (a dark cut and a light edge under it), every `step` from y0. */
function sliceLines(x0: number, x1: number, y0: number, y1: number, step: number, dark: string, light: string) {
  let d = '';
  let l = '';
  for (let y = y0, k = 0; y <= y1; y += step, k++) {
    const w = k % 2 ? 0.35 : -0.3;
    d += `M${x0} ${fx2(y)}C${fx2(x0 + (x1 - x0) * 0.3)} ${fx2(y + w)} ${fx2(x0 + (x1 - x0) * 0.65)} ${fx2(y - w)} ${x1} ${fx2(y + w * 0.5)}`;
    l += `M${x0} ${fx2(y + 0.75)}C${fx2(x0 + (x1 - x0) * 0.3)} ${fx2(y + 0.75 + w)} ${fx2(x0 + (x1 - x0) * 0.65)} ${fx2(y + 0.75 - w)} ${x1} ${fx2(y + 0.75 + w * 0.5)}`;
  }
  return `<path d="${l}" fill="none" stroke="${light}" stroke-width=".5" opacity=".75"/><path d="${d}" fill="none" stroke="${dark}" stroke-width=".75"/>`;
}

/**
 * The bag: the loaf's top end, the side (its art drawn on a strip x LX1..LX1+LDX
 * and skewed up), the front (bread or print, clipped), the clear plastic with a
 * shine, the gathered end: a twisted neck with a clip (`clip` colour) or a flat
 * folded flap (`clip` unset).
 */
function loafBag(o: { front: string; side: string; topFill: string; clip?: string; defs?: string }) {
  const skew = `matrix(1 ${fx2(-LDY / LDX)} 0 1 0 ${fx2((LX1 * LDY) / LDX)})`;
  const neck = o.clip
    ? `<path d="M${LX0} ${LYT}C${LX0 + 2} ${LYT - 8} ${LX0 + 16} ${LYT - 14} ${LX0 + 28} ${LYT - 19}C${LX0 + 31} ${LYT - 20.4} ${LX0 + 33} ${LYT - 21.6} ${LX0 + 34} ${LYT - 23}H${LX0 + 46}C${LX0 + 47} ${LYT - 21.6} ${LX0 + 49} ${LYT - 20.4} ${LX0 + 52} ${LYT - 19}C${LX0 + 64} ${LYT - 15} ${LX1 + LDX - 2} ${LYT - 12} ${LX1 + LDX} ${LYT - LDY}L${LX1} ${LYT}Z" fill="#f4f2ed" opacity=".72" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M${LX0 + 12} ${LYT - 8}C${LX0 + 20} ${LYT - 13} ${LX0 + 27} ${LYT - 17} ${LX0 + 33} ${LYT - 21}M${LX0 + 62} ${LYT - 14}C${LX0 + 56} ${LYT - 16} ${LX0 + 50} ${LYT - 18} ${LX0 + 46.5} ${LYT - 21}M${LX0 + 40} ${LYT - 9}V${LYT - 21}" fill="none" stroke="#d6d1c6" stroke-width=".7"/>
  <path d="M${LX0 + 34} ${LYT - 23}C${LX0 + 32} ${LYT - 25} ${LX0 + 28} ${LYT - 28} ${LX0 + 28.5} ${LYT - 32}C${LX0 + 32} ${LYT - 30.6} ${LX0 + 36} ${LYT - 30} ${LX0 + 40} ${LYT - 30}C${LX0 + 44} ${LYT - 30} ${LX0 + 48} ${LYT - 30.6} ${LX0 + 51.5} ${LYT - 32}C${LX0 + 52} ${LYT - 28} ${LX0 + 48} ${LYT - 25} ${LX0 + 46} ${LYT - 23}Z" fill="#f6f4ef" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M${LX0 + 36} ${LYT - 24}L${LX0 + 34} ${LYT - 29}M${LX0 + 40} ${LYT - 24}V${LYT - 29.4}M${LX0 + 44} ${LYT - 24}L${LX0 + 46} ${LYT - 29}" stroke="#d6d1c6" stroke-width=".6"/>
  <path d="${rbox(LX0 + 31.6, LYT - 25.6, 16.8, 4.6, 1.3)}" fill="${o.clip}" stroke="${INK}" stroke-width="1.3"/>
  <path d="M${LX0 + 33.4} ${LYT - 24.4}H${LX0 + 46.6}" stroke="#fff" stroke-width=".7" opacity=".55" stroke-linecap="round"/>`
    : `<path d="M${LX0} ${LYT}C${LX0 + 1} ${LYT - 5} ${LX0 + 4} ${LYT - 10} ${LX0 + 8} ${LYT - 11.4}C${LX0 + 26} ${LYT - 12.8} ${LX0 + 52} ${LYT - 12} ${LX1 + LDX - 5} ${LYT - 11.6}C${LX1 + LDX - 1.6} ${LYT - 11.2} ${LX1 + LDX} ${LYT - 10} ${LX1 + LDX} ${LYT - LDY}L${LX1} ${LYT}Z" fill="#f4f2ed" opacity=".62" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M${LX0 + 9} ${LYT - 10}C${LX0 + 30} ${LYT - 11.4} ${LX0 + 56} ${LYT - 10.8} ${LX1 + LDX - 6} ${LYT - 10.4}" fill="none" stroke="#fff" stroke-width="1" opacity=".75" stroke-linecap="round"/>
  <path d="M${LX0 + 7} ${LYT - 7}L${LX0 + 12} ${LYT - 3.6}M${LX0 + 22} ${LYT - 10.6}L${LX0 + 28} ${LYT - 6.4}M${LX0 + 40} ${LYT - 11}L${LX0 + 45} ${LYT - 7.4}M${LX0 + 58} ${LYT - 10.8}L${LX0 + 63} ${LYT - 7.4}M${LX0 + 74} ${LYT - 10.6}L${LX0 + 78} ${LYT - 8}" fill="none" stroke="#d6d1c6" stroke-width=".7"/>`;
  return `<defs><clipPath id="lfr"><path d="${LOAF_FRONT}"/></clipPath><clipPath id="lsd"><path d="${LOAF_SIDE}"/></clipPath>${shade('lsh', 0.06, 0.12)}${o.defs ?? ''}</defs>
  <path d="${LOAF_TOP}" fill="${o.topFill}"/>
  ${neck}
  <path d="${LOAF_SIDE}" fill="#5a3b25"/>
  <g clip-path="url(#lsd)"><g transform="${skew}">${o.side}</g><path d="${LOAF_SIDE}" fill="#000" opacity=".16"/><path d="${LOAF_SIDE}" fill="#fff" opacity=".12"/></g>
  <path d="${LOAF_SIDE}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <g clip-path="url(#lfr)">${o.front}
    <path d="M${LX0 + 3} ${LYT + 16}C${LX0 + 4} ${LYT + 9} ${LX0 + 8} ${LYT + 4} ${LX0 + 14} ${LYT + 2.5}M${LX1 - 3} ${LYB - 14}C${LX1 - 3.4} ${LYB - 8} ${LX1 - 6} ${LYB - 5} ${LX1 - 10} ${LYB - 4}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>
  </g>
  <path d="${LOAF_FRONT}" fill="url(#lsh)"/>
  <path d="${LOAF_FRONT}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** Seeds on a dark wholegrain crust: sunflower, sesame, flax and poppy. */
const seededCrust = (box: [number, number, number, number], n: number, seed: number, keep?: (x: number, y: number) => boolean) =>
  grains(Math.round(n * 0.3), box, 1.9, 0.8, ['#cdb98f', '#b9a274'], seed, keep) + grains(n, box, 1.05, 0.55, ['#efe4c6', '#2a1a10', '#d9c8a0', '#2b2933'], seed + 7, keep);

const SERIF = "'Times New Roman', 'Noto Serif', 'Liberation Serif', serif";

/**
 * Duet "לחם מלא אמיתי נורווגי" about 650 g (photos: the bag, the label strip
 * close up): a dark seeded sourdough loaf in a clear bag with a pink clip; a
 * long orange-red label strip with a navy frame line: the oval Duet logo,
 * black-on-white "לחם מלא אמיתי / נורווגי", the navy band with the yellow
 * serif "Norwegian", "על בסיס מחמצת טבעית", the ingredients, the allergen
 * box, the kosher stamp, the nutrition table, storage text between two
 * yellow lines, the "מיוצר בישראל" mark, the maker, the barcode, "משקל:
 * כ-650 גרם". Measured on the strip photo (x 41.4..68.6, y 37.5..119).
 */
function duetBread() {
  const red = '#e5452c';
  const navy = '#2b2a78';
  const keep = (x: number) => x < 41.2 || x > 68.8;
  const dash = (y: number, x0: number, x1: number) => `M${x0} ${y}H${x1}`;
  const ing = [60.5, 62.8, 65.1, 67.7, 70.2].map((y) => dash(y, 41.9, 67)).join('') + dash(72.5, 46.7, 67);
  const rows = Array.from({ length: 11 }, (_, k) => fx2(83.6 + k * 1.81));
  const table = rows.map((y) => dash(y, 56.9, 65.6)).join('') + rows.filter((_, k) => ![2, 9].includes(k)).map((y) => dash(y, 51.6, 55.2)).join('');
  const bars = [50.6, 51.2, 52.1, 52.6, 53.5, 54.4, 54.9, 55.9, 56.5, 57.4, 58.2, 58.7, 59.6, 60.5, 61.1, 61.9, 62.8, 63.4, 64.2, 65].map((x, i) => `M${x} 111.6V${i % 5 === 0 ? 117.4 : 116.6}`).join('');
  const title = (x: number, y: number, s: number, txt: string, w: number) =>
    `<g stroke="#fff" stroke-width="${fx2(s * 0.16)}" stroke-linejoin="round" paint-order="stroke">${T(x, y, s, '#1d1d1b', txt, w, { weight: 900 })}</g>`;
  const front = `<rect x="${LX0}" y="${LYT}" width="64" height="85" fill="url(#dbr)"/>
  ${seededCrust([LX0, LYT, 64, 85], 240, 3, keep)}
  ${sliceLines(LX0, LX1, 40.5, 119, 5.2, '#24150b', '#8a6644')}
  <rect x="41.4" y="37.5" width="27.2" height="81.5" fill="${red}"/>
  <path d="${rbox(42.3, 38.4, 25.4, 79.7, 1.6)}" fill="none" stroke="${navy}" stroke-width=".45"/>
  <ellipse cx="53.1" cy="40.9" rx="3.3" ry="1.95" fill="url(#dlg)" stroke="#fff" stroke-width=".45"/>
  ${T(53.1, 40.6, 1.2, '#b3261e', 'מאפיית', 3.4, { weight: 700 })}${T(53.3, 42, 1.3, '#b3261e', 'דואט', 3, { weight: 800 })}
  ${title(55.5, 45.9, 3.2, 'לחם מלא אמיתי', 23.3)}${title(55.1, 49.2, 4.1, 'נורווגי', 12.6)}
  <rect x="42.3" y="49.6" width="25.4" height="5.5" fill="${navy}"/>
  ${T(55.1, 53.9, 4.7, '#f6d31c', 'Norwegian', 21.9, { weight: 700, font: SERIF })}
  ${title(54.6, 57.5, 2.4, 'על בסיס מחמצת טבעית', 22.3)}
  <path d="${ing}" stroke="#fff" stroke-width=".55" stroke-dasharray="1.6 .45" opacity=".9"/>
  <path d="${rbox(41.9, 74.4, 24.9, 4.8, 0.7)}" fill="none" stroke="#fff" stroke-width=".4"/>
  <path d="${dash(75.8, 45.4, 65.9)}${dash(77.7, 47.1, 65.9)}" stroke="#fff" stroke-width=".55" stroke-dasharray="1.4 .45" opacity=".9"/>
  <path d="${rbox(42.4, 80.5, 6.2, 7.1, 0.7)}" fill="#fff"/>
  <path d="M43.6 81.6H47.4V84.6C47.4 85.7 46.4 86.3 45.5 86.6C44.6 86.3 43.6 85.7 43.6 84.6Z" fill="none" stroke="#1d1d1b" stroke-width=".3"/>
  ${T(45.5, 83.6, 1.3, '#1d1d1b', 'כשר', 2.4, { weight: 900 })}<path d="M44.6 85H46.4" stroke="#1d1d1b" stroke-width=".25"/>
  <path d="${rbox(51, 80, 15.4, 23, 0.6)}" fill="none" stroke="#fff" stroke-width=".4"/>
  <path d="${dash(81.3, 52, 65.6)}" stroke="#fff" stroke-width=".6" stroke-dasharray="1.6 .4"/><path d="${dash(82.4, 51, 66.4)}" stroke="#fff" stroke-width=".3"/>
  <path d="${table}" stroke="#fff" stroke-width=".5" stroke-dasharray="1.3 .4" opacity=".9"/>
  <path d="${dash(89.9, 42.3, 50.4)}${dash(99.6, 42.3, 49.8)}" stroke="#f3d132" stroke-width=".55"/>
  <path d="${dash(91.4, 42.8, 50.3)}${dash(93.7, 43.6, 50.3)}${dash(95.8, 42.8, 50.3)}${dash(97.5, 44.2, 50.3)}" stroke="#fff" stroke-width=".5" stroke-dasharray="1.3 .4" opacity=".9"/>
  <circle cx="45.6" cy="105.7" r="3.7" fill="#f4f6fb"/>
  <path d="M42.6 105.2C42.8 102.6 44 101.2 45.6 101C47.2 101.2 48.4 102.6 48.6 105.2L47.5 105C47.4 103.4 46.7 102.4 45.6 102.2C44.5 102.4 43.8 103.4 43.7 105Z" fill="#23318f"/>
  ${T(45.6, 106.4, 1.2, '#23318f', 'מיוצר', 3, { weight: 900 })}${T(45.6, 108, 1.3, '#23318f', 'בישראל', 4.6, { weight: 900 })}
  <path d="${dash(104.7, 50.5, 67)}${dash(106.8, 52.2, 67)}${dash(108.9, 50.5, 66.8)}" stroke="#fff" stroke-width=".6" stroke-dasharray="1.6 .4"/>
  <rect x="49.9" y="110.8" width="16" height="7.8" fill="#fff"/>
  <path d="${bars}" stroke="#1d1d1b" stroke-width=".4"/>
  ${T(45.4, 114.4, 2.6, '#fdf2ee', 'משקל:', 5.8, { weight: 900 })}${T(45.6, 116.9, 2.4, '#fdf2ee', 'כ-650 גרם', 8.2, { weight: 900 })}`;
  const side = `<rect x="${LX1}" y="${LYT - 2}" width="${LDX}" height="90" fill="#4c311e"/>
  ${seededCrust([LX1, LYT - 2, LDX, 90], 70, 9)}
  ${sliceLines(LX1, LX1 + LDX, 40.5, 121, 5.2, '#1c1008', '#7a5838')}`;
  const defs = `${grad('dbr', [[0, '#5d3d26'], [0.5, '#4b2f1b'], [1, '#5a3a23']])}<radialGradient id="dlg" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f3e3c8"/><stop offset="1" stop-color="#c9a27a"/></radialGradient>`;
  return loafBag({ front, side, defs, topFill: '#6a4428', clip: '#ef5f97' });
}

/** A tiny white icon in a Lachmenu tile (centre x,y; size s): 0 slice, 1 wheat, 2 cupcake, 3 loaf, 4 pretzel. */
function lmIcon(k: number, x: number, y: number, s: number) {
  const g = (d: string) => `<path transform="translate(${fx2(x)} ${fx2(y)}) scale(${s})" d="${d}" fill="none" stroke="#fff" stroke-width="${fx2(0.4 / s)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  switch (k % 5) {
    case 0: return g('M-1.6 1.8V-.6C-2.2 -.9 -2.3 -1.8 -1.6 -2.1C-.8 -2.5 .8 -2.5 1.6 -2.1C2.3 -1.8 2.2 -.9 1.6 -.6V1.8Z');
    case 1: return g('M0 2.2V-2.2M0 -1.4L-1 -2M0 -1.4L1 -2M0 -.2L-1.1 -.8M0 -.2L1.1 -.8M0 1L-1.1 .4M0 1L1.1 .4');
    case 2: return g('M-1.6 0H1.6L1.1 2H-1.1ZM-1.6 0C-1.8 -1.4 -.8 -2 0 -2C.8 -2 1.8 -1.4 1.6 0M-.5 .3V1.8M.5 .3V1.8');
    case 3: return g('M-2.2 1.2C-2.4 -.8 -1.2 -1.6 0 -1.6C1.2 -1.6 2.4 -.8 2.2 1.2ZM-1 -1.2L-.4 .2M.4 -1.4L1 0');
    default: return g('M0 1.6C-1 .6 -2.2 .2 -2 -.9C-1.8 -1.9 -.6 -1.8 0 -.6C.6 -1.8 1.8 -1.9 2 -.9C2.2 .2 1 .6 0 1.6ZM-1.3 1.8L0 .3L1.3 1.8');
  }
}

/**
 * Lachmenu "לחם 100% קמח מלא" 600 g (photos: the bag with the loaf, the printed
 * panel): a clear bag with a dark loaf (oat flakes and flax on the crust), the
 * printed panel on the front: light blue sky with pale wheat at the top, the
 * round "מאפיית לחמנו 1997" logo, the big blue "100%", a black band with the
 * white name, columns of black / blue tiles with white bakery icons on both
 * sides, the white middle with the blue "ללא תוספת סוכר", ingredients, the
 * allergen box, kosher stamp, nutrition table, barcode, and the blue maker
 * band at the bottom. Measured on the panel photo as parts of its width / height.
 */
function lachmenuBread() {
  const X = (fx: number) => fx2(LX0 + 64 * fx);
  const Y = (fy: number) => fx2(LYT + 85 * fy);
  const blue = '#1c87cf';
  const ink = '#1d1d1b';
  const tiles: string[] = [];
  const icons: string[] = [];
  const cols = [[0, 0.107], [0.107, 0.215], [0.763, 0.88], [0.88, 1]];
  for (let r = 0; r < 10; r++) {
    const y0 = 0.262 + r * 0.071;
    if (y0 > 0.95) break;
    cols.forEach(([a, b], c) => {
      if (r === 0 && c < 2) return; // the black band runs over the top-left tiles
      const fill = (r + c) % 3 === 0 ? blue : ink;
      tiles.push(`<rect x="${X(a)}" y="${Y(y0)}" width="${fx2(64 * (b - a) - 0.4)}" height="${fx2(85 * 0.071 - 0.4)}" fill="${fill}"/>`);
      icons.push(lmIcon(r * 4 + c * 3, X((a + b) / 2), Y(y0 + 0.0355), 0.95));
    });
  }
  const dash = (fy: number, a: number, b: number) => `M${X(a)} ${Y(fy)}H${X(b)}`;
  const ing = [0.43, 0.455, 0.48, 0.505, 0.53].map((fy) => dash(fy, 0.23, 0.745)).join('') + dash(0.555, 0.33, 0.745);
  const rows = Array.from({ length: 9 }, (_, k) => 0.668 + k * 0.0205);
  const table = rows.map((fy) => dash(fy, 0.56, 0.74)).join('') + rows.map((fy) => dash(fy, 0.4, 0.47)).join('');
  const bars = Array.from({ length: 16 }, (_, i) => `M${fx2(X(0.225) + i * 0.62 + (i % 3) * 0.12)} ${Y(0.865)}V${Y(i % 5 === 0 ? 0.935 : 0.925)}`).join('');
  const front = `<rect x="${LX0}" y="${LYT}" width="64" height="85" fill="#fbfcfd"/>
  <rect x="${LX0}" y="${LYT}" width="64" height="${fx2(85 * 0.27)}" fill="url(#lsk)"/>
  ${earLine(X(0.16), Y(0.15), -18, 1.5, '#ffffff')}${earLine(X(0.3), Y(0.1), -8, 1.3, '#ffffff')}${earLine(X(0.72), Y(0.11), 10, 1.4, '#ffffff')}${earLine(X(0.86), Y(0.17), 22, 1.6, '#ffffff')}
  <circle cx="${X(0.5)}" cy="${Y(0.088)}" r="6.3" fill="#fff" stroke="#173c78" stroke-width=".55"/>
  <circle cx="${X(0.5)}" cy="${Y(0.088)}" r="5.5" fill="none" stroke="#173c78" stroke-width=".25"/>
  ${T(X(0.47), Y(0.062), 1.3, '#173c78', 'מאפיית', 4.2, { weight: 700 })}
  ${T(X(0.47), Y(0.1), 3.4, '#173c78', 'לחמנו', 7.6, { weight: 900 })}
  ${T(X(0.5), Y(0.128), 1.3, '#173c78', '1997', 3.2, { weight: 700 })}
  ${wheat(X(0.585), Y(0.082), 0.55, '#173c78')}
  <g stroke="#fff" stroke-width=".9" stroke-linejoin="round" paint-order="stroke">${T(X(0.5), Y(0.262), 9.6, blue, '100%', 27, { weight: 900 })}</g>
  <rect x="${X(0)}" y="${Y(0.262)}" width="${fx2(64 * 0.763)}" height="${fx2(85 * 0.083)}" fill="${ink}"/>
  ${T(X(0.49), Y(0.33), 4.4, '#fff', 'לחם 100% קמח מלא', 32.4, { weight: 900 })}
  ${tiles.join('')}${icons.join('')}
  ${T(X(0.445), Y(0.405), 3.2, blue, 'ללא תוספת סוכר', 20, { weight: 900 })}
  <path d="${ing}" stroke="${ink}" stroke-width=".45" stroke-dasharray="1.4 .4" opacity=".8"/>
  <path d="${rbox(X(0.23), Y(0.57), fx2(64 * 0.515), fx2(85 * 0.062), 0.5)}" fill="none" stroke="${ink}" stroke-width=".35"/>
  <path d="${dash(0.59, 0.3, 0.74)}${dash(0.612, 0.26, 0.74)}" stroke="${ink}" stroke-width=".45" stroke-dasharray="1.3 .4" opacity=".8"/>
  ${stamp(X(0.3), Y(0.68), 6.4, 4.2, '#5a5a5a')}
  <path d="${rbox(X(0.385), Y(0.64), fx2(64 * 0.37), fx2(85 * 0.2), 0.4)}" fill="none" stroke="${ink}" stroke-width=".35"/>
  <path d="${dash(0.653, 0.385, 0.755)}" stroke="${ink}" stroke-width=".3"/>
  <path d="${table}" stroke="${ink}" stroke-width=".42" stroke-dasharray="1.2 .4" opacity=".8"/>
  <path d="${dash(0.865, 0.42, 0.74)}" stroke="${ink}" stroke-width=".5" stroke-dasharray="1.3 .4" opacity=".85"/>
  <path d="${dash(0.895, 0.4, 0.74)}${dash(0.917, 0.43, 0.74)}" stroke="${ink}" stroke-width=".4" stroke-dasharray="1.2 .4" opacity=".7"/>
  <path d="${bars}" stroke="${ink}" stroke-width=".35"/>
  <rect x="${LX0}" y="${Y(0.955)}" width="64" height="${fx2(85 * 0.045 + 1)}" fill="${blue}"/>
  ${T(X(0.5), Y(0.987), 2.2, '#fff', 'מיוצר ע״י מאפיית לחמנו הסוללים 2 בת ים', 44, { weight: 800 })}`;
  const side = `<rect x="${LX1}" y="${LYT - 2}" width="${LDX}" height="90" fill="#6c4f37"/>
  ${grains(26, [LX1, LYT - 2, LDX, 88], 2.3, 1.2, ['#eadcb6', '#dccb9f'], 17)}${grains(40, [LX1, LYT - 2, LDX, 88], 1.1, 0.55, ['#36261a', '#4a3524'], 23)}
  ${sliceLines(LX1, LX1 + LDX, 41, 121, 6.4, '#2c1d12', '#93705091')}`;
  const defs = `${grad('lsk', [[0, '#e9f4fc'], [0.6, '#b9dcf4'], [1, '#9fd0f1']], true)}`;
  return loafBag({ front, side, defs, topFill: '#6c4f37' });
}

// ---------------------------------------------------------------- olive oil (square 750 ml bottles, a 1 L tin)

/**
 * The square 750 ml olive oil bottle (a "Marasca", about 6 x 6 x 30 cm) in a
 * 3/4 view: the front face, the right side face (its top and bottom rise
 * toward the back), shoulders that round into a round neck, a bead, a screw
 * cap. Drawn a little stouter than the real one so the label can be read.
 * `front` = the label or the print (clipped to the front face), `side` = what
 * shows on the side face (drawn flat, skewed onto it), `inside` = what is
 * seen in clear glass (oil level, the back label), `shoulder` = embossing.
 */
const QB = { fx0: 44, fx1: 72, sx1: 82, dy: 4, top: 50, bot: 122, nx0: 58, nx1: 68, neck: 34, lip: 20 };
const QB_SKEW = `matrix(1 ${-QB.dy / (QB.sx1 - QB.fx1)} 0 1 0 ${(QB.fx1 * QB.dy) / (QB.sx1 - QB.fx1)})`;
function squareBottle(o: {
  id: string;
  glass: [string, string, string];
  glassSide: [string, string];
  neck: [string, string];
  front: string;
  side?: string;
  inside?: string;
  shoulder?: string;
  defs?: string;
  cap: { side: string; top: string; ridge: string };
  shine?: number;
}) {
  const { fx0, fx1, sx1, dy, top, bot, nx0, nx1, neck, lip } = QB;
  const sil = `M${fx0} ${bot}V${top}C${fx0} ${top - 8} ${nx0} ${neck + 7} ${nx0} ${neck}V${lip}H${nx1}V${neck - 0.5}C${nx1} ${neck + 5.5} ${sx1} ${top - dy - 7} ${sx1} ${top - dy}V${bot - dy}L${fx1} ${bot}Z`;
  const sideD = `M${fx1} ${bot}V${top}L${sx1} ${top - dy}V${bot - dy}Z`;
  const crease = `C${fx1} ${top - 5} ${nx1 - 1} ${neck + 6} ${nx1 - 1.4} ${neck + 1}`;
  const shoulderSide = `M${fx1} ${top}${crease}L${nx1} ${neck - 0.5}C${nx1} ${neck + 5.5} ${sx1} ${top - dy - 7} ${sx1} ${top - dy}Z`;
  const cx = (nx0 + nx1) / 2;
  const s = o.shine ?? 0.45;
  return `<defs>${grad(`${o.id}g`, [[0, o.glass[0]], [0.42, o.glass[1]], [1, o.glass[2]]])}${grad(`${o.id}s`, [[0, o.glassSide[0]], [1, o.glassSide[1]]])}${grad(`${o.id}n`, [[0, o.neck[0]], [0.4, o.neck[1]], [1, o.neck[0]]])}<clipPath id="${o.id}f"><path d="M${fx0} ${bot}V${top}H${fx1}V${bot}Z"/></clipPath><clipPath id="${o.id}k"><path d="${sideD}"/></clipPath><clipPath id="${o.id}a"><path d="${sil}"/></clipPath>${o.defs ?? ''}</defs>
  <path d="${sil}" fill="url(#${o.id}g)"/>
  <rect x="${nx0}" y="${lip}" width="${nx1 - nx0}" height="${neck - lip + 2}" fill="url(#${o.id}n)"/>
  <path d="${shoulderSide}" fill="url(#${o.id}s)"/><path d="${sideD}" fill="url(#${o.id}s)"/>
  ${o.inside ? `<g clip-path="url(#${o.id}a)">${o.inside}</g>` : ''}
  <path d="M${fx0 + 2.8} ${bot - 4}V${top + 3}M${fx0 + 3.8} ${top - 2.6}Q${fx0 + 5.6} ${neck + 8.6} ${nx0 + 1.4} ${neck + 2.4}M${nx0 + 1.9} ${neck - 1}V${lip + 2.6}M${sx1 - 2.3} ${top - dy + 4}V${bot - dy - 5}" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="${s}"/>
  ${o.shoulder ? `<g clip-path="url(#${o.id}a)">${o.shoulder}</g>` : ''}
  <g clip-path="url(#${o.id}f)">${o.front}</g>
  ${o.side ? `<g clip-path="url(#${o.id}k)"><g transform="${QB_SKEW}">${o.side}</g></g>` : ''}
  <path d="M${fx1} ${bot}V${top}${crease}" fill="none" stroke="${INK}" stroke-width="1.1" opacity=".75"/>
  <path d="${sil}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${rbox(nx0 - 0.9, lip - 2.9, nx1 - nx0 + 1.8, 3.4, 1.2)}" fill="url(#${o.id}n)" stroke="${INK}" stroke-width="1.5"/>
  ${screwCap(cx, 5.2, 6.7, 10, o.cap, 2.2)}`;
}

/** An olive leaf (long and narrow) from x,y toward `a` degrees, length `l`; `vein` = a midrib colour. */
const oliveLeaf = (x: number, y: number, a: number, l: number, fill: string, vein?: string) =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0Q${fx2(l * 0.42)} ${fx2(-l * 0.17)} ${l} 0Q${fx2(l * 0.42)} ${fx2(l * 0.17)} 0 0Z" fill="${fill}"/>${vein ? `<path d="M${fx2(l * 0.08)} 0H${fx2(l * 0.84)}" stroke="${vein}" stroke-width="${fx2(Math.max(0.2, l * 0.025))}"/>` : ''}</g>`;

/** An olive at x,y (radii rx, ry, turned `a` degrees) with a soft shine. */
const olive = (x: number, y: number, rx: number, ry: number, a: number, fill: string, so = 0.55) =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="${rx}" ry="${ry}" fill="${fill}"/><ellipse cx="${fx2(-rx * 0.34)}" cy="${fx2(-ry * 0.38)}" rx="${fx2(rx * 0.34)}" ry="${fx2(ry * 0.22)}" fill="#fff" opacity="${so}"/></g>`;

/** A wavy wax-seal disk (n bumps) around cx, cy. */
function waxSeal(cx: number, cy: number, r: number, n: number) {
  const p = (a: number, rr: number) => `${fx2(cx + rr * Math.cos(a))} ${fx2(cy + rr * Math.sin(a))}`;
  let d = `M${p(0, r * 0.93)}`;
  for (let i = 0; i < n; i++) d += `Q${p(((i + 0.5) / n) * 2 * Math.PI, r * 1.08)} ${p(((i + 1) / n) * 2 * Math.PI, r * 0.93)}`;
  return `${d}Z`;
}

/** Hebrew in a book serif (Neria's gold name). */
const HSERIF = "'Times New Roman', 'Noto Serif Hebrew', David, serif";

/** Ybarra extra virgin 750 ml: bright green square bottle, gold cap, the embossed Y on the shoulder; cream label with a red edge: "שמן זית כתית / מעולה", the red wax seal with a navy Y on gold ribbons, navy "YBARRA", "EXTRA VIRGIN / OLIVE OIL", the red "CLÁSICO / AFRUTADO" band, an olive branch with black olives, "0.8% חמיצות מירבית", ACEITES YBARRA SEVILLA, "750 ml". */
function ybarraOil() {
  const NAVY = '#1f2552';
  const RED = '#c8262c';
  const INKY = '#222';
  const y0 = 52.4;
  const Y = (f: number) => fx2(y0 + f * 64);
  const front = `<rect x="45.3" y="${y0}" width="25.4" height="64" fill="#f7f0dc"/>
  <rect x="46" y="${y0 + 0.7}" width="24" height="62.6" fill="none" stroke="${RED}" stroke-width=".9"/>
  ${T(58, Y(0.074), 3.6, INKY, 'שמן זית כתית', 19, { weight: 500 })}
  ${T(58, Y(0.124), 3.6, INKY, 'מעולה', 9, { weight: 500 })}
  ${T(58, Y(0.152), 1.4, '#444', 'כבישה קרה ראשונה', 9.6, { weight: 500 })}
  <path d="M46.4 64.2L48.2 62.6L69.6 81.4V83.6ZM46.4 67.8V65.9L69.6 85.6V87.3Z" fill="#e6c98d"/>
  <path d="M46.4 65.1L69.6 84.6" stroke="#c9a35a" stroke-width=".4"/>
  <path d="${waxSeal(58, Y(0.29), 7, 15)}" fill="${RED}"/>
  <circle cx="58" cy="${Y(0.29)}" r="5.5" fill="none" stroke="#9c1b22" stroke-width=".9"/>
  <circle cx="58" cy="${Y(0.29)}" r="4.6" fill="#f7f0dc"/>
  ${T(58, fx2(Y(0.29) + 2.9), 8, NAVY, 'Y', 6.2, { font: SERIF, weight: 700 })}
  ${T(58, Y(0.5), 4.6, NAVY, 'YBARRA', 20.4, { weight: 900 })}
  ${T(58, Y(0.553), 2.2, INKY, 'EXTRA VIRGIN', 14.6, { font: SERIF, weight: 400 })}
  ${T(58, Y(0.589), 2, INKY, 'OLIVE OIL', 9.8, { font: SERIF, weight: 400 })}
  <path d="M46 ${Y(0.622)}Q58 ${Y(0.598)} 70 ${Y(0.622)}V${Y(0.706)}Q58 ${Y(0.69)} 46 ${Y(0.706)}Z" fill="${RED}"/>
  ${T(58, Y(0.66), 2.7, '#f8e7c6', 'CLÁSICO', 12, { font: SERIF, weight: 600 })}
  ${T(58, Y(0.688), 1.2, '#f8e7c6', 'AFRUTADO', 7.4, { font: SERIF, weight: 600 })}
  <path d="M50.6 ${Y(0.735)}Q56.4 ${Y(0.77)} 63.4 ${Y(0.83)}" stroke="#6b5b3a" stroke-width=".45" fill="none"/>
  ${oliveLeaf(52.8, Y(0.75), 198, 7, '#86a184', '#5f7a60')}${oliveLeaf(52.4, Y(0.756), 150, 6.4, '#6e8c70')}
  ${oliveLeaf(57.6, Y(0.778), -24, 8.4, '#86a184', '#5f7a60')}${oliveLeaf(61.4, Y(0.81), 18, 6.4, '#6e8c70')}
  ${olive(54.6, Y(0.765), 1.7, 1.3, 25, '#6f7f2c')}
  ${olive(60, Y(0.772), 1.85, 1.45, 0, '#1f1b2f')}${olive(57.2, Y(0.818), 1.85, 1.45, 15, '#1f1b2f')}${olive(61.4, Y(0.836), 1.75, 1.4, -10, '#1f1b2f')}
  ${T(58, Y(0.875), 1.9, INKY, 'חמיצות מירבית 0.8%', 15, { weight: 500 })}
  ${T(58, Y(0.905), 1.4, NAVY, 'ACEITES YBARRA', 9.4, { font: SERIF, weight: 700 })}
  ${T(58, Y(0.926), 1.05, NAVY, 'SEVILLA ESPAÑA', 6.6, { font: SERIF, weight: 600 })}
  ${T(58, Y(0.946), 1.05, RED, 'Spanish Origin', 6.6, { weight: 500 })}
  ${T(59.8, Y(0.973), 1.6, INKY, '750 ml (25½ Fl. oz) ℮', 16.6, { weight: 500 })}${T(49.4, Y(0.973), 1.6, INKY, 'מ״ל', 2.6, { weight: 500 })}`;
  const shoulder = `<circle cx="57.6" cy="43.6" r="3" fill="none" stroke="#0a4413" stroke-width=".8" opacity=".5"/><circle cx="57.4" cy="43.3" r="3" fill="none" stroke="#7be08a" stroke-width=".5" opacity=".6"/>
  <path d="M56 41.8L57.4 43.6L58.8 41.8M57.4 43.6V45.2" stroke="#7be08a" stroke-width=".55" fill="none" opacity=".7"/>`;
  return squareBottle({
    id: 'ybo',
    glass: ['#0c5c19', '#25a63a', '#0e6a1d'],
    glassSide: ['#0b5317', '#073c10'],
    neck: ['#0d6a1c', '#3cc154'],
    front,
    shoulder,
    cap: { side: '#d1ad55', top: '#ecd593', ridge: '#8a6a1e' },
    shine: 0.5,
  });
}

/** Neria extra virgin 750 ml (Shufersal): dark glass, black cap; a tall dark green label in a thin gold frame: gold "שמן / זית / נריה" in a book serif, white "שמן זית / כתית מעולה", a gold line, "חמיצות מרבית 0.8%", a gold line drawing of an oil cruet with an olive sprig, the green mark (הסימון הירוק), "750 מ״ל". */
function neriaOil() {
  const GOLD = '#d2a94f';
  const y0 = 53;
  const Y = (f: number) => fx2(y0 + f * 66);
  const g = `stroke="${GOLD}" stroke-width=".42" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  const cruet = `<ellipse cx="61" cy="89.4" rx="1.05" ry=".95" ${g}/><path d="M59.9 90.6H62.1V91.3H59.9Z" ${g}/>
  <path d="M60.3 91.3V93.4C60.3 95.4 56.5 96.6 56.5 99.6C56.5 101.7 58.4 102.6 61 102.6C63.6 102.6 65.5 101.7 65.5 99.6C65.5 96.6 61.7 95.4 61.7 93.4V91.3" ${g}/>
  <path d="M60.3 91.6Q59 91.2 58.5 90.5" ${g}/><path d="M61.7 91.9C64.4 91.6 65.9 92.6 65.4 94.5C65 95.9 64.3 96.6 64.1 97.3" ${g}/>
  <path d="M56.9 98.4Q61 99.2 65.1 98.4" ${g}/><path d="M57 99.4C57.2 101.4 58.8 102.2 61 102.2C63.2 102.2 64.8 101.4 65 99.4" fill="${GOLD}" opacity=".22"/>
  <path d="M58.2 102.7H63.8" ${g}/>
  <path d="M49.8 101.6Q52.6 100.4 56 101.4" ${g}/><path d="M52.2 101L49.2 100Q50.6 99.3 52.2 101Z" ${g}/><path d="M53.4 101.1L55.6 99.3Q55.4 100.7 53.4 101.1Z" ${g}/>
  <ellipse cx="51.6" cy="102.4" rx="1.1" ry=".8" ${g}/><ellipse cx="53.6" cy="102.6" rx="1.1" ry=".8" ${g}/>`;
  const front = `<rect x="46.4" y="${y0}" width="23.2" height="66" fill="#132d27"/>
  <rect x="47.3" y="${y0 + 0.9}" width="21.4" height="64.2" fill="none" stroke="${GOLD}" stroke-width=".45"/>
  ${T(58, Y(0.122), 7.2, GOLD, 'שמן', 14, { font: HSERIF, weight: 700 })}
  ${T(58, Y(0.222), 7.2, GOLD, 'זית', 9.8, { font: HSERIF, weight: 700 })}
  ${T(58, Y(0.362), 7.2, GOLD, 'נריה', 14, { font: HSERIF, weight: 700 })}
  ${T(59.4, Y(0.433), 3.2, '#fff', 'שמן זית', 9, { weight: 500 })}
  ${T(59.4, Y(0.474), 3.2, '#fff', 'כתית מעולה', 10.6, { weight: 500 })}
  <path d="M53.6 ${Y(0.49)}H65.2" stroke="${GOLD}" stroke-width=".3"/>
  ${T(58.8, Y(0.523), 2, '#fff', 'חמיצות מרבית 0.8%', 14.6, { weight: 500 })}
  ${cruet}
  ${greenMark(58.4, Y(0.84), 4.8)}
  ${T(60.1, Y(0.952), 2.3, '#fff', '750', 3.9, { weight: 500 })}${T(64.1, Y(0.952), 2.3, '#fff', 'מ״ל', 3.2, { weight: 500 })}`;
  return squareBottle({
    id: 'nro',
    glass: ['#1b1c12', '#3f402b', '#19190f'],
    glassSide: ['#16160d', '#0d0d07'],
    neck: ['#1d1d13', '#4b4b35'],
    front,
    cap: { side: '#232323', top: '#3a3a3a', ridge: '#000' },
    shine: 0.32,
  });
}

/** Taaman extra virgin 750 ml: dark olive glass, tall black cap; a label with round corners: royal blue top with the red-and-yellow "טעמן" oval and thin white "שמן / זית", "כתית מעולה" | "בכבישה קרה"; cream bottom with three olives and leaves, a dark green "טעם קלאסי" box with 2 of 3 drops, "חמיצות מירבית 0.7%", "750 מ״ל", kashrut stamp, the green mark. */
function taamanOil() {
  const BLUE = '#1f3c8c';
  const DG = '#2c6a3a';
  const y0 = 52.5;
  const Y = (f: number) => fx2(y0 + f * 64);
  const drop = (x: number, y: number, fill: string) => `<path d="M${x} ${fx2(y - 1.2)}Q${fx2(x + 0.75)} ${fx2(y - 0.15)} ${fx2(x + 0.7)} ${fx2(y + 0.15)}A.7 .7 0 0 1 ${fx2(x - 0.7)} ${fx2(y + 0.15)}Q${fx2(x - 0.75)} ${fx2(y - 0.15)} ${x} ${fx2(y - 1.2)}Z" fill="${fill}" stroke="#fff" stroke-width=".3"/>`;
  const front = `<path d="${rbox(45.2, y0, 25.6, 64, 2.4)}" fill="#efe8d2"/>
  <path d="M45.2 ${Y(0.36)}C52 ${Y(0.35)} 60 ${Y(0.37)} 70.8 ${Y(0.355)}" stroke="#e2d9bd" stroke-width="3" opacity=".7"/>
  <path d="${rbox(45.2, y0, 25.6, fx2(64 * 0.395), 2.4)}" fill="${BLUE}"/>
  <ellipse cx="58" cy="${Y(0.05)}" rx="7.7" ry="2.5" fill="#fff"/><ellipse cx="58" cy="${Y(0.05)}" rx="7.1" ry="2.05" fill="#f4c21a"/><ellipse cx="58" cy="${Y(0.05)}" rx="6.5" ry="1.65" fill="#e0262a"/>
  ${T(58, fx2(Y(0.05) + 1), 2.7, '#fff', 'טעמן', 7.6, { weight: 900 })}
  ${T(61.4, Y(0.183), 6.4, '#fff', 'שמן', 13.6, { weight: 300 })}
  ${T(62.2, Y(0.272), 6.4, '#fff', 'זית', 10, { weight: 300 })}
  ${T(60.8, Y(0.314), 2.3, '#fff', 'כתית מעולה', 14.4, { weight: 400 })}
  <path d="M50.4 ${Y(0.325)}H69" stroke="#fff" stroke-width=".25" opacity=".8"/>
  ${T(60.8, Y(0.356), 2.3, '#b9cbf2', 'בכבישה קרה', 14.2, { weight: 400 })}
  ${oliveLeaf(45, Y(0.402), -3, 25, '#4b6b2c', '#9aae84')}
  <path d="M53.4 ${Y(0.47)}Q58 ${Y(0.44)} 64.6 ${Y(0.41)}M56.6 ${Y(0.455)}Q55.6 ${Y(0.5)} 53.2 ${Y(0.53)}M59.6 ${Y(0.44)}Q60.6 ${Y(0.5)} 61 ${Y(0.53)}" stroke="#b9b49a" stroke-width=".5" fill="none"/>
  ${oliveLeaf(64.8, Y(0.43), 72, 11, '#3f5d26', '#8fa37a')}
  ${olive(56.4, Y(0.445), 4.3, 3.1, -6, '#8c9a2c')}${olive(51.9, Y(0.55), 4.2, 3.3, 4, '#7e8d24')}${olive(61.1, Y(0.545), 4, 3.2, -4, '#8c9a2c')}
  <path d="M45.2 ${Y(0.652)}H65.8Q67.4 ${Y(0.652)} 67.4 ${Y(0.677)}V${Y(0.742)}Q67.4 ${Y(0.767)} 65.8 ${Y(0.767)}H45.2Z" fill="${DG}"/>
  ${T(56.2, Y(0.698), 2.9, '#fff', 'טעם קלאסי', 15, { weight: 500 })}
  ${drop(54.4, Y(0.748), '#fff')}${drop(56.6, Y(0.748), '#fff')}${drop(58.8, Y(0.748), DG)}
  ${T(56.4, Y(0.795), 1.8, '#2a2a2a', 'חמיצות מירבית 0.7%', 13.4, { weight: 700 })}
  ${T(48.9, Y(0.84), 2.6, '#2a2a2a', '750', 4.6, { weight: 500 })}${T(53, Y(0.84), 1.8, '#2a2a2a', 'מ״ל', 2.6, { weight: 500 })}
  ${stamp(50.6, Y(0.885), 8, 3.4, '#444')}
  ${greenMark(62.6, Y(0.876), 4.5)}
  <path d="M47.6 ${Y(0.957)}H68.4M49 ${Y(0.981)}H67" stroke="#3a3a3a" stroke-width=".5" stroke-dasharray="1.3 .4" opacity=".75"/>`;
  return squareBottle({
    id: 'tmo',
    glass: ['#2b380b', '#62731f', '#273208'],
    glassSide: ['#222d08', '#171f05'],
    neck: ['#2a360b', '#6f8128'],
    front,
    cap: { side: '#1e1e1e', top: '#383838', ridge: '#000' },
    shine: 0.42,
  });
}

/** Shufersal extra virgin 750 ml: clear glass full of yellow-green oil, black cap; printed on the glass: the green "שופרסל" tab, dark green "שמן זית / כתית מעולה", "0.8% חמיצות מרבית", "בכבישה קרה", "Olive Oil" in white script up the side, an olive branch with two big light olives, "תכולה 750 מ״ל"; the back label shows faintly through the oil. */
function shufersalOil() {
  const G = '#4b8b3b';
  const DG = '#2b6a2f';
  const MG = '#5f8a5a';
  const inside = `<path d="M57 17H69V24.6Q63 25.6 57 24.6Z" fill="#e4ecd8"/><path d="M58 24.6Q63 25.6 68 24.6" stroke="#8e9a3a" stroke-width=".6" fill="none"/>
  <rect x="47.4" y="56.4" width="21.2" height="22" rx="1" fill="#fbf7cf" opacity=".32"/>
  <path d="M50 60.6H66M51 63.4H65M50 66.2H66M52 69H64" stroke="#7f9a4a" stroke-width=".5" opacity=".35"/>
  <path d="M44 114H82V123H44Z" fill="#8a9122" opacity=".35"/>`;
  const front = `<path d="M50.2 59.8H68.6V62.6H50.2Q49.2 61.2 50.2 59.8Z" fill="${G}"/>
  ${T(64.4, 62, 2.3, '#fff', 'שופרסל', 7.6, { weight: 900 })}<path d="M61.4 60.5Q64.4 59.9 67.4 60.5" stroke="#fff" stroke-width=".3" fill="none"/>
  ${T(62.6, 65.9, 3.3, DG, 'שמן זית', 10.4, { weight: 500 })}
  ${T(61, 69.2, 3.3, DG, 'כתית מעולה', 14.4, { weight: 500 })}
  ${T(60.4, 72.2, 2.2, MG, 'חמיצות מרבית 0.8%', 15.4, { weight: 500 })}
  ${T(62.6, 74.8, 2, MG, 'בכבישה קרה', 9.8, { weight: 500 })}
  <g transform="translate(55.6 87.6) rotate(-90)">${T(0, 0, 5.2, '#fff', 'Olive Oil', 19, { font: SCRIPT, weight: 400 })}</g>
  <path d="M46.4 106.6Q53 102.6 59.4 100.4" stroke="#7a7d3a" stroke-width=".55" fill="none"/>
  ${oliveLeaf(57.4, 100.2, -58, 20, '#3d6b2d', '#7da05a')}${oliveLeaf(58.6, 100, -32, 12.6, '#4f7f36', '#8aab66')}
  ${oliveLeaf(55.6, 101.4, 207, 9.4, '#3d6b2d', '#7da05a')}${oliveLeaf(59.4, 100.6, 4, 11.4, '#8fae68', '#c4d49e')}
  ${olive(55.2, 104.4, 4.2, 3.3, 6, '#b7c24c', 0.6)}${olive(61.4, 102.9, 4.1, 3.3, -6, '#c3cd5c', 0.6)}
  <rect x="61.1" y="107.4" width="6.2" height="2" rx=".5" fill="${G}"/>${T(64.2, 109, 1.5, '#fff', 'תכולה', 4.2, { weight: 700 })}
  <rect x="60.2" y="109.3" width="8" height="3.1" rx=".8" fill="#fff"/>${T(63.1, 111.6, 2.4, '#1f1f1f', '750', 4.4, { weight: 900 })}${T(66.5, 111.6, 1.6, '#1f1f1f', 'מ״ל', 2.4, { weight: 500 })}
  <path d="M48.6 114.4H68.6M50.4 116.2H67" stroke="${DG}" stroke-width=".5" stroke-dasharray="1.3 .4" opacity=".8"/>`;
  return squareBottle({
    id: 'sfo',
    glass: ['#8f9623', '#d6d660', '#9ca22c'],
    glassSide: ['#8a8f26', '#6c7019'],
    neck: ['#9aa22f', '#dede78'],
    front,
    inside,
    cap: { side: '#1d1d1d', top: '#353535', ridge: '#000' },
    shine: 0.6,
  });
}

/**
 * Jahshan extra virgin 1 L: a tall square tin in 3/4 view (front 48 x 92, the
 * right side 16 deep, a silver top with a rolled rim and a small screw cap).
 * Front: olive branches on soft green, the gold QR tag; the navy oval with
 * the olive press, "ג'השאן" on a navy band and the red "מאז 1863" pill;
 * white "שמן זית", the Arabic "زيت زيتون", "כתית מעולה", "כבישה קרה
 * ראשונה"; a plate with za'atar pita, tomato, labneh balls and basil, a glass
 * jug pouring oil; "גלילי מעודן 0.5%", "תכולה: 1 ליטר"; the navy strip
 * "דורות של איכות - מאז 1863". The side is plain green (no photo shows it).
 */
function jahshanOil() {
  const NAVY = '#1c2c78';
  const x0 = 26;
  const x1 = 74;
  const yT = 30;
  const yB = 122;
  const dx = 16;
  const dy = 6;
  const frontD = `M${x0} ${yB - 2}V${yT}H${x1}V${yB}H${x0 + 2}Q${x0} ${yB} ${x0} ${yB - 2}Z`;
  const sideD = `M${x1} ${yB}V${yT}L${x1 + dx} ${yT - dy}V${yB - dy - 2}Q${x1 + dx} ${yB - dy} ${x1 + dx - 2} ${yB - dy + 0.8}Z`;
  const topD = `M${x0} ${yT}L${x0 + dx} ${yT - dy}H${x1 + dx}L${x1} ${yT}Z`;
  const leaf = (x: number, y: number, a: number, l: number, c: string) => oliveLeaf(x, y, a, l, c, '#cfe0a8');
  const plate = `<ellipse cx="50.4" cy="103.6" rx="16.4" ry="4.8" fill="#000" opacity=".18"/><ellipse cx="50" cy="102.6" rx="16.2" ry="4.6" fill="#fbfbf6"/><ellipse cx="51" cy="102.8" rx="12" ry="3.2" fill="#f1e9b8" opacity=".7"/>
  <ellipse cx="40.6" cy="100.8" rx="6.4" ry="2.1" fill="#f4f1e8"/><ellipse cx="40.6" cy="100" rx="5.9" ry="1.8" fill="#c99a5a"/><ellipse cx="40.6" cy="99.2" rx="5.9" ry="1.8" fill="#6d6b34"/>
  ${grains(26, [35.6, 97.8, 10, 2.6], 0.6, 0.4, ['#3f4a1c', '#8a8a44'], 41, (x, y) => ((x - 40.6) / 5.6) ** 2 + ((y - 99.2) / 1.6) ** 2 < 1)}
  <path d="M42.8 103.6A3.6 2.3 0 0 1 49.6 102.8L46.6 104.6Z" fill="#e2352b"/><path d="M43.6 103.6A2.6 1.5 0 0 1 48.6 102.9" stroke="#ffd2c4" stroke-width=".4" fill="none"/>
  <ellipse cx="53.4" cy="102.4" rx="2.6" ry="1.7" fill="#fff"/><ellipse cx="57.4" cy="103.2" rx="2.7" ry="1.6" fill="#fff"/><ellipse cx="56.4" cy="100.9" rx="2.2" ry="1.4" fill="#fff"/>
  <path d="M52 103.2l.4-.3M54.2 101.8l.4-.2M57 102.6l.4.2M58.4 103.6l.3-.3M55.6 100.6l.4-.1" stroke="#5a6a2a" stroke-width=".45"/>
  ${oliveLeaf(51.8, 100.4, -150, 2.8, '#3e8a34')}${oliveLeaf(52.4, 100, -60, 2.6, '#4e9a3c')}${oliveLeaf(55.2, 99.6, -30, 2.4, '#3e8a34')}${oliveLeaf(50.6, 101.6, 160, 2.4, '#4e9a3c')}`;
  const jug = `<g transform="translate(64.6 92.4) rotate(-28)"><path d="M-3.4 -2.4H3.2V1.6Q3.2 4.2 0 4.2Q-3.4 4.2 -3.4 1.6Z" fill="#e9eef0" opacity=".85" stroke="#9aa4a8" stroke-width=".35"/><path d="M-3.4 .4H3.2V1.6Q3.2 4.2 0 4.2Q-3.4 4.2 -3.4 1.6Z" fill="#d7b33c"/><path d="M3.2 -1.6Q5.2 -1.2 4.6 1.4" stroke="#9aa4a8" stroke-width=".6" fill="none"/></g>
  <path d="M60.8 92.6Q60 96 59.6 100.4" stroke="#e3be3e" stroke-width=".7" fill="none"/>`;
  const front = `<defs>${grad('jhb', [[0, '#c9df93'], [0.3, '#93bb5a'], [0.62, '#4f8433'], [1, '#2b5422']], true)}</defs>
  <rect x="${x0}" y="${yT}" width="48" height="92" fill="url(#jhb)"/>
  ${leaf(24, 37.6, -16, 20, '#6f9c46')}${leaf(44, 33.6, 8, 24, '#527f36')}${leaf(52, 40.6, 26, 18, '#7fa954')}${leaf(30, 47, 32, 12, '#4f7a34')}${leaf(58, 31, -10, 16, '#93b867')}
  <path d="M25 41Q40 38 54 35.4M37 41.6Q36 45 35.6 47.4" stroke="#6b6a3a" stroke-width=".6" fill="none"/>
  ${olive(33.4, 37.6, 4, 3.6, -20, '#7fae3c', 0.4)}${olive(36.4, 48.4, 3.8, 3.7, 10, '#6e9e34', 0.4)}
  <circle cx="75.6" cy="44.4" r="7.6" fill="#c9a43c"/><rect x="67.6" y="40.6" width="5.6" height="5.6" fill="#fff"/>
  <path d="M68.2 41.2h1.6v1.6h-1.6zM71 41.2h1.6v1.6h-1.6zM68.2 44h1.6v1.6h-1.6zM70.4 43.2h.8v.8h-.8zM71.4 44.4h.8v1h-.8z" fill="#222"/>
  <ellipse cx="50" cy="63.4" rx="17" ry="11" fill="${NAVY}"/><ellipse cx="50" cy="63.4" rx="15.6" ry="9.8" fill="#e6cf86"/><ellipse cx="50" cy="63.4" rx="15" ry="9.3" fill="#f6eed6"/>
  <path d="M46.6 58.8H53.4V57.2H46.6Z" fill="#b89a74" stroke="#7a5a3a" stroke-width=".3"/><path d="M47.2 58H52.8M48.6 57.2V58.8M51.2 57.2V58.8" stroke="#7a5a3a" stroke-width=".25"/>
  <circle cx="50.6" cy="55.4" r="1.9" fill="#d9c6a6" stroke="#7a5a3a" stroke-width=".35"/><circle cx="50.6" cy="55.4" r=".7" fill="#7a5a3a"/>
  <path d="M38.8 58.6Q42 57.4 45.4 58.4M54.6 58.4Q58 57.4 61.2 58.6" stroke="#8a6a3a" stroke-width=".3" fill="none"/>
  ${oliveLeaf(40.4, 58.2, -40, 1.8, '#4f8a3a')}${oliveLeaf(42.6, 57.9, -60, 1.8, '#4f8a3a')}${oliveLeaf(57.4, 57.9, -120, 1.8, '#4f8a3a')}${oliveLeaf(59.6, 58.2, -140, 1.8, '#4f8a3a')}
  <path d="M38.2 60.6H61.8A3.2 3.2 0 0 1 61.8 67H38.2A3.2 3.2 0 0 1 38.2 60.6Z" fill="${NAVY}"/>
  ${T(50, 66, 5.4, '#fff', 'ג׳השאן', 19, { weight: 900 })}
  <rect x="42.6" y="67.6" width="14.8" height="3.2" rx="1.3" fill="#d6312e" stroke="${NAVY}" stroke-width=".35"/>
  ${T(50, 70.1, 2.4, '#fff', 'מאז 1863', 10.6, { weight: 800 })}
  <path d="M42 72Q46 71 50 72.4Q54 71 58 72" stroke="#8a6a3a" stroke-width=".3" fill="none"/>${olive(49.4, 72.6, 0.8, 0.6, 30, '#3f7a2e', 0.3)}${olive(50.6, 72.6, 0.8, 0.6, -30, '#3f7a2e', 0.3)}
  ${T(50, 81, 6.2, '#fff', 'שמן זית', 23, { weight: 900 })}
  ${T(50, 86.2, 4.6, '#fff', 'زيت زيتون', 19.6, { weight: 700 })}
  ${T(50, 90, 2.6, '#fff', 'כתית מעולה', 12.4, { weight: 700 })}
  ${T(50, 92.5, 1.8, '#fff', 'כבישה קרה ראשונה', 12.4, { weight: 500 })}
  ${plate}${jug}
  ${T(32.6, 111.2, 2.6, '#fff', 'גלילי', 7, { weight: 900 })}${T(32.6, 113.8, 2.6, '#fff', 'מעודן', 7.4, { weight: 900 })}${T(32.4, 115.8, 1.4, '#fff', '0.5%', 3.4, { weight: 700 })}
  ${T(63.6, 111.4, 1.6, '#fff', 'תכולה: 1 ליטר', 12, { weight: 700 })}<path d="M50 113.4H72" stroke="#fff" stroke-width=".4" stroke-dasharray="1.2 .4" opacity=".75"/>
  <rect x="${x0}" y="117.4" width="48" height="4.6" fill="${NAVY}"/>
  ${T(50, 120.6, 1.9, '#fff', 'דורות של איכות - מאז 1863', 30, { weight: 700 })}`;
  const side = `<path d="${sideD}" fill="url(#jhs)"/>
  <path d="M${x1 + 3} ${yT + 8}L${x1 + 13} ${yT + 4}M${x1 + 3} ${yT + 12}L${x1 + 13} ${yT + 8}M${x1 + 3} ${yT + 16}L${x1 + 11} ${yT + 12.8}" stroke="#fff" stroke-width=".45" stroke-dasharray="1.1 .4" opacity=".45"/>
  <path d="M${x1 + 1.4} ${yB - 1}V${yT + 1}" stroke="#fff" stroke-width="1.2" opacity=".28"/>`;
  return `<defs>${grad('jhs', [[0, '#3f6b2c'], [1, '#22451a']])}${grad('jht', [[0, '#e9e9e2'], [0.5, '#c9c9c0'], [1, '#a9a9a0']])}<clipPath id="jhf"><path d="${frontD}"/></clipPath></defs>
  ${side}
  <path d="${topD}" fill="url(#jht)"/>
  <path d="M${x0 + 2.4} ${yT - 0.9}L${x0 + dx + 1.4} ${yT - dy + 0.9}H${x1 + dx - 2.4}L${x1 - 1.4} ${yT - 0.9}Z" fill="none" stroke="#8d8d84" stroke-width=".6"/>
  <path d="${topD}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  ${screwCap(58, 23.4, 4, 3.4, { side: '#d8d8d0', top: '#f1f1ec', ridge: '#7a7a72' }, 1.3)}
  <g clip-path="url(#jhf)">${front}</g>
  <path d="M${x0 + 1.4} ${yB - 3}V${yT + 2}" stroke="#fff" stroke-width="1.1" opacity=".22"/>
  <path d="${sideD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${frontD}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

// ---------------------------------------------------------------- white rice (1 kg bags)
// The flour bag (front + side gusset) with a flat heat-sealed top. Places on
// the front are measured on the GS1 pack photos as parts of the front (fx, fy).

const RX = (fx: number) => +(FX0 + (FX1 - FX0) * fx).toFixed(2);
const RY = (fy: number) => +(FYT + (FYB - FYT) * fy).toFixed(2);

/** A flat sealed top (crimp lines) over the front and the side gusset. */
function sealTop(fill: string, side: string, h = 4.5) {
  const y = FYT - h;
  const crimp = Array.from({ length: 21 }, (_, i) => `M${FX0 + 2 + i * 2} ${+(y + 0.9).toFixed(1)}V${FYT - 0.9}`).join('');
  return `<path d="M${FX0} ${FYT}V${y}H${FX1}L${FX1 + FDX} ${y - FDY}V${FYT - FDY}L${FX1} ${FYT}Z" fill="${fill}"/>
  <path d="M${FX1} ${y}L${FX1 + FDX} ${y - FDY}V${FYT - FDY}L${FX1} ${FYT}Z" fill="${side}"/>
  <path d="${crimp}" stroke="#fff" stroke-width=".35" opacity=".28"/>
  <path d="M${FX1} ${y}V${FYT}" stroke="${INK}" stroke-width="1"/>
  <path d="M${FX0} ${FYT}V${y}H${FX1}L${FX1 + FDX} ${y - FDY}V${FYT - FDY}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** Raw long rice grains over a box (white, cream, a little shade). */
const rawRice = (n: number, box: [number, number, number, number], seed: number, keep?: (x: number, y: number) => boolean, len = 2.8) =>
  grains(n, box, len, 0.85, ['#fffbf2', '#eee3c6', '#d8c79f'], seed, keep);

/** Cooked rice heap (soft white grains) inside an ellipse. */
const cookedRice = (cx: number, cy: number, rx: number, ry: number, seed: number, extra: string[] = []) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#f6f1e2"/>` +
  grains(Math.round(rx * ry * 2.2), [cx - rx, cy - ry, 2 * rx, 2 * ry], 2.2, 0.9, ['#ffffff', '#ece3cb', ...extra], seed, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.92);

/**
 * Sugat "אורז פרסי קלאסי" 1 kg (photos: GS1 spin): clear strip on the left
 * showing the rice, black bag fading to brown-gold at the bottom, red Sugat
 * box with a gold swoosh, white "אורז / פרסי / קלאסי", gold "Classic Persian
 * Rice", a silver spoon of rice with red pepper and parsley, "1kg ק״ג".
 */
function sugatRice() {
  const red = '#d8261f';
  const gold = '#c9a050';
  const cut = RX(0.31);
  const front = `<rect x="${FX0}" y="${FYT}" width="${cut - FX0 + 0.5}" height="92" fill="#efe5cb"/>
  ${rawRice(150, [FX0 - 1, FYT, cut - FX0 + 2, 92], 11)}
  <path d="M${cut} ${FYT}H${FX1}V${FYB}H${cut}Z" fill="url(#sgb)"/>
  <path d="M${cut} ${FYT}V${FYB}" stroke="#000" stroke-width=".5" opacity=".5"/>
  <rect x="${RX(0.4)}" y="${RY(0.022)}" width="${+(RX(0.6) - RX(0.4)).toFixed(2)}" height="2.2" rx=".3" fill="${red}"/>
  <path d="M${RX(0.66)} ${RY(0.03)}H${RX(0.97)}M${RX(0.66)} ${RY(0.045)}H${RX(0.9)}" stroke="#fff" stroke-width=".45" stroke-dasharray="1 .4" opacity=".6"/>
  <path d="M${RX(0.37)} ${RY(0.135)}H${RX(0.955)}V${RY(0.268)}Q${RX(0.66)} ${RY(0.292)} ${RX(0.37)} ${RY(0.272)}Z" fill="${red}"/>
  ${T(RX(0.665), RY(0.243), 9.4, '#fff', 'סוגת', 21.5, { weight: 900 })}
  <path d="M${RX(0.43)} ${RY(0.318)}C${RX(0.6)} ${RY(0.296)} ${RX(0.82)} ${RY(0.298)} ${RX(1)} ${RY(0.284)}" fill="none" stroke="${gold}" stroke-width=".9"/>
  ${T(RX(0.7), RY(0.378), 3.6, '#fff', 'אורז', 8, { weight: 600 })}
  ${T(RX(0.665), RY(0.468), 7.4, '#fff', 'פרסי', 17.5, { weight: 600 })}
  ${T(RX(0.655), RY(0.562), 7.4, '#fff', 'קלאסי', 23, { weight: 600 })}
  ${T(RX(0.68), RY(0.628), 2.6, gold, 'Classic Persian Rice', 24.5, { weight: 600, font: SERIF })}
  <path d="M${RX(1.02)} ${RY(0.6)}C${RX(0.92)} ${RY(0.68)} ${RX(0.84)} ${RY(0.75)} ${RX(0.74)} ${RY(0.8)}" fill="none" stroke="#7d8287" stroke-width="2" stroke-linecap="round"/>
  <path d="M${RX(1.02)} ${RY(0.6)}C${RX(0.92)} ${RY(0.68)} ${RX(0.84)} ${RY(0.75)} ${RX(0.74)} ${RY(0.8)}" fill="none" stroke="#e4e7ea" stroke-width=".9" stroke-linecap="round"/>
  <ellipse cx="${RX(0.6)}" cy="${RY(0.82)}" rx="9" ry="4.6" transform="rotate(-18 ${RX(0.6)} ${RY(0.82)})" fill="#aeb3b8" stroke="#e4e7ea" stroke-width=".5"/>
  ${cookedRice(RX(0.6), RY(0.8), 8, 4.4, 5)}
  <path d="M${RX(0.5)} ${RY(0.79)}c1.2 -1.6 3 -1.4 3.4 .2c-1 .9 -2.4 1 -3.4 -.2zM${RX(0.66)} ${RY(0.815)}c1 -1 2.4 -.8 2.6 .4c-.9 .6 -2 .5 -2.6 -.4zM${RX(0.56)} ${RY(0.835)}c.8 -.8 2 -.6 2.1 .3c-.7 .5 -1.6 .4 -2.1 -.3z" fill="#c8321e"/>
  <path d="M${RX(0.62)} ${RY(0.765)}c-1.6 -1.4 -1.2 -3 .4 -2.8c.4 -1.6 2.2 -1.2 1.8 .3c1.4 .2 1.2 1.8 -.2 2zM${RX(0.47)} ${RY(0.815)}c-.8 -.9 -.4 -1.9 .5 -1.6c.4 -.8 1.4 -.4 1 .4z" fill="#3f8a2a"/>
  <circle cx="${RX(0.7)}" cy="${RY(0.795)}" r=".55" fill="#3a2a1e"/><circle cx="${RX(0.54)}" cy="${RY(0.805)}" r=".5" fill="#3a2a1e"/>
  <path d="M${RX(0.8)} ${RY(0.885)}l1.6 -1.7l1.6 1.7l-1.6 1.7zM${RX(0.88)} ${RY(0.885)}l1.6 -1.7l1.6 1.7l-1.6 1.7z" fill="${red}" stroke="#fff" stroke-width=".3"/>
  ${T(RX(0.84), RY(0.894), 1.6, '#fff', '1', 0.8)}${T(RX(0.92), RY(0.894), 1.6, '#fff', '1', 0.8)}
  ${T(RX(0.6), RY(0.952), 2.8, '#fff', '1kg ק״ג', 9.4)}
  <path d="M${RX(0.36)} ${RY(0.985)}H${RX(0.96)}" stroke="#fff" stroke-width=".5" stroke-dasharray="1.2 .4" opacity=".55"/>`;
  const side = `${sidePrint([FX1 + 4, FX1 + 7, FX1 + 10, FX1 + 13], FYT + 26, FYT + 58, '#d9d4c8')}
  <rect x="${FX1 + 3}" y="${FYT + 64}" width="11" height="6" fill="#fff" opacity=".85"/><path d="M${FX1 + 4} ${FYT + 65}V${FYT + 69}M${FX1 + 5.5} ${FYT + 65}V${FYT + 69}M${FX1 + 7.5} ${FYT + 65}V${FYT + 69}M${FX1 + 9} ${FYT + 65}V${FYT + 69}M${FX1 + 11.5} ${FYT + 65}V${FYT + 69}" stroke="#222" stroke-width=".7"/>`;
  const defs = grad('sgb', [[0, '#1d1a17'], [0.58, '#1d1a17'], [0.74, '#4f2f10'], [1, '#c48628']], true);
  return flourBag({ front, frontFill: '#1d1a17', side, sideFill: 'url(#sgb)', top: sealTop('#1d1a17', '#141210'), defs });
}

/**
 * Daawat "אורז פרסי" Persian Rice 1 kg (Willi-Food import; photos: GS1
 * spin): silver bag with black top and bottom bands and gold lines, the red
 * Willi-Food oval, the blue DAAWAT plaque, cream name panel, a gold-ringed
 * medallion (on the pack a chef's photo: a plain rice-plant emblem here), a
 * black plate of rice with peas, cashews and mint, the small plaque again in
 * the bottom band.
 */
function daawatRice() {
  const blue = '#1f2f88';
  const gold = '#c9a24a';
  const cream = '#f2e9cf';
  const plate = `<circle cx="${RX(0.5)}" cy="${RY(0.715)}" r="18" fill="#26282c"/>
  <circle cx="${RX(0.5)}" cy="${RY(0.715)}" r="17" fill="none" stroke="#4b4f55" stroke-width=".8"/>
  ${cookedRice(RX(0.5), RY(0.715), 13.6, 11.4, 21, ['#f3d36a', '#f6e39b'])}
  <g fill="#4caa3c"><circle cx="${RX(0.3)}" cy="${RY(0.7)}" r=".9"/><circle cx="${RX(0.72)}" cy="${RY(0.66)}" r=".9"/><circle cx="${RX(0.62)}" cy="${RY(0.78)}" r=".9"/><circle cx="${RX(0.38)}" cy="${RY(0.79)}" r=".8"/></g>
  <g fill="#d49a52"><path d="M${RX(0.42)} ${RY(0.66)}c1.4 -.8 2.8 0 2.6 1.2c-.6 -.4 -1.6 -.6 -2.6 -1.2z"/><path d="M${RX(0.7)} ${RY(0.74)}c1.4 -.8 2.8 0 2.6 1.2c-.6 -.4 -1.6 -.6 -2.6 -1.2z"/><path d="M${RX(0.26)} ${RY(0.75)}c1.2 -.7 2.4 0 2.2 1c-.5 -.3 -1.4 -.5 -2.2 -1z"/></g>
  <g fill="#3f8f3a" stroke="#2b6a28" stroke-width=".25"><path d="M${RX(0.5)} ${RY(0.735)}c-3.6 -.2 -5 -2.6 -4 -3.6c1.6 .2 3.6 1.4 4 3.6z"/><path d="M${RX(0.5)} ${RY(0.735)}c3.6 -.2 5 -2.6 4 -3.6c-1.6 .2 -3.6 1.4 -4 3.6z"/><path d="M${RX(0.5)} ${RY(0.735)}c-1.6 -2.6 -.8 -5 .4 -5.2c.8 1.4 .6 3.6 -.4 5.2z"/></g>`;
  const front = `<path d="M${FX0} ${RY(0.075)}C${RX(0.3)} ${RY(0.2)} ${RX(0.1)} ${RY(0.35)} ${RX(0.25)} ${RY(0.5)}M${FX1} ${RY(0.075)}C${RX(0.7)} ${RY(0.2)} ${RX(0.9)} ${RY(0.35)} ${RX(0.75)} ${RY(0.5)}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".3"/>
  <rect x="${FX0}" y="${FYT}" width="44" height="${+(RY(0.065) - FYT).toFixed(2)}" fill="#151515"/>
  <path d="M${FX0} ${RY(0.068)}H${FX1}" stroke="${gold}" stroke-width=".6"/>
  <ellipse cx="${RX(0.5)}" cy="${RY(0.105)}" rx="5.2" ry="1.7" fill="#d62a2a" stroke="#fff" stroke-width=".4"/>
  ${T(RX(0.5), RY(0.11), 1.6, '#fff', 'וילי פוד', 7)}
  <path d="M${RX(0.17)} ${RY(0.3)}H${RX(0.83)}V${RY(0.47)}Q${RX(0.83)} ${RY(0.56)} ${RX(0.5)} ${RY(0.56)}Q${RX(0.17)} ${RY(0.56)} ${RX(0.17)} ${RY(0.47)}Z" fill="#2c2621" stroke="${gold}" stroke-width=".5"/>
  <path d="M${RX(0.05)} ${RY(0.15)}H${RX(0.95)}V${RY(0.25)}L${RX(0.5)} ${RY(0.268)}L${RX(0.05)} ${RY(0.25)}Z" fill="${blue}" stroke="${gold}" stroke-width=".7" stroke-linejoin="round"/>
  ${T(RX(0.5), RY(0.235), 7.4, '#fff', 'DAAWAT', 34, { weight: 800, font: SERIF })}
  <rect x="${RX(0.2)}" y="${RY(0.27)}" width="${+(RX(0.8) - RX(0.2)).toFixed(2)}" height="${+(RY(0.375) - RY(0.27)).toFixed(2)}" fill="${cream}"/>
  ${T(RX(0.5), RY(0.318), 4.4, '#1d1a16', 'אורז פרסי', 21, { weight: 800 })}
  ${T(RX(0.5), RY(0.36), 3.1, '#1d1a16', 'PERSIAN RICE', 22, { weight: 600, font: SERIF })}
  <path d="M${RX(0.07)} ${RY(0.42)}c2 -2 4 -1 4 1c0 1.6 -2 2 -2.6 .6M${RX(0.07)} ${RY(0.42)}c2 1.4 4 1.6 5.6 0M${RX(0.93)} ${RY(0.42)}c-2 -2 -4 -1 -4 1c0 1.6 2 2 2.6 .6M${RX(0.93)} ${RY(0.42)}c-2 1.4 -4 1.6 -5.6 0" fill="none" stroke="#e6e7e9" stroke-width=".6" stroke-linecap="round"/>
  <circle cx="${RX(0.5)}" cy="${RY(0.455)}" r="7" fill="#3a2e24" stroke="${gold}" stroke-width=".9"/>
  <g stroke="${cream}" stroke-width=".45" fill="none" stroke-linecap="round"><path d="M${RX(0.5)} ${RY(0.51)}V${RY(0.41)}M${RX(0.5)} ${RY(0.5)}C${RX(0.42)} ${RY(0.47)} ${RX(0.38)} ${RY(0.43)} ${RX(0.39)} ${RY(0.405)}M${RX(0.5)} ${RY(0.5)}C${RX(0.58)} ${RY(0.47)} ${RX(0.62)} ${RY(0.43)} ${RX(0.61)} ${RY(0.405)}"/></g>
  <g fill="${cream}">${[0.415, 0.43, 0.445, 0.46, 0.475].map((fy, i) => `<ellipse cx="${RX(0.5 - 0.025 - i * 0.005)}" cy="${RY(fy)}" rx=".42" ry=".9" transform="rotate(-30 ${RX(0.5 - 0.025 - i * 0.005)} ${RY(fy)})"/><ellipse cx="${RX(0.5 + 0.025 + i * 0.005)}" cy="${RY(fy)}" rx=".42" ry=".9" transform="rotate(30 ${RX(0.5 + 0.025 + i * 0.005)} ${RY(fy)})"/>`).join('')}<ellipse cx="${RX(0.5)}" cy="${RY(0.405)}" rx=".42" ry=".9"/></g>
  ${plate}
  <path d="M${FX0} ${RY(0.86)}H${FX1}V${FYB}H${FX0}Z" fill="#151515"/>
  <path d="M${FX0} ${RY(0.857)}H${FX1}" stroke="${gold}" stroke-width=".6"/>
  <path d="M${RX(0.2)} ${RY(0.875)}H${RX(0.8)}V${RY(0.925)}H${RX(0.2)}Z" fill="${blue}" stroke="${gold}" stroke-width=".5"/>
  ${T(RX(0.5), RY(0.915), 3.6, '#fff', 'DAAWAT', 17, { weight: 800, font: SERIF })}
  <rect x="${RX(0.22)}" y="${RY(0.928)}" width="${+(RX(0.78) - RX(0.22)).toFixed(2)}" height="3.4" fill="${cream}"/>
  ${T(RX(0.5), RY(0.955), 2.4, '#1d1a16', 'אורז פרסי', 12, { weight: 800 })}
  ${T(RX(0.04), RY(0.838), 1.5, '#333', 'NET WT. 1kg', 7.4, { anchor: 'start', weight: 700 })}
  ${T(RX(0.96), RY(0.838), 1.5, '#333', 'תכולה: 1 ק״ג', 7.4, { anchor: 'end', weight: 700 })}`;
  const side = `<rect x="${FX1}" y="${FYT}" width="20" height="${+(RY(0.065) - FYT).toFixed(2)}" fill="#151515"/>
  <rect x="${FX1}" y="${RY(0.86)}" width="20" height="${+(FYB - RY(0.86)).toFixed(2)}" fill="#151515"/>
  ${sidePrint([FX1 + 4, FX1 + 7, FX1 + 10, FX1 + 13, FX1 + 16], RY(0.12), RY(0.42), '#55585c')}
  ${sidePrint([FX1 + 4, FX1 + 7, FX1 + 10], RY(0.5), RY(0.78), '#55585c')}`;
  const defs = grad('dwb', [[0, '#9a9ea4'], [0.45, '#e4e6e9'], [1, '#a2a6ab']]);
  return flourBag({ front, frontFill: 'url(#dwb)', side, sideFill: '#b3b7bc', top: sealTop('#151515', '#0d0d0d'), defs });
}

/**
 * Sunwhite Calrose Rice 1 kg (Australia; Shukha import; photos: GS1 spin):
 * clear bag printed blue, "Sunwhite" repeated in white along the top seal, a
 * red / yellow / blue racetrack frame round the window of rice, barcode and
 * label at its top, "Sunwhite" in red script up the window with "CALROSE
 * RICE", the red-rayed yellow sun at the bottom, "1 kg NET".
 */
function sunwhiteRice() {
  const blue = '#1e5cc4';
  const red = '#e0281e';
  const yellow = '#ffd21f';
  const track = (i: number) => {
    const x0 = RX(0.13 + i * 0.022);
    const x1 = RX(0.87 - i * 0.022);
    const y0 = RY(0.115 + i * 0.008);
    const y1 = RY(0.94 - i * 0.008);
    const r = (x1 - x0) / 2.2;
    return `M${x0} ${y0}H${x1}V${+(y1 - r).toFixed(2)}Q${x1} ${y1} ${+(x1 - r).toFixed(2)} ${y1}H${+(x0 + r).toFixed(2)}Q${x0} ${y1} ${x0} ${+(y1 - r).toFixed(2)}Z`;
  };
  const sunC: [number, number] = [RX(0.44), RY(0.72)];
  const rays = Array.from({ length: 20 }, (_, i) => {
    const a = (i * Math.PI) / 10;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return `M${+(sunC[0] + c * 2.6).toFixed(2)} ${+(sunC[1] + s * 2.6).toFixed(2)}L${+(sunC[0] + c * 9.4).toFixed(2)} ${+(sunC[1] + s * 9.4).toFixed(2)}`;
  }).join('');
  const sun = `<circle cx="${sunC[0]}" cy="${sunC[1]}" r="11" fill="#f39a1e"/><circle cx="${sunC[0]}" cy="${sunC[1]}" r="9.8" fill="${yellow}"/>
  <path d="${rays}" stroke="${red}" stroke-width="1.1"/>
  <circle cx="${sunC[0]}" cy="${sunC[1]}" r="6.2" fill="none" stroke="${red}" stroke-width=".5" stroke-dasharray="1.2 1"/>
  <circle cx="${sunC[0]}" cy="${sunC[1]}" r="2.6" fill="${yellow}" stroke="${red}" stroke-width=".6"/>`;
  const name = (fill: string, extra: string) =>
    T(0, 0, 9.4, fill, 'Sunwhite', 56, { weight: 800, font: "'Arial Black', Arial, 'Noto Sans', sans-serif" }).replace('<text ', `<text font-style="italic" ${extra}`);
  const front = `<path d="${track(0)}" fill="${red}"/><path d="${track(1)}" fill="${yellow}"/><path d="${track(2)}" fill="#163f9a"/><path d="${track(2.6)}" fill="#efe5cb"/>
  <g clip-path="url(#swin)">${rawRice(220, [RX(0.16), RY(0.13), 32, 76], 31, undefined, 2.2)}</g>
  <rect x="${RX(0.24)}" y="${RY(0.135)}" width="10" height="5.6" fill="#fff"/>
  <path d="M${RX(0.26)} ${RY(0.145)}V${RY(0.185)}M${RX(0.28)} ${RY(0.145)}V${RY(0.185)}M${RX(0.31)} ${RY(0.145)}V${RY(0.185)}M${RX(0.33)} ${RY(0.145)}V${RY(0.185)}M${RX(0.36)} ${RY(0.145)}V${RY(0.185)}M${RX(0.39)} ${RY(0.145)}V${RY(0.185)}M${RX(0.42)} ${RY(0.145)}V${RY(0.185)}" stroke="#222" stroke-width=".55"/>
  <rect x="${RX(0.5)}" y="${RY(0.135)}" width="12" height="10" fill="#cfe2f7" opacity=".8"/>
  ${sidePrint([RX(0.53), RX(0.58), RX(0.63), RX(0.68), RX(0.73)], RY(0.145), RY(0.235), '#2a5ab0')}
  ${sun}
  <g transform="translate(${RX(0.47)} ${RY(0.6)}) rotate(-90)">${name('#fff', 'stroke="#fff" stroke-width="1.6" stroke-linejoin="round" ')}${name(red, '')}</g>
  <g transform="translate(${RX(0.66)} ${RY(0.47)}) rotate(-90)">${T(0, 0, 3, '#1a2a55', 'CALROSE RICE', 20, { weight: 800 })}</g>
  <g transform="translate(${RX(0.77)} ${RY(0.3)}) rotate(-90)">${T(0, 0, 2.2, '#1a2a55', '1 kg NET', 9, { weight: 800 })}</g>
  <path d="M${RX(0.2)} ${RY(0.3)}C${RX(0.22)} ${RY(0.5)} ${RX(0.2)} ${RY(0.7)} ${RX(0.24)} ${RY(0.85)}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".45" stroke-linecap="round"/>
  <rect x="${FX0}" y="${FYT}" width="44" height="5" fill="#3b7fe0"/>
  ${[0, 1, 2].map((i) => T(RX(0.17 + i * 0.33), RY(0.037), 2.3, '#fff', 'Sunwhite', 11, { weight: 700 }).replace('<text ', '<text font-style="italic" ')).join('')}
  <path d="M${FX0} ${RY(0.058)}H${FX1}" stroke="#fff" stroke-width=".5" opacity=".7"/>`;
  const side = `${[0, 1, 2, 3].map((i) => `<path d="M${FX1 + 3 + i * 4} ${RY(0.2)}V${RY(0.9)}" stroke="#2a66cc" stroke-width="1.4" opacity=".5"/>`).join('')}
  <g transform="translate(${FX1 + 11} ${RY(0.55)}) rotate(-90)">${T(0, 0, 5, '#fff', 'SHUKHA', 26, { weight: 800 })}</g>`;
  const defs = `${grad('swb', [[0, '#1b55b8'], [0.5, '#2f74dc'], [1, '#1a52b2']])}<clipPath id="swin"><path d="${track(2.6)}"/></clipPath>`;
  return flourBag({ front, frontFill: 'url(#swb)', side, sideFill: blue, top: sealTop('#3b7fe0', '#2a66c8', 3.4), defs });
}

/**
 * Shkedia Plus "אורז יסמין" 1 kg (Thailand; photos: GS1 spin): royal blue
 * bag with a darker damask print, the round Shkedia logo (a tree), the
 * lime "פלוס+" pill, an open window with wooden shutters looking out on
 * green hills and fields, a gold bowl of white rice, the gold band with
 * "אורז יסמין" and "תכולה: 1 ק״ג" under it.
 */
function shkediaRice() {
  const navy = '#1b2f6b';
  // Damask: mirrored scrolls round a small lily, a shade darker than the bag.
  const motif = `<g fill="none" stroke="#1f63bb" stroke-width=".75" stroke-linecap="round" opacity=".85"><path d="M9 3C7.6 4.6 7.6 6.4 9 7.6C10.4 6.4 10.4 4.6 9 3ZM9 7.6V10.6M9 9C7 7.6 4.4 7.8 3.6 9.8C3 11.6 4.8 12.8 6 11.8C6.8 11 6.2 9.8 5.2 10.2M9 9C11 7.6 13.6 7.8 14.4 9.8C15 11.6 13.2 12.8 12 11.8C11.2 11 11.8 9.8 12.8 10.2M9 10.6C7.8 13 5 14.6 1.6 14.2M9 10.6C10.2 13 13 14.6 16.4 14.2M0 4C2 3 3.4 1.4 3.4 0M18 4C16 3 14.6 1.4 14.6 0"/></g>`;
  const wx0 = RX(0.25);
  const wx1 = RX(0.75);
  const wy0 = RY(0.345);
  const wy1 = RY(0.72);
  const slats = (x0: number, x1: number) =>
    Array.from({ length: 13 }, (_, i) => `M${x0} ${+(wy0 + 1.4 + i * 2.5).toFixed(2)}H${x1}`).join('');
  const rows = Array.from({ length: 9 }, (_, i) => `M${+(RX(0.5) - 1 + i * 0.4).toFixed(2)} ${RY(0.55)}L${+(RX(0.29) + i * 2.4).toFixed(2)} ${RY(0.68)}`).join('');
  const front = `<rect x="${FX0}" y="${FYT}" width="44" height="92" fill="url(#skd)"/>
  <circle cx="${RX(0.5)}" cy="${RY(0.27)}" r="5" fill="#fff" stroke="#333" stroke-width=".4"/>
  <circle cx="${RX(0.5)}" cy="${RY(0.27)}" r="4.2" fill="none" stroke="#333" stroke-width=".25"/>
  <path d="M${RX(0.5)} ${RY(0.29)}V${RY(0.273)}M${RX(0.5)} ${RY(0.28)}l-.8 -.7M${RX(0.5)} ${RY(0.279)}l.8 -.7" stroke="#3a2a1a" stroke-width=".45"/>
  <ellipse cx="${RX(0.5)}" cy="${RY(0.262)}" rx="2.3" ry="1.5" fill="#2e5a2a"/>
  ${T(RX(0.5), RY(0.245), 0.9, '#333', 'שקדיה', 3)}${T(RX(0.5), RY(0.302), 0.8, '#333', 'SHKEDIA', 3.4)}
  <rect x="${RX(0.39)}" y="${RY(0.312)}" width="9.6" height="3" rx="1.5" fill="#dfe83a" stroke="#fff" stroke-width=".3"/>
  ${T(RX(0.5), RY(0.335), 2.2, '#2f8a2c', 'פלוס+', 6)}
  <rect x="${wx0}" y="${wy0}" width="${+(wx1 - wx0).toFixed(2)}" height="${+(wy1 - wy0).toFixed(2)}" fill="#a98458"/>
  <path d="M${RX(0.33)} ${wy0 + 1.6}H${RX(0.67)}V${wy1}H${RX(0.33)}Z" fill="url(#sks)"/>
  <path d="M${RX(0.33)} ${RY(0.5)}C${RX(0.42)} ${RY(0.47)} ${RX(0.5)} ${RY(0.5)} ${RX(0.58)} ${RY(0.47)}C${RX(0.62)} ${RY(0.46)} ${RX(0.65)} ${RY(0.47)} ${RX(0.67)} ${RY(0.48)}V${wy1}H${RX(0.33)}Z" fill="#6f9a8c"/>
  <path d="M${RX(0.33)} ${RY(0.55)}C${RX(0.45)} ${RY(0.52)} ${RX(0.56)} ${RY(0.54)} ${RX(0.67)} ${RY(0.52)}V${wy1}H${RX(0.33)}Z" fill="#7fae4a"/>
  <path d="${rows}" stroke="#5f8d2e" stroke-width=".45"/>
  <path d="M${RX(0.33)} ${RY(0.53)}c1.4 -1 2.6 -.6 3.2 .4c.8 -.8 2 -.6 2.4 .2" fill="#3f6e2c"/>
  <path d="M${RX(0.2)} ${wy0}H${RX(0.33)}V${wy1}H${RX(0.2)}Z" fill="#c9ab7e" stroke="#7a5a36" stroke-width=".4"/>
  <path d="M${RX(0.67)} ${wy0}H${RX(0.8)}V${wy1}H${RX(0.67)}Z" fill="#c9ab7e" stroke="#7a5a36" stroke-width=".4"/>
  <path d="${slats(RX(0.215), RX(0.315))}${slats(RX(0.685), RX(0.785))}" stroke="#8a6a44" stroke-width=".55"/>
  <path d="M${wx0} ${wy0}H${wx1}" stroke="#7a5a36" stroke-width="1.2"/>
  ${cookedRice(RX(0.5), RY(0.705), 15, 5.6, 41)}
  <path d="M${RX(0.15)} ${RY(0.72)}H${RX(0.85)}C${RX(0.8)} ${RY(0.8)} ${RX(0.2)} ${RY(0.8)} ${RX(0.15)} ${RY(0.72)}Z" fill="url(#skg)" stroke="#8a6420" stroke-width=".4"/>
  <ellipse cx="${RX(0.5)}" cy="${RY(0.72)}" rx="${+(RX(0.85) - RX(0.5)).toFixed(2)}" ry="1.2" fill="none" stroke="#f2d78e" stroke-width=".7"/>
  <rect x="${FX0}" y="${RY(0.8)}" width="44" height="${+(RY(0.885) - RY(0.8)).toFixed(2)}" fill="url(#skg)"/>
  <path d="M${FX0} ${RY(0.8)}H${FX1}M${FX0} ${RY(0.885)}H${FX1}" stroke="#8a6420" stroke-width=".4"/>
  ${T(RX(0.5), RY(0.868), 6.6, navy, 'אורז יסמין', 33, { weight: 900 })}
  ${T(RX(0.5), RY(0.94), 2.6, '#fff', 'תכולה: 1 ק״ג', 16, { weight: 800 })}`;
  const side = `<rect x="${FX1}" y="${FYT}" width="20" height="92" fill="url(#skd)"/>
  <rect x="${FX1 + 4}" y="${RY(0.12)}" width="12" height="16" fill="#fff"/>
  ${sidePrint([FX1 + 6, FX1 + 9, FX1 + 12, FX1 + 14.5], RY(0.14), RY(0.27), '#555')}
  <rect x="${FX1}" y="${RY(0.8)}" width="20" height="${+(RY(0.885) - RY(0.8)).toFixed(2)}" fill="url(#skg)"/>`;
  const defs = `${grad('skb', [[0, '#1d61b8'], [0.5, '#3f93e4'], [1, '#1d60b4']])}
  <pattern id="skd" width="18" height="16" patternUnits="userSpaceOnUse" x="${FX0 - 2}" y="${FYT}"><rect width="18" height="16" fill="#3083dc"/>${motif}</pattern>
  ${grad('sks', [[0, '#e9f4fb'], [1, '#a9d3f0']], true)}${grad('skg', [[0, '#b3832c'], [0.5, '#f0d48c'], [1, '#b3832c']])}`;
  return flourBag({ front, frontFill: 'url(#skb)', side, sideFill: '#2a73c8', top: sealTop('#2a74cc', '#1d5fae'), defs });
}

// ---------------------------------------------------------------- dry pasta

/** One penne (a ridged tube cut on the slant), centred at x,y, turned by `a`. */
const penne = (x: number, y: number, a: number, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-4.6 -1.3L3.4 -1.3L4.6 1.3L-3.4 1.3Z" fill="#f8d257" stroke="#a8700f" stroke-width=".4" stroke-linejoin="round"/><path d="M-3.4 -.45H3.6M-3 .45H4" stroke="#d29a26" stroke-width=".28"/><ellipse cx="4" cy="0" rx=".55" ry="1.25" transform="rotate(-24 4 0)" fill="#b9821c"/></g>`;

/** A heap of penne over a box (seeded). */
function pennePile(n: number, box: [number, number, number, number], seed: number, k = 1) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) out += penne(+(box[0] + r() * box[2]).toFixed(1), +(box[1] + r() * box[3]).toFixed(1), Math.round(r() * 180), +(k * (0.85 + r() * 0.3)).toFixed(2));
  return out;
}

/**
 * Osem "פסטה צינורות" 500 g (photos: GS1 spin): red / yellow / orange
 * gingham bag with a window full of penne, the yellow name card with the red
 * Osem oval, "100% חיטת דורום", the 11-minute clock and "500 גרם".
 */
function osemPasta() {
  const red = '#e2261b';
  const brown = '#6b3a12';
  const win: [number, number, number, number] = [FX0, RY(0.2), 44, +(RY(0.64) - RY(0.2)).toFixed(2)];
  const front = `${gingham(FX0, FYT, 44, 92, 4.4, '#f6c51c', red)}
  <rect x="${FX0}" y="${FYT}" width="44" height="92" fill="#f39a1e" opacity=".18"/>
  <rect x="${win[0]}" y="${win[1]}" width="${win[2]}" height="${win[3]}" fill="#e9b93a"/>
  <g clip-path="url(#oswin)">${pennePile(70, [win[0] - 3, win[1] - 2, 50, win[3] + 4], 5, 1.45)}</g>
  <path d="M${FX0} ${win[1]}H${FX1}M${FX0} ${win[1] + win[3]}H${FX1}" stroke="#c4901f" stroke-width=".4"/>
  <path d="M${RX(0.2)} ${RY(0.1)}H${RX(0.97)}V${RY(0.36)}Q${RX(0.97)} ${RY(0.38)} ${RX(0.94)} ${RY(0.38)}H${RX(0.23)}Q${RX(0.2)} ${RY(0.38)} ${RX(0.2)} ${RY(0.36)}Z" fill="#f9d64a"/>
  <path d="M${RX(0.2)} ${RY(0.1)}H${RX(0.97)}V${RY(0.13)}H${RX(0.2)}Z" fill="#f4a21e" opacity=".7"/>
  <ellipse cx="${RX(0.58)}" cy="${RY(0.18)}" rx="10.5" ry="3.4" fill="${red}"/>
  <ellipse cx="${RX(0.58)}" cy="${RY(0.18)}" rx="9.2" ry="2.6" fill="#fff"/>
  <ellipse cx="${RX(0.58)}" cy="${RY(0.18)}" rx="8.6" ry="2.2" fill="${red}"/>
  ${T(RX(0.62), RY(0.191), 3.2, '#fff', 'אסם', 8.6, { weight: 900 })}
  <path d="M${RX(0.42)} ${RY(0.196)}c-.2 -1.4 .4 -2.4 1 -2.8c.4 1 .1 2 -1 2.8z" fill="#fff"/>
  ${T(RX(0.6), RY(0.278), 4.8, brown, 'פסטה', 13, { weight: 900 })}
  ${T(RX(0.6), RY(0.345), 3.4, brown, 'צינורות', 13, { weight: 700 })}
  <rect x="${RX(0.47)}" y="${RY(0.665)}" width="15" height="7.4" rx="1" fill="#f9d64a" opacity=".92"/>
  ${T(RX(0.64), RY(0.69), 2.6, brown, '100%', 6.2, { weight: 900 })}
  ${T(RX(0.64), RY(0.72), 2.2, brown, 'חיטת דורום', 11, { weight: 800 })}
  <circle cx="${RX(0.64)}" cy="${RY(0.775)}" r="2.7" fill="#f9d64a" stroke="${brown}" stroke-width=".5"/>
  ${T(RX(0.64), RY(0.785), 2.1, brown, '11', 2.4, { weight: 900 })}
  <rect x="${RX(0.47)}" y="${RY(0.84)}" width="15" height="3.8" rx="1" fill="#f9d64a" stroke="${brown}" stroke-width=".35"/>
  ${T(RX(0.64), RY(0.872), 2.4, brown, '500 גרם', 10, { weight: 900 })}
  <rect x="${RX(0.04)}" y="${RY(0.7)}" width="9" height="4.4" fill="#fff"/><path d="M${RX(0.07)} ${RY(0.72)}H${RX(0.22)}M${RX(0.07)} ${RY(0.74)}H${RX(0.2)}" stroke="#555" stroke-width=".5"/>
  <path d="M${RX(0.1)} ${RY(0.24)}C${RX(0.12)} ${RY(0.36)} ${RX(0.1)} ${RY(0.5)} ${RX(0.13)} ${RY(0.6)}" fill="none" stroke="#fff" stroke-width="1.3" opacity=".45" stroke-linecap="round"/>`;
  const side = `${gingham(FX1, FYT, 20, 92, 4.4, '#f6c51c', red)}<rect x="${FX1 + 3}" y="${RY(0.25)}" width="12" height="30" fill="#f9d64a" opacity=".9"/>
  ${sidePrint([FX1 + 5, FX1 + 8, FX1 + 11, FX1 + 13.5], RY(0.27), RY(0.55), brown)}`;
  const defs = `<clipPath id="oswin"><rect x="${win[0]}" y="${win[1]}" width="${win[2]}" height="${win[3]}"/></clipPath>`;
  return flourBag({ front, frontFill: '#f6c51c', side, sideFill: '#f6c51c', top: sealTop('#e85b1e', '#c8461a'), defs });
}

/**
 * Barilla Spaghetti n.5 500 g (photos: GS1 spin): the long navy box, drawn
 * lying across the picture in a 3/4 view: "BARILLA CLASSIC" in red,
 * "SPAGHETTI N°5" in thin white capitals, the red oval with "DAL 1877" and
 * the white Barilla name, a fan of spaghetti behind it, "AL DENTE 10 MIN.",
 * "500g".
 */
function barillaPasta() {
  const navy = '#1f2f66';
  const red = '#e4314b';
  const W = 112;
  const H = 26;
  const D = 7;
  const x0 = -W / 2;
  const y0 = -H / 2;
  const front = `M${x0} ${y0}H${x0 + W}V${y0 + H}H${x0}Z`;
  const top = `M${x0} ${y0}L${x0 + D} ${y0 - D * 0.7}H${x0 + W + D}L${x0 + W} ${y0}Z`;
  const end = `M${x0 + W} ${y0}L${x0 + W + D} ${y0 - D * 0.7}V${y0 + H - D * 0.7}L${x0 + W} ${y0 + H}Z`;
  const strands = Array.from({ length: 22 }, (_, i) => {
    const bx = -6 + i * 0.9;
    const tx = -10 + i * 2.4;
    const c = ['#f2c94c', '#e9b53a', '#f6d66a', '#d99f2a'][i % 4];
    return `<path d="M${bx} ${y0 + H + 2}L${tx + 12} ${y0 - 2 + (i % 3)}" stroke="${c}" stroke-width="1.05" stroke-linecap="round"/>`;
  }).join('');
  const print = `${strands}
  <ellipse cx="2" cy="2" rx="16" ry="8.4" fill="${red}"/>
  ${T(2, -2.6, 1.9, '#fff', 'DAL 1877', 11, { weight: 700 })}
  ${T(2, 4.6, 7.6, '#fff', 'Barilla', 24, { weight: 900 }).replace('<text ', '<text font-style="italic" ')}
  ${T(x0 + 18, y0 + 8.6, 1.8, red, 'BARILLA CLASSIC', 21, { weight: 800 })}
  ${T(x0 + 18, y0 + 14.4, 4.4, '#fff', 'SPAGHETTI', 28, { weight: 300 })}
  ${T(x0 + 18, y0 + 20.4, 4.4, '#fff', 'N°5', 10, { weight: 300 })}
  ${T(x0 + W - 18, y0 + 11.6, 2.2, red, 'AL DENTE 10 MIN.', 24, { weight: 800 })}
  ${T(x0 + W - 12, y0 + 20.6, 2.6, '#fff', '500g', 7.4, { weight: 500 })}`;
  return `<defs><clipPath id="baf"><path d="${front}"/></clipPath>${grad('bat', [[0, '#2b3c78'], [1, '#18264f']])}</defs>
  <g transform="translate(60 68) rotate(-32)">
  <path d="${top}" fill="url(#bat)"/>
  <path d="${end}" fill="#141f45"/>
  ${sidePrint([x0 + W + 2.4, x0 + W + 4.6], y0 - 1, y0 + H - 6, '#c9cfe0')}
  <path d="${front}" fill="${navy}"/>
  <g clip-path="url(#baf)">${print}</g>
  <path d="M${x0 + 2} ${y0 + 1.6}H${x0 + W - 2}" stroke="#fff" stroke-width=".7" opacity=".18"/>
  <path d="${top}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${end}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  </g>`;
}

/**
 * La Molisana Spaghetti No. 15 500 g (photos: GS1 spin): tall white bag with
 * a soft grey field engraving, the red round 1912 crest, "la Molisana" in a
 * brown script, the grey "TRAFILATA AL BRONZO" seal, a long window of
 * spaghetti with the red round badge, the Hebrew name line and "500 גרם".
 */
function molisanaPasta() {
  const x0 = 46;
  const x1 = 80;
  const yT = 14;
  const yB = 118;
  const dx = 7;
  const dy = 3.4;
  const brown = '#4a2c1c';
  const red = '#c4202a';
  const X = (f: number) => +(x0 + (x1 - x0) * f).toFixed(2);
  const Y = (f: number) => +(yT + (yB - yT) * f).toFixed(2);
  const front = `M${x0} ${yT}H${x1}V${yB}H${x0}Z`;
  const side = `M${x1} ${yT}L${x1 + dx} ${yT - dy}V${yB - dy}L${x1} ${yB}Z`;
  const sealT = `M${x0} ${yT}V${yT - 5}H${x1}L${x1 + dx} ${yT - 5 - dy}V${yT - dy}L${x1} ${yT}Z`;
  const sealB = `M${x0} ${yB}V${yB + 4}H${x1}L${x1 + dx} ${yB + 4 - dy}V${yB - dy}L${x1} ${yB}Z`;
  const strands = Array.from({ length: 30 }, (_, i) => `<path d="M${+(X(0.07) + i * 1 + ((i * 7) % 3) * 0.15).toFixed(2)} ${+(Y(0.48) + ((i * 5) % 4) * 0.5).toFixed(2)}V${Y(0.885)}" stroke="${['#e8cf86', '#d9b964', '#f3e0a6', '#cfae57'][i % 4]}" stroke-width=".72"/>`).join('');
  const print = `<path d="M${x0} ${Y(0.3)}C${X(0.3)} ${Y(0.27)} ${X(0.6)} ${Y(0.33)} ${x1} ${Y(0.29)}M${x0} ${Y(0.36)}C${X(0.4)} ${Y(0.33)} ${X(0.7)} ${Y(0.38)} ${x1} ${Y(0.35)}M${X(0.1)} ${Y(0.42)}c3 -3 6 -3 8 0M${X(0.62)} ${Y(0.4)}c3 -2.6 6 -2.6 8 0" fill="none" stroke="#bdbab4" stroke-width=".6" opacity=".7"/>
  <circle cx="${X(0.5)}" cy="${Y(0.12)}" r="5" fill="${red}"/><circle cx="${X(0.5)}" cy="${Y(0.12)}" r="3.3" fill="#fff"/><circle cx="${X(0.5)}" cy="${Y(0.12)}" r="2.6" fill="${red}"/>
  <path d="M${X(0.45)} ${Y(0.125)}V${Y(0.1)}H${X(0.55)}V${Y(0.125)}Q${X(0.5)} ${Y(0.142)} ${X(0.45)} ${Y(0.125)}Z" fill="#fff"/>
  ${T(X(0.5), Y(0.18), 1.2, red, '1912', 3)}
  ${T(X(0.18), Y(0.225), 2.6, brown, 'la', 2.6, { weight: 700, font: SCRIPT })}
  ${T(X(0.55), Y(0.255), 7.2, brown, 'Molisana', 28, { weight: 700, font: SCRIPT })}
  <circle cx="${X(0.5)}" cy="${Y(0.385)}" r="10.4" fill="#f3f2ef" stroke="#b9b6b0" stroke-width=".5"/>
  <circle cx="${X(0.5)}" cy="${Y(0.385)}" r="8.6" fill="none" stroke="#d2cfc9" stroke-width=".4"/>
  ${T(X(0.5), Y(0.35), 1.4, '#55524c', 'GRANO SELEZIONATO', 13)}
  ${T(X(0.5), Y(0.378), 1.3, '#55524c', 'PASTA', 4.4)}
  ${T(X(0.5), Y(0.398), 2.2, '#3d3a35', 'TRAFILATA AL BRONZO', 19, { weight: 600, font: SERIF })}
  ${T(X(0.5), Y(0.415), 1.2, '#55524c', 'MADE IN ITALY', 9)}
  ${T(X(0.5), Y(0.437), 1.2, '#55524c', 'DECORTICATO A PIETRA', 13)}
  <rect x="${X(0.06)}" y="${Y(0.48)}" width="${+(X(0.94) - X(0.06)).toFixed(2)}" height="${+(Y(0.885) - Y(0.48)).toFixed(2)}" fill="#f7efd6"/>
  ${strands}
  <circle cx="${X(0.5)}" cy="${Y(0.815)}" r="4.2" fill="${red}"/><rect x="${X(0.5) - 2}" y="${Y(0.815) - 2}" width="4" height="4" fill="#fff"/>
  <path d="M${X(0.5) - 1.4} ${Y(0.815) - 1.4}h1v1h-1zM${X(0.5) + 0.4} ${Y(0.815) - 1.4}h1v1h-1zM${X(0.5) - 1.4} ${Y(0.815) + 0.4}h1v1h-1zM${X(0.5) + 0.2} ${Y(0.815) + 0.2}h.6v.6h-.6z" fill="#222"/>
  ${T(X(0.5), Y(0.915), 1.8, '#2a2622', 'ספגטי №15 - פסטה מקמח דורום', 27, { weight: 800 })}
  ${T(X(0.5), Y(0.945), 1.7, '#2a2622', '500 גרם', 6.4, { weight: 700 })}
  ${T(X(0.5), Y(0.98), 1.9, brown, 'Molisana', 7, { weight: 700, font: SCRIPT })}`;
  return `<defs><clipPath id="mlf"><path d="${front}"/></clipPath>${shade('mlh', 0.06, 0.12)}</defs>
  <path d="${sealT}" fill="#efeeea"/><path d="${sealB}" fill="#efeeea"/>
  <path d="M${x0 + 2} ${yT - 4}V${yT - 1}M${x0 + 4} ${yT - 4}V${yT - 1}M${x0 + 6} ${yT - 4}V${yT - 1}M${x1 - 6} ${yT - 4}V${yT - 1}M${x1 - 4} ${yT - 4}V${yT - 1}M${x1 - 2} ${yT - 4}V${yT - 1}" stroke="#c9c6bf" stroke-width=".4"/>
  <path d="${side}" fill="#dcdad5"/>
  <path d="M${x1 + 2.4} ${yT + 4}L${x1 + 2.4} ${yB - 6}M${x1 + 4.6} ${yT + 3}V${yB - 7}" stroke="#9c9890" stroke-width=".6" stroke-dasharray="2 .8" opacity=".6"/>
  <path d="${front}" fill="#f6f5f2"/>
  <g clip-path="url(#mlf)">${print}</g>
  <path d="${front}" fill="url(#mlh)"/>
  <path d="${sealT}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${sealB}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

// ---------------------------------------------------------------- canned crushed tomatoes

/** A tomato (round, a few shine marks, a green star on top), r = radius. */
const tomato = (x: number, y: number, r: number, c = '#e0301e', stem = true) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#9a1a10" stroke-width="${+(r * 0.06).toFixed(2)}"/><ellipse cx="${+(x - r * 0.35).toFixed(2)}" cy="${+(y - r * 0.4).toFixed(2)}" rx="${+(r * 0.28).toFixed(2)}" ry="${+(r * 0.16).toFixed(2)}" fill="#fff" opacity=".45"/>` +
  (stem ? `<path d="M${x} ${+(y - r * 0.95).toFixed(2)}l${+(r * 0.35).toFixed(2)} ${+(-r * 0.12).toFixed(2)}l${+(-r * 0.2).toFixed(2)} ${+(r * 0.22).toFixed(2)}l${+(r * 0.15).toFixed(2)} ${+(r * 0.28).toFixed(2)}l${+(-r * 0.3).toFixed(2)} ${+(-r * 0.15).toFixed(2)}l${+(-r * 0.3).toFixed(2)} ${+(r * 0.15).toFixed(2)}l${+(r * 0.15).toFixed(2)} ${+(-r * 0.28).toFixed(2)}l${+(-r * 0.2).toFixed(2)} ${+(-r * 0.22).toFixed(2)}z" fill="#3d8a2c"/>` : '');

/**
 * Pri-Nir "עגבניות מרוסקות" 800 g (photos: GS1 spin): tall can with a gold
 * ring-pull lid; white label with a torn red brush band at the top, the green
 * tomato-leaf star, the red "פרי ניר" name on a white tag, tomatoes in an
 * orange colander, the dark red "עגבניות מרוסקות" card, the green "no
 * preservatives" tag and "תכולה: 800 גרם".
 */
function priNirCrushed() {
  const cx = 64;
  const rx = 38;
  const ry = 10;
  const top = 30;
  const bot = 108;
  const L = cx - rx;
  const R = cx + rx;
  const body = `M${L} ${top}V${bot}A${rx} ${ry} 0 0 0 ${R} ${bot}V${top}A${rx} ${ry} 0 0 1 ${L} ${top}Z`;
  const red = '#d92a1f';
  const star = `<g transform="translate(40 55) scale(1.25) translate(-53 -50)"><path d="M44 52L50.5 47.2L49.2 39.6L55.2 44.8L62 41.6L58.6 48.4L64 53.2L56.8 52.6L53.4 59.6L51.6 52.2Z" fill="#2f9a3e" stroke="#16602a" stroke-width=".7" stroke-linejoin="round"/>
  <path d="M51.6 52.2L50.6 49M55.2 44.8L54 49" stroke="#9fd38f" stroke-width=".6"/></g>`;
  const colander = `<path d="M52 94H96L92 103Q74 108 56 103Z" fill="#e8722a" stroke="#a9481a" stroke-width=".6"/>
  <ellipse cx="74" cy="94" rx="22" ry="3.2" fill="#f08a3e" stroke="#a9481a" stroke-width=".6"/>
  <g fill="#9a3a14">${[58, 63, 68, 73, 78, 83, 88].map((x, i) => `<circle cx="${x}" cy="${97.6 + (i % 2) * 2.2}" r=".7"/>`).join('')}</g>`;
  const print = `<rect x="${L}" y="${top - 12}" width="${2 * rx}" height="${bot - top + 24}" fill="#f4f1ea"/>
  <path d="M${L + 16} ${top}V${bot + 10}M${L + 40} ${top}V${bot + 10}M${L + 62} ${top}V${bot + 10}" stroke="#ddd8cc" stroke-width=".6"/>
  <path d="M${L} ${top - 4}H${R}V${top + 22}C${R - 10} ${top + 24} ${R - 18} ${top + 20} ${R - 28} ${top + 25}C${R - 38} ${top + 30} ${R - 46} ${top + 24} ${R - 56} ${top + 31}C${R - 64} ${top + 35} ${R - 70} ${top + 30} ${L} ${top + 34}Z" fill="${red}"/>
  <path d="M${L + 26} ${top + 12}L${R - 3} ${top + 8}L${R - 2} ${top + 22}L${L + 28} ${top + 26}Z" fill="#fff"/>
  ${T(cx + 13, top + 21.6, 10, red, 'פריניר', 38, { weight: 900 }).replace('<text ', '<text font-style="italic" ')}
  ${star}
  ${colander}
  ${tomato(66, 87, 7.4)}${tomato(80, 86, 7.8)}${tomato(91, 80, 6.6)}${tomato(73, 76, 7)}${tomato(87, 92, 6, '#e63a22', false)}
  <g transform="rotate(-6 46 79)"><rect x="29" y="70" width="34" height="19" fill="#8e1b1f"/>
  ${T(46, 78.2, 5.4, '#fff', 'עגבניות', 22, { weight: 700, font: SCRIPT })}${T(46, 85.6, 5.4, '#fff', 'מרוסקות', 23, { weight: 700, font: SCRIPT })}</g>
  <path d="M60 105H96L94.6 111H58.6Z" fill="#2f9a3e"/>
  ${T(77, 109.4, 3.2, '#fff', 'ללא חומרים משמרים', 32, { weight: 800 })}
  ${T(44, 103.6, 2.4, '#3a3a3a', 'תכולה: 800 גרם', 15, { weight: 800 })}`;
  const lid = `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="url(#pnl)"/>
  <ellipse cx="${cx}" cy="${top}" rx="${rx - 2.8}" ry="${ry - 1.8}" fill="none" stroke="#9c8236" stroke-width=".8"/>
  <ellipse cx="${cx}" cy="${top}" rx="${rx - 8}" ry="${ry - 3.4}" fill="none" stroke="#c9b066" stroke-width=".6"/>
  <ellipse cx="${cx}" cy="${top}" rx="${rx - 16}" ry="${ry - 5.4}" fill="none" stroke="#c9b066" stroke-width=".5"/>
  <path d="M${cx - 22} ${top - 4}Q${cx - 17} ${top - 9} ${cx - 8} ${top - 8}Q${cx} ${top - 7} ${cx - 2} ${top - 3}Q${cx - 10} ${top - 0.6} ${cx - 22} ${top - 4}Z" fill="#e3e3df" stroke="#8a8a84" stroke-width=".6"/>
  <ellipse cx="${cx - 11}" cy="${top - 5}" rx="4" ry="1.6" fill="#c9b066" stroke="#8a8a84" stroke-width=".5"/>`;
  return `<defs><clipPath id="pnb"><path d="${body}"/></clipPath>${shade('pnh', 0.28, 0.36)}${grad('pnl', [[0, '#a8893a'], [0.35, '#f1dc96'], [0.7, '#cdb064'], [1, '#9a7c2e']])}${grad('pnr', [[0, '#9c7d30'], [0.3, '#e6cf86'], [1, '#8a6c24']])}</defs>
  <path d="${body}" fill="#f4f1ea"/>
  <g clip-path="url(#pnb)">${print}
  <path d="M${L} ${top}A${rx} ${ry} 0 0 0 ${R} ${top}V${top + 2.6}A${rx} ${ry} 0 0 1 ${L} ${top + 2.6}Z" fill="url(#pnr)"/>
  <path d="M${L} ${bot - 2.6}A${rx} ${ry} 0 0 0 ${R} ${bot - 2.6}V${bot + ry}H${L}Z" fill="url(#pnr)"/>
  <path d="${body}" fill="url(#pnh)"/></g>
  <path d="${body}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  ${lid}
  <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="2"/>`;
}

// ---------------------------------------------------------------- green olive cans (Motola, Beit HaShita, Pri-Nir)

/** A tall food can in a 3/4 view: `print(L, R)` is drawn on its side, then shading, rims and the lid with a ring pull. */
function oliveCan(id: string, print: (L: number, R: number) => string, lid: 'silver' | 'gold', defs = '') {
  const cx = 64;
  const rx = 34;
  const ry = 9;
  const top = 24;
  const bot = 110;
  const L = cx - rx;
  const R = cx + rx;
  const body = `M${L} ${top}V${bot}A${rx} ${ry} 0 0 0 ${R} ${bot}V${top}A${rx} ${ry} 0 0 1 ${L} ${top}Z`;
  const [a, b, c, d, line, ring] = lid === 'gold'
    ? ['#a8893a', '#f1dc96', '#cdb064', '#9a7c2e', '#9c8236', '#c9b066']
    : ['#8f949a', '#eef0f2', '#c3c7cc', '#80858b', '#7c8187', '#b5babf'];
  return `<defs><clipPath id="${id}b"><path d="${body}"/></clipPath>${shade(`${id}h`, 0.3, 0.38)}${grad(`${id}l`, [[0, a], [0.35, b], [0.7, c], [1, d]])}${grad(`${id}r`, [[0, d], [0.3, b], [1, a]])}${defs}</defs>
  <path d="${body}" fill="#f4f1ea"/>
  <g clip-path="url(#${id}b)">${print(L, R)}
  <path d="M${L} ${top}A${rx} ${ry} 0 0 0 ${R} ${top}V${top + 2.6}A${rx} ${ry} 0 0 1 ${L} ${top + 2.6}Z" fill="url(#${id}r)"/>
  <path d="M${L} ${bot - 2.6}A${rx} ${ry} 0 0 0 ${R} ${bot - 2.6}V${bot + ry}H${L}Z" fill="url(#${id}r)"/>
  <path d="${body}" fill="url(#${id}h)"/></g>
  <path d="${body}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="url(#${id}l)"/>
  <ellipse cx="${cx}" cy="${top}" rx="${rx - 2.6}" ry="${ry - 1.7}" fill="none" stroke="${line}" stroke-width=".8"/>
  <ellipse cx="${cx}" cy="${top}" rx="${rx - 8}" ry="${ry - 3.2}" fill="none" stroke="${ring}" stroke-width=".6"/>
  <path d="M${cx - 20} ${top - 3.6}Q${cx - 15} ${top - 8.4} ${cx - 7} ${top - 7.4}Q${cx} ${top - 6.4} ${cx - 2} ${top - 2.8}Q${cx - 9} ${top - 0.6} ${cx - 20} ${top - 3.6}Z" fill="#e3e3df" stroke="#8a8a84" stroke-width=".6"/>
  <ellipse cx="${cx - 10}" cy="${top - 4.6}" rx="3.6" ry="1.5" fill="${ring}" stroke="#8a8a84" stroke-width=".5"/>
  <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="2"/>`;
}

/** A green olive at x, y (half length `s`), turned `rot` degrees; `pit` = the hole of a pitted olive. */
function greenOlive(x: number, y: number, s: number, rot: number, pit = false, fill = '#a7b43a') {
  const f = (v: number) => +v.toFixed(2);
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="${s}" ry="${f(s * 0.74)}" fill="${fill}" stroke="#5d6a14" stroke-width=".5"/>
  <ellipse cx="${f(-s * 0.3)}" cy="${f(-s * 0.32)}" rx="${f(s * 0.36)}" ry="${f(s * 0.16)}" fill="#fff" opacity=".45"/>${pit
    ? `<ellipse cx="${f(s * 0.52)}" rx="${f(s * 0.26)}" ry="${f(s * 0.3)}" fill="#8a5a1c" stroke="#5d6a14" stroke-width=".4"/><ellipse cx="${f(s * 0.56)}" rx="${f(s * 0.14)}" ry="${f(s * 0.17)}" fill="#5a3410"/>`
    : `<circle cx="${f(s * 0.9)}" r="${f(s * 0.1)}" fill="#6b5a1e"/>`}</g>`;
}

/**
 * Motola "זיתים ירוקים נטולי גלעין" 560 g (photos: GS1 spin): a painted
 * village house and green hills on a sky top, the red "מוטולה" box with a
 * yellow edge, a green round "ללא חומר משמר / Preservative Free" badge with
 * a leaf, big pitted green olives, the red sodium label, a blue band with
 * white "זיתים ירוקים / נטולי גלעין" and "משקל לאחר סינון 275 גרם".
 */
function motolaOlives() {
  const print = (L: number, R: number) => `<rect x="${L}" y="10" width="${R - L}" height="110" fill="url(#mosk)"/>
  <path d="M${L} 46Q44 36 62 42T${R} 38V60H${L}Z" fill="#7ea84a"/>
  <path d="M${L} 52Q50 44 70 50T${R} 46V64H${L}Z" fill="#5f8e36"/>
  <g transform="translate(36 31)"><path d="M0 8L9 1L18 8Z" fill="#c8552e" stroke="#7a3216" stroke-width=".5"/><rect x="1.6" y="8" width="14.8" height="10" fill="#f6eee0" stroke="#9a8a72" stroke-width=".4"/>
  <rect x="4" y="10.6" width="3.4" height="4.4" fill="#4e6b86"/><rect x="10.6" y="10.6" width="3.4" height="4.4" fill="#4e6b86"/></g>
  <circle cx="33" cy="40" r="4.2" fill="#3f7a2c"/><circle cx="58" cy="37" r="3.4" fill="#3f7a2c"/>
  <path d="M55 34H${R - 2}V49H55Z" fill="#d8231f" stroke="#f3c21b" stroke-width="1.4"/>
  ${T(76, 45.4, 9.6, '#fff', 'מוטולה', 34, { weight: 900 })}
  <rect x="${L}" y="56" width="${R - L}" height="30" fill="#c8c27e"/>
  ${greenOlive(66, 66, 8, -12, true)}${greenOlive(84, 63, 7.4, 10, true)}${greenOlive(77, 78, 8.4, -4, true)}${greenOlive(57, 80, 7.2, 14, true)}${greenOlive(94, 77, 6.6, -18, true)}
  <circle cx="40" cy="63" r="8.2" fill="#2e8a3a" stroke="#fff" stroke-width=".7"/>
  ${T(40, 60.4, 3, '#fff', 'ללא', 7, { weight: 800 })}${T(40, 64.2, 2.6, '#fff', 'חומר משמר', 11, { weight: 800 })}
  <path d="M36 68Q40 64 44 67Q40 70 36 68Z" fill="#9fd36a"/>
  ${redMark(40, 80, 7.2, 'sodium')}
  <path d="M${L} 88Q60 84 ${R} 89V120H${L}Z" fill="#1f56a8"/>
  <path d="M${L} 86Q60 82 ${R} 87V89.6Q60 84.6 ${L} 88.6Z" fill="#9cc3ea"/>
  ${T(70, 97.4, 6.4, '#fff', 'זיתים ירוקים', 42, { weight: 900 })}${T(70, 104.6, 6.4, '#fff', 'נטולי גלעין', 38, { weight: 900 })}
  ${T(64, 110.4, 2.6, '#dbe8f7', 'משקל לאחר סינון 275 גרם', 30, { weight: 700 })}`;
  return oliveCan('mo', print, 'silver', grad('mosk', [[0, '#9ec9ea'], [0.3, '#d9ecf6'], [0.5, '#eef5e4']], true));
}

/**
 * Beit HaShita "זיתים ירוקים שלמים בינוניים" 560 g (photos: GS1 spin): a
 * green top fading to lime, the red oval "בית השיטה" logo with a gold edge
 * and an olive leaf, a blue wave band with white "זיתים ירוקים / שלמים
 * בינוניים", a yellow "ללא חומר משמר" pill, whole green olives with a red
 * chilli and a garlic clove, the red sodium label, "משקל לאחר סינון: 340 גרם".
 */
function beitHashitaOlives() {
  const print = (L: number, R: number) => `<rect x="${L}" y="10" width="${R - L}" height="110" fill="url(#bhg)"/>
  <ellipse cx="64" cy="45" rx="16" ry="10" fill="#d8231f" stroke="#e8b923" stroke-width="1.6"/>
  ${T(64, 43.4, 6, '#fff', 'בית', 11, { weight: 900 })}${T(64, 50.4, 6, '#fff', 'השיטה', 20, { weight: 900 })}
  <path d="M52 53Q62 50 76 52.4Q64 55.4 52 53Z" fill="#4f9a2e"/>
  <path d="M${L} 58Q50 53 66 57T${R} 55V75Q80 71 64 75T${L} 74Z" fill="#2763b4"/>
  <path d="M${L} 56Q50 51 66 55T${R} 53V55.6Q80 51.6 66 57.6T${L} 58.6Z" fill="#8fc0ec"/>
  ${T(64, 64.4, 6, '#fff', 'זיתים ירוקים', 42, { weight: 900 })}${T(64, 71.4, 6, '#fff', 'שלמים בינוניים', 48, { weight: 900 })}
  <rect x="46" y="76" width="36" height="5.6" rx="2.8" fill="#f2d33a"/>
  ${T(64, 80.2, 3.4, '#8e1b1f', 'ללא חומר משמר', 28, { weight: 800 })}
  ${greenOlive(46, 89, 6.8, -8, false, '#b9a23a')}${greenOlive(59, 87, 6.6, 12, false, '#c2a93e')}${greenOlive(72, 90, 6.8, -14, false, '#b39a34')}${greenOlive(52, 99, 7, 6, false, '#bda53c')}${greenOlive(66, 100, 6.8, -6, false, '#b49b35')}${greenOlive(40, 100, 6.4, 18, false, '#c0a73d')}
  <path d="M80 87Q86 83 88 93Q86 99 83 95Q84 91 80 87Z" fill="#d82a1c" stroke="#8e1a10" stroke-width=".4"/>
  <path d="M77 98Q81 92 85 98Q81 102 77 98Z" fill="#f4efe2" stroke="#b8ad94" stroke-width=".4"/>
  ${redMark(89, 102, 6, 'sodium')}
  ${T(58, 109.6, 2.6, '#1d2a14', 'משקל לאחר סינון: 340 גרם', 30, { weight: 800 })}`;
  return oliveCan('bh', print, 'silver', grad('bhg', [[0, '#2f7f3a'], [0.32, '#86b33c'], [0.55, '#c8d86a'], [1, '#b9c95c']], true));
}

/**
 * Pri-Nir "זיתים ירוקים נטולי גלעין" 560 g (photos: GS1 spin): white wooden
 * planks, a red brush stroke with the green star and "פריניר" in green
 * italic on white, a green brush box with white script "זיתים ירוקים /
 * נטולי גלעין", the red sodium label, a white bowl of pitted green olives,
 * the green "ללא חומרים משמרים" strip; a gold lid.
 */
function priNirOlives() {
  const red = '#d92a1f';
  const green = '#2f9a3e';
  const star = `<g transform="translate(36 40) scale(1.2) translate(-53 -50)"><path d="M44 52L50.5 47.2L49.2 39.6L55.2 44.8L62 41.6L58.6 48.4L64 53.2L56.8 52.6L53.4 59.6L51.6 52.2Z" fill="${green}" stroke="#16602a" stroke-width=".7" stroke-linejoin="round"/></g>`;
  const print = (L: number, R: number) => `<rect x="${L}" y="10" width="${R - L}" height="110" fill="#f6f4ef"/>
  <path d="M${L + 16} 20V118M${L + 38} 20V118M${L + 58} 20V118" stroke="#dedad0" stroke-width=".6"/>
  <path d="M${L} 24H${R}V46C${R - 10} 48 ${R - 20} 44 ${R - 30} 49C${R - 40} 53 ${R - 50} 47 ${L} 54Z" fill="${red}"/>
  <path d="M${L + 20} 31L${R - 3} 28L${R - 2} 41L${L + 22} 44Z" fill="#fff"/>
  ${T(73, 40.4, 9, green, 'פריניר', 34, { weight: 900 }).replace('<text ', '<text font-style="italic" ')}
  ${star}
  <path d="M${L + 4} 56L${R - 3} 53L${R - 1} 72L${L + 6} 75Z" fill="#2c8f3a"/>
  ${T(64, 63.4, 6, '#fff', 'זיתים ירוקים', 40, { weight: 700, font: SCRIPT })}${T(64, 71, 6, '#fff', 'נטולי גלעין', 36, { weight: 700, font: SCRIPT })}
  ${redMark(84, 82, 7, 'sodium')}
  <path d="M38 92H86Q84 104 62 105Q40 104 38 92Z" fill="#fff" stroke="#b9b4a8" stroke-width=".6"/>
  ${greenOlive(46, 90, 5.6, -10, true)}${greenOlive(56, 88, 5.8, 8, true)}${greenOlive(67, 89, 5.6, -6, true)}${greenOlive(77, 90, 5.4, 14, true)}${greenOlive(51, 95, 5.6, 4, true)}${greenOlive(63, 96, 5.8, -12, true)}${greenOlive(74, 96, 5.4, 10, true)}
  <path d="M${L + 6} 107H${R - 8}L${R - 10} 113H${L + 4}Z" fill="${green}"/>
  ${T(62, 111.4, 3.2, '#fff', 'ללא חומרים משמרים', 34, { weight: 800 })}`;
  return oliveCan('pno', print, 'gold');
}

// ---------------------------------------------------------------- canola oil PET bottles (Milomor, Etz HaZait, Willi-Food)

/** A smooth bottle outline through (y, half width) points from the top of the neck down (mirrored round x 64). */
function bottlePath(pts: [number, number][], bottom: number) {
  const f = (v: number) => +v.toFixed(2);
  const side = (sign: number) => {
    const p = pts.map(([y, w]) => [64 + sign * w, y] as const);
    let d = '';
    for (let i = 1; i < p.length - 1; i++) d += `Q${f(p[i][0])} ${f(p[i][1])} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`;
    const last = p[p.length - 1];
    return { first: p[0], d: d + `L${f(last[0])} ${f(last[1])}`, last };
  };
  const r = side(1);
  const l = side(-1);
  const w = pts[pts.length - 1][1];
  // Right side down, round bottom, left side up (the left side is the right side's points reversed).
  const lp = pts.map(([y, ww]) => [64 - ww, y] as const).reverse();
  let up = '';
  for (let i = 1; i < lp.length - 1; i++) up += `Q${f(lp[i][0])} ${f(lp[i][1])} ${f((lp[i][0] + lp[i + 1][0]) / 2)} ${f((lp[i][1] + lp[i + 1][1]) / 2)}`;
  void l;
  return `M${f(r.first[0])} ${f(r.first[1])}${r.d}Q${f(64 + w)} ${bottom} 64 ${bottom}Q${f(64 - w)} ${bottom} ${f(lp[0][0])} ${f(lp[0][1])}${up}L${f(lp[lp.length - 1][0])} ${f(lp[lp.length - 1][1])}Z`;
}

/**
 * A canola oil bottle: clear PET with the oil up to `level`, a screw cap (`cap` colour) on top,
 * a few moulded ribs, and the `label` (drawn inside the body's clip).
 */
function oilBottle(id: string, pts: [number, number][], bottom: number, cap: string, level: number, oil: [string, string], label: string, ribs: number[] = []) {
  const body = bottlePath(pts, bottom);
  const top = pts[0][0];
  const nw = pts[0][1];
  return `<defs><clipPath id="${id}c"><path d="${body}"/></clipPath>${grad(`${id}o`, [[0, oil[1]], [0.3, oil[0]], [0.62, oil[0]], [1, oil[1]]])}${shade(`${id}h`, 0.16, 0.24)}</defs>
  <path d="${body}" fill="#f3f5f2" opacity=".9"/>
  <g clip-path="url(#${id}c)"><rect x="0" y="${level}" width="128" height="${bottom - level + 2}" fill="url(#${id}o)"/>
  <ellipse cx="64" cy="${level}" rx="40" ry="1.4" fill="${oil[1]}" opacity=".7"/>
  ${ribs.map((y) => `<path d="M20 ${y}H108" stroke="#fff" stroke-width=".9" opacity=".55"/><path d="M20 ${y + 1.2}H108" stroke="#000" stroke-width=".5" opacity=".08"/>`).join('')}
  ${label}
  <rect x="${64 - 14}" y="0" width="5" height="128" fill="#fff" opacity=".28"/>
  <path d="${body}" fill="url(#${id}h)"/></g>
  <path d="${body}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <rect x="${64 - nw - 1.6}" y="${top - 1.6}" width="${2 * nw + 3.2}" height="2.2" rx=".8" fill="#e8ece6" stroke="${INK}" stroke-width=".9"/>
  <path d="${rbox(64 - nw - 1, top - 9.6, 2 * nw + 2, 8.4, 1.6)}" fill="${cap}" stroke="${INK}" stroke-width="1.4"/>
  <path d="M${64 - nw + 1} ${top - 7.6}V${top - 3}M${64 - nw + 4} ${top - 7.6}V${top - 3}M${64 + nw - 4} ${top - 7.6}V${top - 3}M${64 + nw - 1} ${top - 7.6}V${top - 3}" stroke="#000" stroke-width=".5" opacity=".2"/>`;
}

/** A sprig of yellow canola (rapeseed) flowers at x, y, scale k. */
function canolaSprig(x: number, y: number, k: number, rot = 0) {
  const fl = (cx: number, cy: number, r: number) =>
    `<g transform="translate(${cx} ${cy})">${[0, 90, 180, 270].map((a) => `<ellipse cx="${r * 0.6}" rx="${r * 0.62}" ry="${r * 0.42}" transform="rotate(${a + 20})" fill="#f7d21c" stroke="#c99a06" stroke-width=".25"/>`).join('')}<circle r="${r * 0.28}" fill="#e0a80a"/></g>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="M0 14Q1 6 0 -4M0 4Q4 1 6 -2M0 0Q-4 -3 -6 -6" fill="none" stroke="#5f9a2a" stroke-width=".9"/>
  ${fl(0, -6, 2.6)}${fl(5.6, -3.6, 2.3)}${fl(-5.6, -7.6, 2.3)}${fl(2.6, -10, 2)}${fl(-2.4, -11.6, 1.8)}</g>`;
}

/**
 * Milomor (Shemen Industries) "שמן קנולה מזוכך" 1 L (photos: GS1 spin):
 * golden oil in a waisted ribbed bottle with a dark green cap; a black
 * wrap label with yellow canola flowers, "שמן קנולה מזוכך" in yellow, a
 * round blue "תוצרת ישראל" badge, small green icons, and a red band with
 * the green oval "מילומור" logo.
 */
function milomorCanola() {
  const label = `<rect x="0" y="74" width="128" height="24" fill="#1d1a17"/>
  <rect x="0" y="98" width="128" height="10" fill="#d8231f"/>
  ${canolaSprig(66, 96, 0.95, -8)}${canolaSprig(59, 97, 0.75, 12)}
  ${T(64, 79.6, 4.2, '#f5c518', 'שמן קנולה מזוכך', 27, { weight: 800 })}
  <circle cx="74.6" cy="86.4" r="3.6" fill="#fff" stroke="#2350a0" stroke-width=".7"/><path d="M72.4 86L74.6 84L76.8 86Z" fill="#2350a0"/>
  ${T(74.6, 88.6, 1.3, '#2350a0', 'תוצרת ישראל', 5.4, { weight: 800 })}
  <rect x="50" y="83" width="4.6" height="3.6" rx=".7" fill="#2f8a3a"/><rect x="50" y="88" width="4.6" height="3.6" rx=".7" fill="#2f8a3a"/>
  <ellipse cx="64" cy="103" rx="10.6" ry="3.8" fill="#2f8a3a" stroke="#fff" stroke-width=".7"/>
  ${T(64, 104.6, 4, '#fff', 'מילומור', 16, { weight: 900 })}`;
  return oilBottle('mlc', [[18, 5], [22, 6], [30, 15], [38, 16.5], [48, 14.5], [56, 16], [64, 16.6], [116, 16.6]], 121, '#1f6b3a', 30, ['#f4c43a', '#d99a12'], label, [40, 44, 58, 62, 112]);
}

/**
 * Etz HaZait "קנולה מועשר בויטמין E" 1 L (photos: GS1 spin): a bulb-and-
 * waist bottle with a green cap; a white label with the dark green oval
 * "עץ הזית" logo (a tree) under "בריאות מהטבע", a big green "קנולה", a
 * green swoosh "מועשר בויטמין" with a round "E", "שמן קנולה מזוכך",
 * broccoli and snow peas at the bottom, "1 ליטר".
 */
function etzHazaitCanola() {
  const green = '#1f7a3a';
  const label = `<rect x="0" y="68" width="128" height="52" fill="#fbfaf4"/>
  ${T(64, 72, 1.9, green, 'בריאות מהטבע', 13, { weight: 700 })}
  <ellipse cx="64" cy="77.4" rx="8.4" ry="4.6" fill="#1b4d2a" stroke="#c9a64a" stroke-width=".5"/>
  <path d="M61 77.4Q64 73.4 67 77.4M64 77.4V79.6" fill="none" stroke="#f3d35a" stroke-width=".9"/><circle cx="64" cy="75.8" r="2" fill="#f3d35a"/>
  ${T(64, 81, 1.8, '#fff', 'עץ הזית', 7.6, { weight: 800 })}
  ${T(64, 90.6, 7.6, green, 'קנולה', 26, { weight: 900 })}
  <path d="M47 93H82Q80.6 96.6 79 97.6H47Z" fill="${green}"/>
  <circle cx="50.6" cy="95.3" r="2.8" fill="#fff" stroke="${green}" stroke-width=".6"/>${T(50.6, 96.6, 3.2, green, 'E', 2.2, { weight: 900 })}
  ${T(67, 96.5, 3, '#fff', 'מועשר בויטמין', 21, { weight: 800 })}
  ${T(64, 102.4, 3.2, green, 'שמן קנולה מזוכך', 24, { weight: 700 })}
  <path d="M44 106Q60 103 86 107V120H44Z" fill="#8cc04a"/>
  ${[[53, 111], [59, 113], [70, 112], [76, 110]].map(([x, y]) => `<g fill="#2e7a2a" stroke="#1d5a1d" stroke-width=".3"><circle cx="${x}" cy="${y}" r="2.2"/><circle cx="${x + 1.8}" cy="${y - 0.9}" r="1.7"/><circle cx="${x - 1.7}" cy="${y - 1}" r="1.6"/></g><path d="M${x} ${y + 1.8}V${y + 4.4}" stroke="#6aa64a" stroke-width="1.2"/>`).join('')}
  <path d="M61 116Q66 110 71 115Q66 118 61 116Z" fill="#a8d46a" stroke="#5f9a2a" stroke-width=".4"/><circle cx="67" cy="117.6" r="1.4" fill="#f08a1e"/>`;
  return oilBottle('ezc', [[20, 5], [23, 6], [30, 13], [38, 17], [48, 15.4], [56, 13.8], [65, 17.4], [116, 17.4]], 121, '#1f6b3a', 32, ['#f3e48a', '#d8bf4a'], label, [58, 61]);
}

/**
 * Willi-Food "קנולה" 1 L (photos: GS1 spin): a tall slim bottle of pale
 * oil with a yellow cap; a light green label with the red oval "ויליפוד"
 * logo, a green band with white "קנולה", "שמן קנולה מזוכך / Refined Canola
 * Oil", yellow canola flowers, the round green "הסימון הירוק" mark and
 * "תכולה: 1 ליטר".
 */
function williFoodCanola() {
  const label = `<rect x="0" y="64" width="128" height="50" fill="url(#wfl)"/>
  <ellipse cx="64" cy="69" rx="9.4" ry="3.2" fill="#fff" stroke="#d8231f" stroke-width=".6"/>
  <ellipse cx="64" cy="69" rx="8.2" ry="2.3" fill="#d8231f"/>${T(64, 70.3, 3, '#fff', 'ויליפוד', 11, { weight: 900 })}
  <rect x="49" y="74" width="30" height="8" fill="#2f9a3e"/>${T(64, 80.8, 6.6, '#fff', 'קנולה', 20, { weight: 900 })}
  ${T(64, 86.6, 3.2, '#2b5a1c', 'שמן קנולה מזוכך', 22, { weight: 700 })}${T(64, 90.4, 2.6, '#2b5a1c', 'Refined Canola Oil', 20, { weight: 700 })}
  ${canolaSprig(72, 106, 0.8, 6)}${canolaSprig(66, 110, 0.6, -10)}
  <circle cx="56" cy="98" r="4" fill="#4caa3a" stroke="#fff" stroke-width=".7"/><circle cx="56" cy="98" r="1.7" fill="none" stroke="#fff" stroke-width=".6"/>
  ${T(60, 111, 2.2, '#2b5a1c', 'תכולה: 1 ליטר', 12, { weight: 800 })}`;
  return oilBottle('wfc', [[12, 5], [16, 6], [24, 14], [30, 16], [117, 16]], 122, '#f2b51e', 26, ['#f6f0b8', '#e3d77a'], label, [40, 48, 116]).replace('<defs>', `<defs>${grad('wfl', [[0, '#f3f6d8'], [0.5, '#e4efb4'], [1, '#c8e08a']], true)}`);
}

/**
 * Mutti Polpa 3 x 400 g (photos: GS1 spin): the card sleeve round three cans
 * in a 3/4 view: blue round seal with "POLPA / FINELY CHOPPED TOMATOES" and
 * the Hebrew "עגבניות חתוכות דק" on a white-to-blue front, a red Mutti can
 * full of tomato pulp with "F. Mutti" over it, "MUTTI" and gold "PARMA",
 * a fresh tomato; the top shows the three gold lids through round cut-outs.
 */
function muttiCrushed() {
  const x0 = 10;
  const x1 = 106;
  const yT = 46;
  const yB = 102;
  const dx = 12;
  const dy = 10;
  const navy = '#1f2f6e';
  const red = '#d8261c';
  const front = `M${x0} ${yT}H${x1}V${yB}H${x0}Z`;
  const topF = `M${x0} ${yT}L${x0 + dx} ${yT - dy}H${x1 + dx}L${x1} ${yT}Z`;
  const end = `M${x1} ${yT}L${x1 + dx} ${yT - dy}V${yB - dy}L${x1} ${yB}Z`;
  const lids = [0, 1, 2].map((i) => {
    const cx = x0 + dx / 2 + 17 + i * 32;
    const cy = yT - dy / 2;
    return `<ellipse cx="${cx}" cy="${cy}" rx="12.6" ry="4" fill="#b99a4a"/><ellipse cx="${cx}" cy="${cy}" rx="10.6" ry="3.2" fill="url(#mtl)"/><ellipse cx="${cx}" cy="${cy}" rx="7" ry="2" fill="none" stroke="#a88a3e" stroke-width=".5"/>`;
  }).join('');
  const print = `<rect x="${x0}" y="${yT}" width="${x1 - x0}" height="${yB - yT}" fill="url(#mtb)"/>
  <path d="M${x0 + 52} ${yT}C${x0 + 62} ${yT + 10} ${x0 + 70} ${yT + 4} ${x1} ${yT + 8}V${yT + 30}C${x0 + 80} ${yT + 24} ${x0 + 64} ${yT + 30} ${x0 + 52} ${yT + 20}Z" fill="#9cc77a" opacity=".55"/>
  <circle cx="${x0 + 25}" cy="${yT + 28}" r="22" fill="#f4f8fc" stroke="${navy}" stroke-width="3.4"/>
  <circle cx="${x0 + 25}" cy="${yT + 28}" r="18.6" fill="none" stroke="${navy}" stroke-width=".5"/>
  ${T(x0 + 25, yT + 19.6, 2, '#333', 'עגבניות חתוכות דק', 15, { weight: 700 })}
  ${T(x0 + 25, yT + 29.4, 8.6, navy, 'POLPA', 32, { weight: 800 })}
  ${T(x0 + 25, yT + 33.8, 2.2, navy, 'FINELY CHOPPED TOMATOES', 30, { weight: 800 })}
  <path d="M${x0 + 12} ${yT + 37}H${x0 + 38}M${x0 + 13} ${yT + 39.2}H${x0 + 37}M${x0 + 15} ${yT + 41.4}H${x0 + 35}" stroke="#555" stroke-width=".5" stroke-dasharray="1.4 .5"/>
  <g transform="rotate(-14 ${x0 + 68} ${yT + 34})">
    <path d="M${x0 + 50} ${yT + 16}V${yT + 60}H${x0 + 88}V${yT + 16}Z" fill="${red}"/>
    <path d="M${x0 + 50} ${yT + 16}V${yT + 60}H${x0 + 88}V${yT + 16}Z" fill="url(#mts)"/>
    ${T(x0 + 69, yT + 33, 3, '#fff', 'SOLO POMODORO', 20, { weight: 700 })}
    ${T(x0 + 69, yT + 45, 11.4, '#fff', 'MUTTI', 34, { weight: 900 })}
    <path d="M${x0 + 56} ${yT + 52}c2 -2 4 -2 6 0c-2 1 -4 1 -6 0zM${x0 + 76} ${yT + 52}c2 -2 4 -2 6 0c-2 1 -4 1 -6 0z" fill="#e2b43c"/>
    ${T(x0 + 69, yT + 57.4, 3.2, '#e2b43c', 'PARMA', 11, { weight: 800 })}
    <ellipse cx="${x0 + 69}" cy="${yT + 16}" rx="19" ry="7.4" fill="#c8a24a"/>
    <ellipse cx="${x0 + 69}" cy="${yT + 16}" rx="17" ry="6.2" fill="#c42a1c"/>
    ${grains(70, [x0 + 52, yT + 9.8, 34, 12.4], 1.6, 1.1, ['#e2402a', '#a81c12', '#f06a4a'], 13, (x, y) => ((x - x0 - 69) / 16.4) ** 2 + ((y - yT - 16) / 5.8) ** 2 < 1)}
  </g>
  ${T(x0 + 70, yT + 14.6, 5.4, '#fff', 'F. Mutti', 22, { weight: 700, font: SCRIPT })}
  ${T(x1 - 4, yT + 21, 1.9, '#fff', 'משקל נקי: 3X400 גרם', 15, { weight: 800, anchor: 'end' })}
  ${tomato(x1 - 6, yB - 8, 7.4)}`;
  return `<defs><clipPath id="mtf"><path d="${front}"/></clipPath>${grad('mtb', [[0, '#eef3f8'], [0.55, '#dfeaf4'], [1, '#bfd6ea']])}<linearGradient id="mts" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset=".28" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
  ${grad('mtl', [[0, '#a8893a'], [0.4, '#f1dc96'], [1, '#a8893a']])}${grad('mtt', [[0, '#e8eef4'], [1, '#c7d8e8']])}</defs>
  <path d="${topF}" fill="url(#mtt)"/>
  ${lids}
  ${T(x0 + dx / 2 + 17, yT - dy / 2 + 7.2, 1.6, navy, 'POLPA', 6)}
  <path d="${end}" fill="#cfe0ee"/>
  <path d="M${x1 + 2} ${yT + 2}L${x1 + 10} ${yT - 5}V${yB - 16}L${x1 + 2} ${yB - 9}Z" fill="${red}" opacity=".85"/>
  ${T(x1 + 6, yT + 24, 2.6, '#fff', 'MUTTI', 7, { weight: 900 }).replace('<text ', `<text transform="rotate(-90 ${x1 + 6} ${yT + 24})" `)}
  <path d="${front}" fill="#eef3f8"/>
  <g clip-path="url(#mtf)">${print}</g>
  <path d="${topF}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${end}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

// ---------------------------------------------------------------- whole wheat couscous (pillow bags)

const PX0 = 26;
const PX1 = 102;
const PYT = 22;
const PYB = 112;
/** A flat pillow bag seen from the front: crimped seals top and bottom, the sides bulge a little. */
const PILLOW = `M${PX0} ${PYT}H${PX1}Q${PX1 + 3} ${(PYT + PYB) / 2} ${PX1} ${PYB}H${PX0}Q${PX0 - 3} ${(PYT + PYB) / 2} ${PX0} ${PYT}Z`;
function pillowBag(id: string, print: string, seal: string, defs = '') {
  const crimp = (y0: number, y1: number) =>
    Array.from({ length: 37 }, (_, i) => `M${PX0 + 2 + i * 2} ${y0}V${y1}`).join('');
  return `<defs><clipPath id="${id}"><path d="${PILLOW}"/></clipPath>${shade(`${id}h`, 0.16, 0.24)}${defs}</defs>
  <path d="M${PX0} ${PYT}V${PYT - 6}H${PX1}V${PYT}Z" fill="${seal}"/><path d="M${PX0} ${PYB}V${PYB + 6}H${PX1}V${PYB}Z" fill="${seal}"/>
  <path d="${crimp(PYT - 5.4, PYT - 0.6)}${crimp(PYB + 0.6, PYB + 5.4)}" stroke="#000" stroke-width=".35" opacity=".22"/>
  <path d="M${PX0} ${PYT}V${PYT - 6}H${PX1}V${PYT}M${PX0} ${PYB}V${PYB + 6}H${PX1}V${PYB}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${PILLOW}" fill="#fff"/>
  <g clip-path="url(#${id})">${print}</g>
  <path d="${PILLOW}" fill="url(#${id}h)"/>
  <path d="M${PX0 + 5} ${PYT + 8}C${PX0 + 8} ${PYT + 30} ${PX0 + 6} ${PYB - 30} ${PX0 + 9} ${PYB - 10}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".35" stroke-linecap="round"/>
  <path d="${PILLOW}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** Couscous grains (tan dots) over a box, clipped by `keep`. */
/** Couscous: round grains = zero-length round-capped strokes (small SVG). */
function couscousGrains(n: number, box: [number, number, number, number], seed: number, keep?: (x: number, y: number) => boolean) {
  const [x, y, w, h] = box;
  const r = rng(seed);
  const colors = ['#d9b77c', '#c49a5c', '#ead2a0', '#a97f45'];
  const d = colors.map(() => '');
  for (let k = 0, made = 0; k < n * 5 && made < n; k++) {
    const cx = x + r() * w;
    const cy = y + r() * h;
    const c = Math.floor(r() * colors.length);
    if (keep && !keep(cx, cy)) continue;
    d[c] += `M${cx.toFixed(1)} ${cy.toFixed(1)}h0`;
    made++;
  }
  return d.map((p, i) => (p ? `<path d="${p}" stroke="${colors[i]}" stroke-width="1.05" stroke-linecap="round"/>` : '')).join('');
}

/**
 * Sugat "קוסקוס מלא מהיר הכנה" 350 g (photos: GS1 spin): dark brown pillow
 * bag, a gold and black damask strip down the left, the red Sugat box, the
 * yellow round "להכנה מהירה" badge, white "קוסקוס מלא / מהיר הכנה", the
 * script "Instant couscous - Whole wheat", a plate of couscous with roast
 * pumpkin, chickpeas and cranberries, "350g".
 */
function sugatCouscous() {
  const red = '#d8261f';
  const gold = '#d6ae35';
  const dam = `<path d="M5 0C2 2.4 2 5 5 6.4C8 5 8 2.4 5 0ZM5 6.4C1.6 7.6 .4 10.6 2.4 12.6C3.8 13.8 5 12.6 5 11.2C5 12.6 6.2 13.8 7.6 12.6C9.6 10.6 8.4 7.6 5 6.4ZM0 3.2C1.4 4.6 1.4 6 0 7M10 3.2C8.6 4.6 8.6 6 10 7" fill="none" stroke="#1b120c" stroke-width=".9"/>`;
  const veg = `<ellipse cx="70" cy="97" rx="32" ry="11" fill="#5a3a22"/><ellipse cx="70" cy="96" rx="30" ry="9.6" fill="#c9a26a"/>${couscousGrains(320, [PX0 + 14, 86, 64, 22], 17, (x, y) => ((x - 70) / 29.5) ** 2 + ((y - 96) / 9.2) ** 2 < 1)}
  <path d="M50 92C54 84 60 82 64 86C62 90 56 94 50 92Z" fill="#f08a1e" stroke="#a9530e" stroke-width=".5"/>
  <path d="M60 94C66 85 74 84 78 88C75 93 67 96 60 94Z" fill="#f59a2a" stroke="#a9530e" stroke-width=".5"/>
  <path d="M76 90C80 81 88 80 92 84C89 89 82 92 76 90Z" fill="#ec7a18" stroke="#a9530e" stroke-width=".5"/>
  <path d="M66 99C72 92 80 93 83 97C79 101 72 102 66 99Z" fill="#f2a43a" stroke="#a9530e" stroke-width=".5"/>
  <g fill="#e7c98c" stroke="#a98a4c" stroke-width=".3"><circle cx="58" cy="99" r="1.4"/><circle cx="86" cy="96" r="1.4"/><circle cx="72" cy="104" r="1.3"/><circle cx="90" cy="101" r="1.3"/></g>
  <g fill="#6e1424"><circle cx="70" cy="90" r="1.4"/><circle cx="83" cy="93" r="1.2"/><circle cx="62" cy="103" r="1.2"/></g>
  <path d="M74 86l1 -2l1 2zM56 96l1 -1.6l1 1.6zM88 90l1 -1.6l1 1.6z" fill="#3f8a2a"/>`;
  const print = `<rect x="${PX0 - 4}" y="${PYT}" width="${PX1 - PX0 + 8}" height="${PYB - PYT}" fill="#2e1a12"/>
  <rect x="${PX0 - 4}" y="${PYT}" width="25" height="${PYB - PYT}" fill="url(#sccd)"/>
  <path d="M${PX0 + 21} ${PYT}V${PYB}" stroke="#1b120c" stroke-width="1"/>
  <path d="M50 30H${PX1 + 2}V45Q76 48 50 45Z" fill="${red}"/>
  <path d="M52 46.4Q76 49.4 ${PX1 + 2} 46.2" fill="none" stroke="${gold}" stroke-width=".9"/>
  ${T(76, 42, 9.4, '#fff', 'סוגת', 24, { weight: 900 })}
  <circle cx="40" cy="44" r="8" fill="#f2b51c" stroke="#b8820e" stroke-width=".6"/>
  <circle cx="40" cy="44" r="6.6" fill="none" stroke="#fff" stroke-width=".4" stroke-dasharray="1 .8"/>
  ${T(40, 43.2, 2.6, '#7a2a10', 'להכנה', 8.4, { weight: 900 })}${T(40, 46.8, 2.6, '#7a2a10', 'מהירה', 8.6, { weight: 900 })}
  ${T(78, 59, 6.4, '#fff', 'קוסקוס מלא', 34, { weight: 800 })}
  ${T(82, 66, 4.2, '#fff', 'מהיר הכנה', 19, { weight: 500 })}
  ${T(77, 72, 2.8, '#e9dcc8', 'Instant couscous - Whole wheat', 40, { weight: 600, font: SCRIPT })}
  ${veg}
  ${T(56, 108, 2.6, '#fff', '350g גרם', 11, { weight: 800 })}`;
  const defs = `<pattern id="sccd" width="10" height="13" patternUnits="userSpaceOnUse" x="${PX0 - 4}" y="${PYT}"><rect width="10" height="13" fill="${gold}"/>${dam}</pattern>`;
  return pillowBag('scc', print, '#2e1a12', defs);
}

/**
 * Couscous Mazon "קוסקוס מלא" Whole Wheat Couscous 350 g (photos: GS1
 * spin): clear pillow bag full of brown couscous, a cream middle panel with
 * dark red edges, the red-bordered "קוסקוס" logo with the red "זה משפחה
 * חמה" ribbon, the names in Hebrew and English, a plate of couscous salad
 * (tomato, almonds, rocket, red onion), the brown "good source of fiber"
 * badge, the yellow "קוסקוס מזון" ribbon and "תכולה 350 גרם".
 */
function mazonCouscous() {
  const dred = '#8e1a1a';
  const red = '#c8202a';
  const cream = '#efe6cf';
  const print = `<rect x="${PX0 - 4}" y="${PYT}" width="${PX1 - PX0 + 8}" height="${PYB - PYT}" fill="#c9a26a"/>
  ${couscousGrains(520, [PX0 - 3, PYT, PX1 - PX0 + 6, PYB - PYT], 23)}
  <rect x="40" y="${PYT}" width="48" height="${PYB - PYT}" fill="${cream}" opacity=".93"/>
  <path d="M40 ${PYT}V${PYB}M88 ${PYT}V${PYB}" stroke="${dred}" stroke-width="2"/>
  <path d="M42.2 ${PYT}V${PYB}M85.8 ${PYT}V${PYB}" stroke="${dred}" stroke-width=".5" stroke-dasharray="1.6 1"/>
  ${T(58, 28, 1.8, '#444', '070218', 8, { weight: 600 })}
  <rect x="36" y="32" width="56" height="15" rx="1.2" fill="${cream}" stroke="${red}" stroke-width="1.6"/>
  ${T(64, 44, 10, red, 'קוסקוס', 40, { weight: 900 })}
  <path d="M42 47H86L84 51.4H44Z" fill="${red}"/>
  ${T(64, 50.4, 2.6, '#fff', 'זה משפחה חמה', 20, { weight: 800 })}
  ${T(64, 58, 5.2, dred, 'קוסקוס מלא', 32, { weight: 900 })}
  ${T(64, 63.6, 3.6, dred, 'WHOLE WHEAT', 32, { weight: 700, font: SERIF })}
  ${T(64, 68.4, 3.6, dred, 'COUSCOUS', 25, { weight: 700, font: SERIF })}
  <ellipse cx="64" cy="88" rx="34" ry="15" fill="#7a3a1e"/>
  <ellipse cx="64" cy="86.6" rx="31" ry="12.6" fill="#e7d3a6"/>
  ${grains(160, [36, 76, 56, 22], 1.1, 0.95, ['#d9c08a', '#f3e6c2', '#c9ab6c'], 29, (x, y) => ((x - 64) / 29) ** 2 + ((y - 86) / 11.4) ** 2 < 1)}
  <path d="M34 90c2 -6 8 -8 10 -4c-3 2 -6 4 -10 4zM86 82c4 -5 9 -4 10 0c-4 2 -7 2 -10 0z" fill="#4c9a32"/>
  <g fill="#d8301c" stroke="#8e1a10" stroke-width=".4"><path d="M38 86a5 5 0 0 1 9 -2z"/><path d="M43 95a5 5 0 0 0 9 1z"/><path d="M80 96a5 5 0 0 0 9 -3z"/><path d="M62 98a4 4 0 0 0 7 0z"/></g>
  <path d="M46 80q3 -3 6 0M72 93q3 2.6 6 0M84 84q-2 3 1 5" fill="none" stroke="#a8325c" stroke-width="1"/>
  <path d="M54 92c2 -4 6 -4 7 -1c-2 1 -4 2 -7 1zM74 78c2 -4 6 -4 7 -1c-2 1 -4 2 -7 1z" fill="#5aa83a"/>
  <g fill="#c4782e" stroke="#8a4e1a" stroke-width=".3">${[[52, 82, 20], [60, 79, -30], [68, 84, 50], [74, 80, -10], [58, 88, 70], [70, 90, 10]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="1" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>
  <path d="M50 84l1.6 -1.6l1.4 1.6zM66 80l1.6 -1.6l1.4 1.6zM78 88l1.6 -1.6l1.4 1.6z" fill="#f2c230"/>
  <rect x="73" y="71" width="22" height="16" rx="1.6" fill="#6b3a22" opacity=".95"/>
  ${T(84, 75.4, 2, cream, 'מקור טוב', 9, { weight: 800 })}${T(84, 78.2, 2, cream, 'לסיבים תזונתיים', 17, { weight: 800 })}
  <path d="M75 79.6H93" stroke="${cream}" stroke-width=".3"/>
  ${T(84, 82.6, 2, cream, 'רכיבים טבעיים', 15, { weight: 800 })}${T(84, 85.4, 2, cream, 'בלבד', 5, { weight: 800 })}
  <path d="M46 101H82L80 106H48Z" fill="#f2c230" stroke="#a8781a" stroke-width=".4"/>
  ${T(64, 104.8, 3.4, dred, 'קוסקוס מזון', 22, { weight: 900 })}
  ${T(64, 110, 2.4, '#3a2a1e', 'תכולה 350 גרם', 15, { weight: 800 })}`;
  return pillowBag('mzc', print, '#e9e4d8');
}

// ---------------------------------------------------------------- Dijon mustard jars

const NARROW = "'Arial Narrow', 'Roboto Condensed', Arial, sans-serif";

/** A small fleur-de-lis (centre x, y; height about 2 * s). */
const fleur = (x: number, y: number, s: number, fill: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><path d="M0 -1Q.34 -.55 .2 -.05Q.1 .2 0 .32Q-.1 .2 -.2 -.05Q-.34 -.55 0 -1Z"/><path d="M.1 .1Q.42 -.5 .78 -.18Q.92 0 .74 .16Q.6 .02 .44 .18Q.3 .3 .12 .3Z"/><path d="M-.1 .1Q-.42 -.5 -.78 -.18Q-.92 0 -.74 .16Q-.6 .02 -.44 .18Q-.3 .3 -.12 .3Z"/><path d="M-.5 .3H.5V.44H-.5Z"/><path d="M-.12 .44H.12L.06 .9H-.06Z"/></g>`;

/** A sketched mustard plant (thin lines: stem, leaves, four-petal flowers), bottom at x, y. */
function mustardSketch(x: number, y: number, k: number, c: string) {
  const flower = (fx: number, fy: number, r: number) =>
    [0, 1, 2, 3].map((i) => {
      const a = (i * Math.PI) / 2 + 0.4;
      return `<ellipse cx="${(fx + Math.cos(a) * r).toFixed(1)}" cy="${(fy + Math.sin(a) * r).toFixed(1)}" rx="${(r * 0.9).toFixed(1)}" ry="${(r * 0.55).toFixed(1)}" transform="rotate(${((a * 180) / Math.PI).toFixed(0)} ${(fx + Math.cos(a) * r).toFixed(1)} ${(fy + Math.sin(a) * r).toFixed(1)})"/>`;
    }).join('');
  return `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${c}" stroke-width=".7" stroke-linecap="round">
  <path d="M0 0Q-1 -20 2 -44M1 -24Q8 -30 12 -40M1.4 -32Q-6 -38 -9 -46"/>
  <path d="M0 -8Q8 -12 10 -6Q5 -3 0 -8ZM.4 -15Q-8 -19 -10 -13Q-5 -10 .4 -15Z"/>
  ${flower(2, -47, 2)}${flower(12.6, -43, 1.8)}${flower(-9.4, -49, 1.8)}${flower(6, -38, 1.5)}</g>`;
}

/**
 * Reine de Dijon "Moutarde de Dijon" 370 g (photos: front, side, back): tall straight glass jar
 * of pale mustard, black lid banded "DEPUIS 1840 ⚜"; white label: a fleur-de-lis over
 * "REINE DE DIJON", "1840", grey "MOUTARDE", a yellow band "DE DIJON", "חרדל דיז׳ון", a sketched
 * mustard plant, "PRODUIT DE FRANCE", the French blue / white / red strip at the bottom, the red
 * sodium label on the left.
 */
function reineMustard() {
  const jar = 'M40 27Q33 28.6 32.4 36V116Q32.4 122.4 39 123Q64 125.2 89 123Q95.6 122.4 95.6 116V36Q95 28.6 88 27Z';
  const print = `<defs>${grad('rdm', [[0, '#d9c46a'], [0.35, '#efe39c'], [0.7, '#e8d98a'], [1, '#cdb658']])}</defs>
  <rect x="28" y="22" width="72" height="104" fill="url(#rdm)"/>
  <path d="M37 33Q40 30.4 47 30.2M37 112Q40 109.6 46 109.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".7"/>
  <path d="M28 46.4Q64 44.4 100 46.4V104.4Q64 102.4 28 104.4Z" fill="#fbfaf5"/>
  <path d="M28 46.4Q64 44.4 100 46.4M28 104.4Q64 102.4 100 104.4" stroke="#3a3a3a" stroke-width="1.6" fill="none"/>
  ${mustardSketch(83, 99, 0.95, '#b9b2a0')}
  ${fleur(64, 54, 3.2, '#2b2b2b')}
  ${T(51.4, 64, 8.6, '#262626', 'REINE', 18, { weight: 700, font: NARROW })}${T(64, 62.4, 3.8, '#262626', 'DE', 4.4, { weight: 700, font: NARROW })}${T(76.6, 64, 8.6, '#262626', 'DIJON', 18, { weight: 700, font: NARROW })}
  <path d="M44 66.6H58M70 66.6H84" stroke="#262626" stroke-width=".5"/>${T(64, 67.8, 2.6, '#262626', '1840', 7, { weight: 600 })}
  ${T(64, 76, 5.4, '#555', 'MOUTARDE', 30, { weight: 700, font: SERIF })}
  ${T(39, 72, 1.9, '#777', 'PRODUIT', 8, { weight: 600 })}${T(39, 74.4, 1.9, '#777', 'DE FRANCE', 9, { weight: 600 })}
  <path d="M28 79.6H88V87.8H28Z" fill="#f2c01e"/>${T(64, 86, 5.6, '#fff', 'DE DIJON', 27, { weight: 800 })}
  ${T(64, 97, 6.4, '#1c1c1c', 'חרדל דיז׳ון', 30, { weight: 800 })}
  <path d="M46 102.4H58" stroke="#2f62b4" stroke-width="1.6"/><path d="M58 102.4H70" stroke="#fff" stroke-width="1.6"/><path d="M70 102.4H82" stroke="#d8252c" stroke-width="1.6"/>
  ${redMark(37.4, 86, 7, 'sodium')}`;
  const lid = `<path d="M34.6 12V26.4A29.4 4 0 0 0 93.4 26.4V12Z" fill="#2a2a2c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  ${T(50, 21.6, 3.6, '#8f8f92', 'DEPUIS 1840', 22, { weight: 600, font: SERIF })}${fleur(66.6, 19.6, 2.2, '#8f8f92')}${T(80.6, 21.6, 3.6, '#8f8f92', 'DEPUIS', 14, { weight: 600, font: SERIF })}
  <path d="M38 14.6V25" stroke="#fff" stroke-width="1.4" opacity=".25"/>
  <ellipse cx="64" cy="12" rx="29.4" ry="4" fill="#3a3a3d" stroke="${INK}" stroke-width="2"/>`;
  return `${packBody('rdj', jar, '#e6d785', print, 0.14, 0.24)}${lid}`;
}

/**
 * Maille "L'Originale" 360 g (photos: front, sides): the round-bellied Maille pot of pale mustard,
 * black lid with the gold band "MAILLE · 1747 · MAILLE"; the black label with a scalloped gold-edged
 * top: small gold crest, gold "MAILLE", "DEPUIS 1747", white script "L'Originale", "MOUTARDE FINE DE
 * DIJON"; the red sodium label on its left edge.
 */
function mailleMustard() {
  const jar = 'M43 25Q38 27 38.4 31Q30 37 28 52Q26.4 66 27.4 84Q28.4 104 33 114Q35.6 121 44 122.2Q64 124.4 84 122.2Q92.4 121 95 114Q99.6 104 100.6 84Q101.6 66 100 52Q98 37 89.6 31Q90 27 85 25Z';
  const label = 'M30 62Q36 58.6 44 60Q48 55.4 56 57.4Q64 52.6 72 57.4Q80 55.4 84 60Q92 58.6 98 62L98.6 102Q64 107.6 29.4 102Z';
  const gold = '#c9a54a';
  const print = `<defs>${grad('mlm', [[0, '#b9a24c'], [0.3, '#ddc976'], [0.65, '#d6c06a'], [1, '#a88f3c']])}</defs>
  <rect x="24" y="20" width="80" height="106" fill="url(#mlm)"/>
  <path d="M36 44Q40 37 47 35.4M36 106Q38.4 112 44 115" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".6"/>
  <path d="${label}" fill="#1d1b19" stroke="${gold}" stroke-width="1.2"/>
  <path d="M33 64.6Q38 61.8 45 63Q49 58.6 56 60.6Q64 56.2 72 60.6Q79 58.6 83 63Q90 61.8 95 64.6" stroke="${gold}" stroke-width=".5" fill="none"/>
  <path d="M60 66.4L61.6 63.6L64 65.6L66.4 63.6L68 66.4L67 69.4H61Z" fill="${gold}"/>
  ${T(64, 78.6, 8.6, gold, 'MAILLE', 32, { weight: 700, font: SERIF })}
  ${T(64, 82.6, 2.4, gold, 'DEPUIS 1747', 12, { weight: 600, font: SERIF })}
  ${T(64, 93, 8.4, '#fff', 'L’Originale', 40, { weight: 400, font: SCRIPT })}
  ${T(64, 98.6, 2.6, '#e8e0cc', 'MOUTARDE FINE DE DIJON', 30, { weight: 700, font: SERIF })}
  ${redMark(35, 86, 7, 'sodium')}`;
  const lid = `<path d="M37.4 11V24.4A26.6 4 0 0 0 90.6 24.4V11Z" fill="#1b1a18" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M37.6 13.6A26.4 4 0 0 0 90.4 13.6V22.6A26.4 4 0 0 1 37.6 22.6Z" fill="${gold}" opacity=".2"/>
  ${T(48, 21, 4.4, gold, 'MAILLE', 16, { weight: 800, font: SERIF })}${T(80, 21, 4.4, gold, 'MAILLE', 16, { weight: 800, font: SERIF })}
  <ellipse cx="64" cy="19.4" rx="4.2" ry="2.6" fill="none" stroke="${gold}" stroke-width=".6"/>${T(64, 20.6, 2.3, gold, '1747', 5.4, { weight: 700 })}
  <ellipse cx="64" cy="11" rx="26.6" ry="4" fill="#24221f" stroke="${INK}" stroke-width="2"/>`;
  // The real pot is slimmer than this outline: drawn 86% wide.
  return `<g transform="translate(64 0) scale(.86 1) translate(-64 0)">${packBody('mlj', jar, '#d8c470', print, 0.16, 0.26)}${lid}</g>`;
}

/**
 * Hellmann's Dijon 350 g (photos: front, sides, back): a squat jar of ochre mustard with a blue cap;
 * cream label with an olive-green panel: the blue Hellmann's shield ("HELLMANN'S", "EST.1913") with
 * its blue ribbon, "DIJON" and "חרדל דיז׳ון", the French-flag roundel "מיוצר בצרפת", a white spoon of
 * mustard, "350 גרם", the red sodium label at the bottom left.
 */
function hellmannsMustard() {
  const jar = 'M37 24Q31 26 30.4 31Q25 34 24.6 42V112Q24.6 121.4 33 122.6Q64 125.4 95 122.6Q103.4 121.4 103.4 112V42Q103 34 97.6 31Q97 26 91 24Z';
  const blue = '#1f4fa3';
  const print = `<defs>${grad('hlm', [[0, '#c99a34'], [0.3, '#e8bf5a'], [0.65, '#e2b651'], [1, '#bb8b2a']])}</defs>
  <rect x="20" y="20" width="88" height="106" fill="url(#hlm)"/>
  <path d="M31 40Q34 34.4 42 33.4M31 115Q34 119 40 119.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".6"/>
  <path d="M20 44H108V108H20Z" fill="#efe7cf"/>
  <path d="M30 47H100V104H30Z" fill="#8d9a4c"/>
  <path d="M30 49H100M30 102H100" stroke="#a4b062" stroke-width=".5" stroke-dasharray="1.4 .9"/>
  <path d="M43 50.4H85V64Q64 67 43 64Z" fill="${blue}" stroke="#fff" stroke-width="1"/>
  ${T(64, 59.6, 7.2, '#fff', 'HELLMANN’S', 38, { weight: 900, font: NARROW })}
  ${T(64, 63.4, 2.2, '#fff', 'EST.1913', 10, { weight: 700 })}
  <path d="M52 69Q58 66.4 64 69Q70 66.4 76 69L74 72L64 70L54 72Z" fill="none" stroke="${blue}" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M60 70L57 75M68 70L71 75" stroke="${blue}" stroke-width="1.1" stroke-linecap="round"/>
  ${T(58, 82.6, 7.4, '#f4ecd2', 'DIJON', 24, { weight: 900 })}
  ${T(58, 90.4, 6.6, '#f4ecd2', 'חרדל דיז׳ון', 30, { weight: 900 })}
  <circle cx="88" cy="78" r="7" fill="#fff" stroke="#d8252c" stroke-width="1"/>
  <path d="M83.6 73.8H86.6V82.2H83.6ZM89.4 73.8H92.4V82.2H89.4Z" fill="none"/><path d="M83.8 73.6V82.4H86.4V73.6Z" fill="#2f62b4"/><path d="M89.6 73.6V82.4H92.2V73.6Z" fill="#d8252c"/>
  ${T(88, 72.6, 1.8, '#d8252c', 'מיוצר', 5, { weight: 800 })}${T(88, 85, 1.8, '#d8252c', 'בצרפת', 5, { weight: 800 })}
  <path d="M70 97Q74 92.4 82 93Q88 94 87 97.4Q85 100.6 77 100.4Q71 100.2 70 97Z" fill="#fff" stroke="#c9c5b8" stroke-width=".6"/>
  <ellipse cx="78" cy="95.8" rx="6.6" ry="2.4" fill="#d2a33a"/>
  <path d="M86.6 95.4L97 89.6L98 91L87.6 97Z" fill="#fff" stroke="#c9c5b8" stroke-width=".6"/>
  ${T(96, 98.6, 2.8, '#f4ecd2', '350', 6, { weight: 800 })}${T(96, 101.4, 2.4, '#f4ecd2', 'גרם', 5, { weight: 800 })}
  ${redMark(38, 96, 7, 'sodium')}`;
  const lid = `<path d="M33.4 11V24A30.6 4.4 0 0 0 94.6 24V11Z" fill="#1f4fa3" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M37 13.4V23.4" stroke="#fff" stroke-width="1.6" opacity=".3"/>
  <path d="M33.6 21A30.4 4.4 0 0 0 94.4 21" stroke="#163c80" stroke-width="1" fill="none"/>
  <ellipse cx="64" cy="11" rx="30.6" ry="4.4" fill="#2d63c0" stroke="${INK}" stroke-width="2"/>`;
  return `${packBody('hlj', jar, '#ddb14d', print, 0.16, 0.26)}${lid}`;
}

// ---------------------------------------------------------------- light mayonnaise jars

/**
 * Hellmann's LIGHT 424 g (photos: front, sides): a squat plastic jar of white mayonnaise, light blue
 * cap; light blue label with the navy Hellmann's shield ("HELLMANN'S", "EST.1913", the bow), white
 * outlined "LIGHT", "ממרח מופחת קלוריות", "· ללא צבעי מאכל", the navy band "כ-67% מהאריזה עשוי
 * פלסטיק ממוחזר", "משקל נקי 424 גרם" on the side, the red sodium label on the left.
 */
function hellmannsMayoLight() {
  const jar = 'M36 25Q29 27 28.4 33Q24.4 38 24.4 46V104Q24.4 112 28.4 116Q30 122 40 122.8Q64 124.8 88 122.8Q98 122 99.6 116Q103.6 112 103.6 104V46Q103.6 38 99.6 33Q99 27 92 25Z';
  const navy = '#173f7a';
  const print = `<defs>${grad('hml', [[0, '#d9d4bf'], [0.3, '#f6f2e2'], [0.65, '#f2eddb'], [1, '#cfc9b2']])}</defs>
  <rect x="20" y="20" width="88" height="106" fill="url(#hml)"/>
  <path d="M33 38Q36 33 43 32M32 112Q35 117 42 118.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".8"/>
  <path d="M20 47H108V108H20Z" fill="#e9e3cd"/>
  <path d="M22 50H106V105H22Z" fill="#3fa6dc"/>
  <path d="M24 52V103M27 52V103M101 52V103M104 52V103" stroke="#69bde6" stroke-width=".5" opacity=".7"/>
  <path d="M38 50H90V64Q64 66 38 64Z" fill="${navy}"/>
  <path d="M41 53.4Q64 51.4 87 53.4" stroke="#fff" stroke-width=".5" fill="none"/>
  ${T(64, 61, 8, '#fff', 'HELLMANN’S', 42, { weight: 900, font: NARROW })}
  ${T(64, 64.6, 2.2, '#fff', 'EST.1913', 10, { weight: 700 })}
  <path d="M52 69Q58 66 64 69Q70 66 76 69L74 72.4L64 70.2L54 72.4Z" fill="none" stroke="${navy}" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M60 70.4L56.6 75.4M68 70.4L71.4 75.4" stroke="${navy}" stroke-width="1.2" stroke-linecap="round"/>
  <g stroke="${navy}" stroke-width="1.4" stroke-linejoin="round">${T(64, 84.4, 9, '#fff', 'LIGHT', 30, { weight: 900 })}</g>${T(64, 84.4, 9, '#fff', 'LIGHT', 30, { weight: 900 })}
  ${T(64, 90.6, 4.6, navy, 'ממרח מופחת קלוריות', 36, { weight: 900 })}
  ${T(64, 95, 3, '#fff', '· ללא צבעי מאכל', 18, { weight: 800 })}
  <path d="M38 97.6H90V105H38Z" fill="${navy}"/>
  ${T(64, 101, 2.6, '#fff', 'כ-67% מהאריזה עשוי', 22, { weight: 800 })}${T(64, 104, 2.8, '#fff', 'פלסטיק ממוחזר', 18, { weight: 900 })}
  ${T(97, 96, 2.4, navy, 'משקל נקי:', 10, { weight: 700 })}${T(97, 99.4, 2.4, navy, '424 גרם', 9, { weight: 700 })}
  ${redMark(31, 82, 7, 'sodium')}`;
  const lid = `<path d="M31.4 11V24.6A32.6 4.4 0 0 0 96.6 24.6V11Z" fill="#45ace0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M35 13.4V24" stroke="#fff" stroke-width="1.8" opacity=".35"/><path d="M90 13.4V24" stroke="#1c7fb8" stroke-width="1.6" opacity=".45"/>
  <ellipse cx="64" cy="11" rx="32.6" ry="4.4" fill="#6cc3ec" stroke="${INK}" stroke-width="2"/>`;
  return `${packBody('hmj', jar, '#f2eddb', print, 0.14, 0.22)}${lid}`;
}

/** A filled roll sandwich (sliced roll, sliced meat, lettuce, tomato) seen from the side, centre x, y (stretch kx / ky, turned `rot`°). */
function rollSandwich(x: number, y: number, kx: number, ky: number, rot = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${kx} ${ky})" stroke="#6a4630" stroke-width=".5" stroke-linejoin="round">
  <path d="M-15 4Q-16 10 -8 11H10Q16 10 15 4Z" fill="#c98a4b"/>
  <path d="M-13 -1Q-5 3 4 -1Q10 1 13 -1L14 4H-14Z" fill="#f0cdb9"/><path d="M-11 1Q-4 4 3 1Q9 3 12 1" stroke="#c97f6a" fill="none"/>
  <path d="M-15 -1Q-10 -4 -6 -1Q-2 -4 1 -1L-1 2Q-8 1 -15 2Z" fill="#7fb04a"/>
  <circle cx="6" cy="-1" r="3" fill="#e0443a"/><circle cx="-9" cy="0" r="2.6" fill="#e0443a"/>
  <path d="M-14 -2Q-15 -11 -2 -12Q13 -12 14 -3Q6 -6 -2 -3Q-8 -5 -14 -2Z" fill="#d49452"/>
  <path d="M-8 -9L-6 -10.4M-1 -10L1 -11M6 -9.4L8 -10.4" stroke="#f2d3a1" stroke-width=".7" stroke-linecap="round"/></g>`;
}

/**
 * Master Chef "ממרח מופחת קלוריות*" (light mayonnaise spread) 522 g, made in Holland (photos: front,
 * sides, back): a tall glass jar of pale yellow spread, black lid with a black tamper strip; white
 * label between black lines: a roll with sliced turkey and a small red dish of spread, the round
 * "לטעום עולם / HOLLAND" badge, the black Master Chef block (orange square with a fork, spoon and
 * knife, "מאסטר שף"), the light blue band "ממרח מופחת קלוריות*", "משקל נקי: 522 גרם".
 */
function masterChefMayoLight() {
  const jar = 'M41 24Q35 25.6 34 31Q27 38 26.4 54V100Q26.4 116 33 120Q36 123.4 46 123.8Q64 125 82 123.8Q92 123.4 95 120Q101.6 116 101.6 100V54Q101 38 94 31Q93 25.6 87 24Z';
  const print = `<defs>${grad('mcl', [[0, '#d8cf98'], [0.3, '#f4efc6'], [0.65, '#f0e9bc'], [1, '#cdc38a']])}</defs>
  <rect x="22" y="20" width="84" height="106" fill="url(#mcl)"/>
  <path d="M35 44Q38 36 46 33M34 110Q37 116 44 118.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".75"/>
  <path d="M22 56H106V102H22Z" fill="#fafaf7"/>
  <path d="M22 56H106M22 102H106" stroke="#1b1b1b" stroke-width="2"/>
  ${rollSandwich(45, 87, 1.6, 0.85, -10)}
  <path d="M51 66.4Q51 71.4 56 71.4Q61 71.4 61 66.4Z" fill="#e8452e"/><ellipse cx="56" cy="66.4" rx="5" ry="1.6" fill="#f4eccc" stroke="#e8452e" stroke-width=".5"/>
  <circle cx="38" cy="66" r="6" fill="#fff" stroke="#333" stroke-width=".6"/>
  ${T(38, 63.4, 1.6, '#333', 'לטעום עולם', 7, { weight: 800 })}${T(38, 67.4, 2.6, '#1a3a7a', 'HOLLAND', 9, { weight: 900 })}
  <path d="M34.4 68.6H41.6" stroke="#c8202a" stroke-width=".7"/><path d="M34.4 69.4H41.6" stroke="#2a4fa0" stroke-width=".7"/>
  <path d="M64 56H101V77H64Z" fill="#1b1b1b"/>
  <path d="M88.4 59.4H99V74H88.4Z" fill="#f0a018"/>
  <path d="M90.6 61.6V72M90 61.6V65M91.2 61.6V65M93.8 64.6Q93.8 61.4 94.6 61.4Q95.4 61.4 95.4 64.6Q95.4 66 94.6 66V72M97 61.6Q98 63 97.6 67H97V72" stroke="#1b1b1b" stroke-width=".7" fill="none" stroke-linecap="round"/>
  ${T(76.4, 64.6, 5, '#fff', 'מאסטר', 20, { weight: 800 })}${T(76.4, 74.6, 10, '#fff', 'שף', 15, { weight: 900 })}
  <path d="M64 77H101V90.6H64Z" fill="#8fd0ee"/>
  ${T(82.4, 82.6, 4.4, '#1d5f9a', 'ממרח מופחת', 30, { weight: 800 })}${T(82.4, 88.2, 4.4, '#1d5f9a', 'קלוריות*', 20, { weight: 800 })}
  ${T(82.4, 97.6, 3, '#222', 'משקל נקי: 522 גרם', 30, { weight: 700 })}`;
  const lid = `<path d="M35 11V24.4A29 4 0 0 0 93 24.4V11Z" fill="#1d1d1f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M38.6 13.4V23.6" stroke="#fff" stroke-width="1.4" opacity=".25"/>
  <path d="M36.4 18L33.4 22Q32.6 30 34.6 40" stroke="#1d1d1f" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <ellipse cx="64" cy="11" rx="29" ry="4" fill="#2a2a2c" stroke="${INK}" stroke-width="2"/>`;
  return `${packBody('mcj', jar, '#f0e9bc', print, 0.14, 0.24)}${lid}`;
}

// ---------------------------------------------------------------- breadcrumb bags

/** `n` crumbs (round dots) in the box, one path per colour; `keep` = only where it says yes. */
function crumbs(n: number, box: [number, number, number, number], seed: number, colors: string[], size = 1.1, keep?: (x: number, y: number) => boolean) {
  const [x, y, w, h] = box;
  const r = rng(seed);
  const d = colors.map(() => '');
  for (let k = 0, made = 0; k < n * 5 && made < n; k++) {
    const cx = x + r() * w;
    const cy = y + r() * h;
    const c = Math.floor(r() * colors.length);
    if (keep && !keep(cx, cy)) continue;
    d[c] += `M${cx.toFixed(1)} ${cy.toFixed(1)}h0`;
    made++;
  }
  return d.map((p, i) => (p ? `<path d="${p}" stroke="${colors[i]}" stroke-width="${size}" stroke-linecap="round"/>` : '')).join('');
}

/** A golden breaded schnitzel (a wavy oval with crumbs on it), centre x, y, turned `a`°. */
function schnitzel(x: number, y: number, rx: number, ry: number, a: number, seed: number, fill = '#e0a243') {
  const keep = (px: number, py: number) => {
    const t = (-a * Math.PI) / 180;
    const u = (px - x) * Math.cos(t) - (py - y) * Math.sin(t);
    const v = (px - x) * Math.sin(t) + (py - y) * Math.cos(t);
    return (u / rx) ** 2 + (v / ry) ** 2 < 0.8;
  };
  return `<path d="${frill(x, y, rx, ry, a, 9, 0.08)}" fill="${fill}" stroke="#a5601f" stroke-width=".6"/>
  ${crumbs(Math.round(rx * ry * 0.5), [x - rx, y - rx, rx * 2, rx * 2], seed, ['#f3c66e', '#b8712a', '#f7d98f'], 0.9, keep)}`;
}

/** A soft bag sealed at the top and bottom (crimped seams), sides a little curved in (`waist`). */
function sealedBag(id: string, o: { x0: number; x1: number; top: number; bot: number; waist: number; seam: string; print: string; fill: string; defs?: string }) {
  const { x0, x1, top, bot, waist } = o;
  const mid = (top + bot) / 2;
  const d = `M${x0} ${top}H${x1}Q${x1 - waist} ${mid} ${x1} ${bot}H${x0}Q${x0 + waist} ${mid} ${x0} ${top}Z`;
  const crimp = (y: number) => {
    let p = `M${x0 + 1} ${y}`;
    for (let x = x0 + 3; x < x1 - 1; x += 3) p += `V${y + 4.4}M${x.toFixed(1)} ${y}`;
    return p;
  };
  return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath>${shade(`${id}h`, 0.12, 0.2)}${o.defs ?? ''}</defs>
  <path d="${d}" fill="${o.fill}"/><g clip-path="url(#${id})">${o.print}
  <rect x="${x0}" y="${top}" width="${x1 - x0}" height="5.4" fill="${o.seam}"/><rect x="${x0}" y="${bot - 5.4}" width="${x1 - x0}" height="5.4" fill="${o.seam}"/>
  <path d="${crimp(top + 0.4)}${crimp(bot - 4.8)}" stroke="#000" stroke-width=".35" opacity=".1"/></g>
  <path d="${d}" fill="url(#${id}h)"/>
  <path d="${d}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/**
 * Osem "פירורית" 350 g (photos: front, sides, back): a pinched cream pillow bag; the yellow panel with
 * the orange top edge, the red Osem oval and brown "פירורית"; breadcrumbs in a white bowl shape,
 * breaded schnitzel strips on lettuce with cherry tomatoes, the green "ללא חומר משמר" leaf, the round
 * brown "מתאים לפירורים" stamp, "350 גרם", a brown wave at the bottom.
 */
function osemBreadcrumbs() {
  const print = `<rect x="20" y="10" width="88" height="112" fill="#f2ead6"/>
  <path d="M30 18H98V30Q64 26 30 30Z" fill="#f08a1c"/>
  <path d="M30 26Q64 22 98 26V58Q80 52 64 58Q46 63 30 58Z" fill="#f7c21b"/>
  <ellipse cx="64" cy="35" rx="18" ry="6.2" fill="#fff" stroke="#d61f26" stroke-width="1"/><ellipse cx="64" cy="35" rx="16.4" ry="4.8" fill="#d61f26"/>
  <circle cx="51.4" cy="35" r="2.4" fill="#fff"/><path d="M51.4 33.2V36.8M50.4 34L51.4 35L52.4 34" stroke="#d61f26" stroke-width=".5" fill="none"/>
  ${T(66, 37.6, 7.4, '#fff', 'אסם', 20, { weight: 900 })}
  ${T(64, 52, 12, '#7a3b16', 'פירורית', 46, { weight: 900 })}
  <path d="M60 66Q74 61 96 66V92Q80 98 62 90Z" fill="#fbf7ec"/>
  ${crumbs(260, [60, 62, 38, 32], 5, ['#eadcbf', '#d8c49c', '#f6efdc', '#c2a676'], 1, (x, y) => y > 64 + (x - 60) * -0.1 && y < 92 - Math.abs(x - 80) * 0.1)}
  <path d="M30 78Q48 72 70 80Q90 86 98 84V112H30Z" fill="#7fb54a"/>
  <path d="M32 84Q40 78 50 82Q44 88 32 88Z" fill="#a4d063"/>
  ${schnitzel(46, 92, 15, 6.4, 26, 3)}${schnitzel(64, 100, 16, 6.2, 18, 7)}${schnitzel(50, 106, 13, 5.4, 8, 9)}
  <circle cx="82" cy="94" r="3.6" fill="#e0372d"/><circle cx="76" cy="108" r="3.2" fill="#e0372d"/><path d="M81 91.4L82.4 90.4M75.4 105.6L76.4 104.8" stroke="#3a8a2a" stroke-width=".8"/>
  <path d="M80 105Q92 98 98 101V111Q88 113 80 110Z" fill="#3a9a3c"/>${T(89.4, 108.2, 2.6, '#fff', 'ללא חומר משמר', 16, { weight: 800 })}
  <circle cx="35.6" cy="70" r="5.6" fill="#f6e6c4" stroke="#7a3b16" stroke-width=".8"/>${T(35.6, 69.4, 1.7, '#7a3b16', 'מתאים', 6, { weight: 800 })}${T(35.6, 72, 1.7, '#7a3b16', 'לפירורים', 7.6, { weight: 800 })}
  <path d="M30 112Q50 106 70 112Q86 116 98 112V118H30Z" fill="#5a2d12"/>
  ${T(36.6, 111.4, 3, '#fff', '350', 6.4, { weight: 800 })}`;
  return sealedBag('osb', { x0: 28, x1: 100, top: 10, bot: 122, waist: 6, seam: '#efe6cf', fill: '#f2ead6', print });
}

/**
 * Sugat "פירורי לחם מוזהבים" 200 g (photos: front, sides, back): a wide green pillow bag; the red Sugat
 * logo with a grey swoosh, green "פירורי לחם", the red "אותו מוצר / באריזה חדשה" tag, golden schnitzels
 * on a plate, the beige "מוזהבים" tag over a pile of golden crumbs, "200 גרם", a pale wooden table.
 */
function sugatBreadcrumbs() {
  const print = `<rect x="14" y="14" width="100" height="104" fill="#f4f0dc"/>
  <path d="M14 14H114V40Q64 34 14 40Z" fill="#1f8a3b"/>
  <path d="M38 20H90Q92 20 92 22V34Q92 36 90 36H38Q36 36 36 34V22Q36 20 38 20Z" fill="#d81f2a" stroke="#fff" stroke-width=".9"/>
  ${T(64, 33, 12, '#fff', 'סוגת', 40, { weight: 900 })}
  <path d="M38 38Q64 34 92 37" stroke="#a9b2a8" stroke-width="1.4" fill="none"/>
  ${T(65, 50.6, 10, '#2c8a3a', 'פירורי לחם', 66, { weight: 800 })}
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${14 + i * 12.6}" y="96" width="12" height="24" fill="${i % 2 ? '#e8dcb8' : '#efe5c6'}" stroke="#d6c79f" stroke-width=".4"/>`).join('')}
  <ellipse cx="54" cy="84" rx="36" ry="12" fill="#fff" stroke="#ddd6c2" stroke-width=".6"/>
  ${schnitzel(52, 74, 30, 8, -14, 11, '#e9b23c')}${schnitzel(56, 85, 28, 7, -6, 13, '#e2a032')}
  <path d="M22 56H36V72H22Z" fill="#fff"/><path d="M22 60H36V72H22Z" fill="#d81f2a"/>
  ${T(29, 59, 2.4, '#d81f2a', 'אותו מוצר', 12, { weight: 800 })}${T(29, 65, 2.8, '#fff', 'באריזה', 11, { weight: 800 })}${T(29, 69.6, 2.8, '#fff', 'חדשה', 9, { weight: 800 })}
  <path d="M74 98Q76 88 88 88Q100 88 104 98L104 116H74Z" fill="#e0a43c"/>
  ${crumbs(200, [74, 88, 30, 28], 17, ['#f0c45c', '#c9852a', '#f7dc8c', '#a86a1e'], 1)}
  <path d="M70 84L104 78V88L72 94Z" fill="#c9b892"/>${T(87, 89.4, 3.6, '#fff', 'מוזהבים', 18, { weight: 800 })}
  ${T(34, 106, 4.2, '#2a2a2a', '200 גרם', 18, { weight: 900 })}
  <path d="M14 112H114V118H14Z" fill="#1f8a3b"/>`;
  return sealedBag('sgb', { x0: 18, x1: 110, top: 16, bot: 118, waist: 3, seam: '#1f8a3b', fill: '#f4f0dc', print });
}

/**
 * Master Chef "פירורי לחם מוזהבים" 320 g (photos: front, sides, back): a slim white bag with black seals;
 * the black Master Chef block (orange square with a fork, spoon and knife, "מאסטר שף"), the khaki band
 * "פירורי לחם מוזהבים", "לטיגון ואפייה / ללא חומרים משמרים", a schnitzel with green beans and tomato on
 * a white plate over a red gingham cloth, a dish of ketchup, "משקל נקי: 320 גרם".
 */
function masterChefBreadcrumbs() {
  const print = `<rect x="30" y="8" width="68" height="114" fill="#f7f7f5"/>
  <path d="M30 8H98V18H30ZM30 112H98V122H30Z" fill="#161616"/>
  ${gingham(30, 88, 68, 18, 2.4, '#fff', '#d8282e')}
  <ellipse cx="68" cy="88" rx="28" ry="10" fill="#fff" stroke="#d6d6d0" stroke-width=".6"/>
  <path d="M42 76Q52 70 60 74M44 80Q54 74 62 78M46 72Q56 68 62 70" stroke="#3f8a2c" stroke-width="1.4" stroke-linecap="round" fill="none"/>
  <circle cx="58" cy="76" r="2.6" fill="#e0372d"/>
  ${schnitzel(72, 84, 22, 7, -18, 21, '#e79a3c')}${schnitzel(80, 90, 16, 5, -10, 23, '#de8f30')}
  <path d="M38 34Q38 39 44 39Q50 39 50 34Z" fill="#fff" stroke="#c9c9c4" stroke-width=".5"/><ellipse cx="44" cy="34" rx="6" ry="1.6" fill="#d8282e"/>
  <path d="M66 20H96V35H66Z" fill="#161616"/>
  <path d="M84 22.6H94V33H84Z" fill="#f0a018"/>
  <path d="M86 24.4V31.6M85.4 24.4V27M86.6 24.4V27M88.8 26.6Q88.8 24.2 89.4 24.2Q90 24.2 90 26.6Q90 27.6 89.4 27.6V31.6M92.2 24.4Q93 25.4 92.6 28.4H92.2V31.6" stroke="#161616" stroke-width=".6" fill="none" stroke-linecap="round"/>
  ${T(75, 26.8, 3.6, '#fff', 'מאסטר', 13, { weight: 800 })}${T(75, 33.4, 6.6, '#fff', 'שף', 10, { weight: 900 })}
  <path d="M66 35H96V53H66Z" fill="#8a8060"/>
  ${T(81, 42.6, 5.4, '#1b1b1b', 'פירורי לחם', 26, { weight: 800 })}${T(81, 50, 5.4, '#1b1b1b', 'מוזהבים', 21, { weight: 800 })}
  <path d="M68 53H94V62H68Z" fill="#161616"/>
  ${T(81, 57.2, 2.8, '#fff', 'לטיגון ואפייה', 16, { weight: 700 })}${T(81, 60.6, 2.8, '#fff', 'ללא חומרים משמרים', 22, { weight: 700 })}
  ${T(78, 109, 2.8, '#222', 'משקל נקי: 320 גרם', 22, { weight: 700 })}`;
  return sealedBag('mcb', { x0: 32, x1: 96, top: 8, bot: 122, waist: 1.4, seam: '#161616', fill: '#f7f7f5', print });
}

// ---------------------------------------------------------------- butter (Tnuva, Euro, Valio: 200 g foil bricks)

/** Front of a butter brick: x 12..100, y 44..104 (the real 200 g pack is about 9.5 x 6.5 cm). */
const BX0 = 12, BX1 = 100, BYT = 44, BYB = 104, BDX = 16, BDY = 12;
/** Front coordinates: fx / fy = 0..1 across the printed face. */
const BXf = (fx: number) => +(BX0 + (BX1 - BX0) * fx).toFixed(2);
const BYf = (fy: number) => +(BYT + (BYB - BYT) * fy).toFixed(2);

/**
 * A foil-wrapped butter brick in 3/4 view: the printed front, the top (foil
 * seam near the back) and the folded end on the right (two triangle flaps).
 * `front` is drawn in page coordinates over the front face and clipped to it.
 */
function butterBrick(id: string, o: { front: string; frontFill: string; top: string; side: string; fold?: string; defs?: string }) {
  const front = `M${BX0} ${BYT}H${BX1}V${BYB}H${BX0}Z`;
  const top = `M${BX0} ${BYT}L${BX0 + BDX} ${BYT - BDY}H${BX1 + BDX}L${BX1} ${BYT}Z`;
  const side = `M${BX1} ${BYT}L${BX1 + BDX} ${BYT - BDY}V${BYB - BDY}L${BX1} ${BYB}Z`;
  const mx = BX1 + BDX / 2;
  const fold = o.fold ?? INK;
  return `<defs><clipPath id="${id}f"><path d="${front}"/></clipPath>
  <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>${o.defs ?? ''}</defs>
  <ellipse cx="62" cy="106" rx="54" ry="4" fill="#000" opacity=".08"/>
  <path d="${side}" fill="${o.side}"/>
  <path d="M${BX1} ${BYT}L${mx} ${BYT - BDY / 2 + 14}L${BX1 + BDX} ${BYT - BDY}M${BX1} ${BYB}L${mx} ${BYB - BDY / 2 - 14}L${BX1 + BDX} ${BYB - BDY}" fill="none" stroke="${fold}" stroke-width=".7" opacity=".55"/>
  <path d="M${mx} ${BYT - BDY / 2 + 14}V${BYB - BDY / 2 - 14}" stroke="${fold}" stroke-width=".5" opacity=".35"/>
  <path d="${side}" fill="#000" opacity=".1"/>
  <path d="${top}" fill="${o.top}"/>
  <path d="M${BX0 + BDX * 0.62} ${BYT - BDY * 0.62}H${BX1 + BDX * 0.62}" stroke="${fold}" stroke-width=".8" opacity=".45"/>
  <path d="M${BX0 + BDX * 0.7} ${BYT - BDY * 0.7}H${BX1 + BDX * 0.7}" stroke="#fff" stroke-width=".6" opacity=".5"/>
  <path d="${front}" fill="${o.frontFill}"/>
  <g clip-path="url(#${id}f)">${o.front}</g>
  <path d="${front}" fill="url(#${id}s)"/>
  <path d="${top}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** Brushed foil: a soft silver gradient across the face. */
const silver = (id: string) => grad(id, [[0, '#c9ccd0'], [0.3, '#eef0f2'], [0.55, '#d3d6da'], [0.8, '#f1f2f4'], [1, '#c4c7cb']]);

function tnuvaButter() {
  const navy = '#22336e';
  const green = '#2f8a3a';
  const defs = `${silver('tbm')}${grad('tbsky', [[0, '#8fc3ea'], [1, '#e8f4fb']], true)}<clipPath id="tbo"><ellipse cx="${BXf(0.5)}" cy="${BYf(0.64)}" rx="13" ry="9"/></clipPath>`;
  const front = `<rect x="${BX0}" y="${BYT}" width="88" height="60" fill="url(#tbm)"/>
  <path d="M${BX0} ${BYf(0.68)}Q${BXf(0.25)} ${BYf(0.55)} ${BXf(0.5)} ${BYf(0.62)}T${BX1} ${BYf(0.6)}V${BYB}H${BX0}Z" fill="${green}"/>
  <path d="M${BX0} ${BYf(0.82)}Q${BXf(0.3)} ${BYf(0.72)} ${BXf(0.6)} ${BYf(0.8)}T${BX1} ${BYf(0.76)}V${BYB}H${BX0}Z" fill="#256f2f"/>
  <rect x="${BXf(0.32)}" y="${BYT}" width="${+(88 * 0.36).toFixed(2)}" height="60" fill="${navy}"/>
  ${T(BXf(0.56), BYf(0.13), 5.2, '#e4202a', 'תנובה', 13, { weight: 900 })}
  <circle cx="${BXf(0.66)}" cy="${BYf(0.115)}" r="2.1" fill="#fff"/><path d="M${BXf(0.66) - 1.2} ${BYf(0.13)}Q${BXf(0.66)} ${BYf(0.05)} ${BXf(0.66) + 1.2} ${BYf(0.13)}" fill="#2a8fd4"/><path d="M${BXf(0.66) - 1.2} ${BYf(0.135)}Q${BXf(0.66)} ${BYf(0.17)} ${BXf(0.66) + 1.2} ${BYf(0.135)}" fill="#46a23a"/>
  ${T(BXf(0.4), BYf(0.13), 4.4, '#fff', '100', 6.4, { weight: 900 })}
  ${T(BXf(0.5), BYf(0.33), 9, '#fff', 'חמאה', 18, { weight: 900 })}
  <ellipse cx="${BXf(0.5)}" cy="${BYf(0.64)}" rx="13" ry="9" fill="url(#tbsky)"/>
  <g clip-path="url(#tbo)">
    <path d="M${BXf(0.5) - 14} ${BYf(0.7)}Q${BXf(0.5) - 4} ${BYf(0.6)} ${BXf(0.5) + 14} ${BYf(0.68)}V${BYf(0.9)}H${BXf(0.5) - 14}Z" fill="#5bb04a"/>
    <path d="M${BXf(0.5) - 14} ${BYf(0.8)}Q${BXf(0.5) + 2} ${BYf(0.7)} ${BXf(0.5) + 14} ${BYf(0.78)}V${BYf(0.9)}H${BXf(0.5) - 14}Z" fill="#3d8f36"/>
    <rect x="${BXf(0.5) - 6.4}" y="${BYf(0.6)}" width="7" height="4.6" fill="#fff" stroke="#6b5a4a" stroke-width=".3"/>
    <path d="M${BXf(0.5) - 7.4} ${BYf(0.6) + 0.4}L${BXf(0.5) - 2.9} ${BYf(0.6) - 3.2}L${BXf(0.5) + 1.6} ${BYf(0.6) + 0.4}Z" fill="#d8443a"/>
    <rect x="${BXf(0.5) - 4}" y="${BYf(0.6) + 1.6}" width="1.6" height="1.6" fill="#7fb4dc"/><rect x="${BXf(0.5) - 1.6}" y="${BYf(0.6) + 2}" width="1.4" height="2.6" fill="#8a5a3a"/>
  </g>
  <ellipse cx="${BXf(0.5)}" cy="${BYf(0.64)}" rx="13" ry="9" fill="none" stroke="#fff" stroke-width=".8"/>
  <circle cx="${BXf(0.62)}" cy="${BYf(0.77)}" r="5.4" fill="#fff" stroke="${navy}" stroke-width=".6"/>
  ${T(BXf(0.62), BYf(0.75), 2.5, navy, '100%', 6, { weight: 900 })}${T(BXf(0.62), BYf(0.8), 2.4, navy, 'חמאה', 6.6, { weight: 900 })}
  ${redMark(BXf(0.12), BYf(0.22), 8.4, 'sat')}
  ${T(BXf(0.16), BYf(0.87), 2.2, '#fff', '200 גרם', 9, { weight: 700 })}
  ${T(BXf(0.84), BYf(0.1), 1.9, '#334', 'לשימוש עד', 10, { weight: 700 })}
  ${stamp(BXf(0.84), BYf(0.4), 8, 5.4, '#556')}`;
  const top = '#dfe2e5';
  return butterBrick('tb', { front, frontFill: '#e6e8eb', top, side: '#d4d7db', fold: '#6d7380', defs });
}

function euroButter() {
  const navy = '#1f2d5c';
  const red = '#d8232a';
  const defs = silver('ebm');
  // A small village sketch above the name (navy lines: roofs, a tower, trees).
  const town = `<g fill="none" stroke="${navy}" stroke-width=".45" stroke-linejoin="round">
    <path d="M${BXf(0.36)} ${BYf(0.2)}V${BYf(0.13)}L${BXf(0.39)} ${BYf(0.09)}L${BXf(0.42)} ${BYf(0.13)}V${BYf(0.2)}M${BXf(0.42)} ${BYf(0.16)}H${BXf(0.47)}V${BYf(0.2)}"/>
    <path d="M${BXf(0.47)} ${BYf(0.2)}V${BYf(0.1)}L${BXf(0.495)} ${BYf(0.035)}L${BXf(0.52)} ${BYf(0.1)}V${BYf(0.2)}"/>
    <path d="M${BXf(0.52)} ${BYf(0.2)}V${BYf(0.14)}L${BXf(0.56)} ${BYf(0.08)}L${BXf(0.6)} ${BYf(0.14)}V${BYf(0.2)}M${BXf(0.6)} ${BYf(0.17)}H${BXf(0.64)}V${BYf(0.2)}"/>
    <path d="M${BXf(0.33)} ${BYf(0.2)}H${BXf(0.67)}" stroke-width=".7"/>
  </g>
  <path d="M${BXf(0.485)} ${BYf(0.12)}h1v1.2h-1ZM${BXf(0.545)} ${BYf(0.15)}h1v1.2h-1ZM${BXf(0.38)} ${BYf(0.15)}h1v1.2h-1Z" fill="${navy}"/>
  <circle cx="${BXf(0.66)}" cy="${BYf(0.155)}" r="1.6" fill="${navy}" opacity=".75"/><circle cx="${BXf(0.33)}" cy="${BYf(0.16)}" r="1.4" fill="${navy}" opacity=".75"/>`;
  const front = `<rect x="${BX0}" y="${BYT}" width="88" height="60" fill="url(#ebm)"/>
  ${town}
  ${T(BXf(0.5), BYf(0.335), 8.6, navy, 'Euro', 20, { weight: 900, font: "Arial Black, Arial, sans-serif" })}
  <rect x="${BXf(0.5) - 11}" y="${BYf(0.37)}" width="22" height="3.6" fill="${navy}"/>
  ${T(BXf(0.5), BYf(0.37) + 2.7, 2.6, '#fff', 'מחלבות אירופה', 16, { weight: 700 })}
  ${T(BXf(0.5), BYf(0.55), 6, red, 'חמאה משמנת מפוסטרת', 64, { weight: 900 })}
  <rect x="${BXf(0.5)}" y="${BYf(0.62)}" width="3" height="9" fill="#1a1a1a"/><rect x="${BXf(0.5) + 3}" y="${BYf(0.62)}" width="3" height="9" fill="#f7d417"/><rect x="${BXf(0.5) + 6}" y="${BYf(0.62)}" width="3" height="9" fill="#e5232b"/>
  <rect x="${BXf(0.5) + 9}" y="${BYf(0.62)}" width="12" height="9" fill="${navy}"/>
  ${T(BXf(0.5) + 15, BYf(0.62) + 3.6, 2.8, '#fff', '100%', 7, { weight: 900 })}${T(BXf(0.5) + 15, BYf(0.62) + 7.2, 2.2, '#fff', 'חמאה בלגית', 10, { weight: 800 })}
  ${redMark(BXf(0.15), BYf(0.76), 8.6, 'sat')}
  <path d="M${BXf(0.34)} ${BYf(0.86)}H${BXf(0.72)}" stroke="${navy}" stroke-width=".6" stroke-dasharray="1.6 .5" opacity=".6"/>
  ${T(BXf(0.86), BYf(0.93), 2.3, navy, 'תכולה: 200 גרם', 15, { weight: 700 })}`;
  return butterBrick('eb', { front, frontFill: '#e6e8eb', top: '#e2e4e7', side: '#d4d7db', fold: '#6d7380', defs });
}

function valioButter() {
  const gold = '#f2c230';
  const cx = BXf(0.43), cy = BYf(0.43);
  const defs = `${silver('vbm')}${grad('vbg', [[0, '#f7d24d'], [1, '#e5ad1d']], true)}`;
  const ticks = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    const f = (v: number) => +v.toFixed(2);
    return `M${f(cx + Math.cos(a) * 14.6)} ${f(cy + Math.sin(a) * 14.6)}L${f(cx + Math.cos(a) * 15.6)} ${f(cy + Math.sin(a) * 15.6)}`;
  }).join('');
  const front = `<rect x="${BX0}" y="${BYT}" width="88" height="60" fill="url(#vbm)"/>
  <path d="M${BXf(0.3)} ${BYT}C${BXf(0.55)} ${BYf(0.3)} ${BXf(0.7)} ${BYf(0.62)} ${BXf(0.98)} ${BYf(0.8)}L${BX1} ${BYf(0.8)}V${BYT}Z" fill="#141414"/>
  <path d="M${BXf(0.3)} ${BYT}C${BXf(0.55)} ${BYf(0.3)} ${BXf(0.7)} ${BYf(0.62)} ${BXf(0.98)} ${BYf(0.8)}" fill="none" stroke="${gold}" stroke-width="1.6"/>
  <path d="M${BX0} ${BYf(0.8)}C${BXf(0.3)} ${BYf(0.78)} ${BXf(0.55)} ${BYf(0.86)} ${BXf(0.98)} ${BYf(0.8)}H${BX1}V${BYB}H${BX0}Z" fill="#141414"/>
  <path d="M${BX0} ${BYf(0.8)}C${BXf(0.3)} ${BYf(0.78)} ${BXf(0.55)} ${BYf(0.86)} ${BXf(0.98)} ${BYf(0.8)}" fill="none" stroke="${gold}" stroke-width="1.2"/>
  <circle cx="${cx}" cy="${cy}" r="17.4" fill="#141414"/>
  <circle cx="${cx}" cy="${cy}" r="16.6" fill="url(#vbg)"/>
  <circle cx="${cx}" cy="${cy}" r="11.6" fill="none" stroke="#141414" stroke-width=".5"/>
  <path d="${ticks}" stroke="#141414" stroke-width=".35"/>
  <circle cx="${cx}" cy="${cy}" r="13.2" fill="none" stroke="#141414" stroke-width="1.5" stroke-dasharray="1.3 .6" opacity=".85"/>
  <ellipse cx="${cx}" cy="${cy}" rx="10.2" ry="6.2" fill="#141414"/>
  <ellipse cx="${cx}" cy="${cy}" rx="9.2" ry="5.4" fill="none" stroke="${gold}" stroke-width=".5"/>
  ${T(cx, cy + 2.2, 6.4, gold, 'Valio', 14, { weight: 700, font: SCRIPT })}
  ${T(BXf(0.5), BYf(0.94), 2.3, '#fff', 'חמאה מקורית מפינלנד ללא תוספת מלח | תכולה: 200 גרם', 70, { weight: 700 })}
  <path d="M${BXf(0.04)} ${BYf(0.1)}V${BYf(0.55)}" stroke="#555" stroke-width=".5" stroke-dasharray="1.3 .5" opacity=".6"/>`;
  return butterBrick('vb', { front, frontFill: '#e6e8eb', top: '#1c1c1c', side: '#151515', fold: '#bba25a', defs });
}

// ---------------------------------------------------------------- quinoa (HaNamal, Sugat: 500 g standing bags)

interface Bag { x0: number; x1: number; yt: number; yb: number; dx: number; dy: number }

/** A standing bag in 3/4 view (like `flourBag`, any size): front + skewed side gusset, `top` drawn first. */
function standBag(id: string, g: Bag, o: { front: string; frontFill: string; side: string; sideFill: string; top: string; defs?: string }) {
  const { x0, x1, yt, yb, dx, dy } = g;
  const a = dx / 20;
  const skew = `matrix(${a} ${-dy / 20} 0 1 ${+(x1 - x1 * a).toFixed(2)} ${+((x1 * dy) / 20).toFixed(2)})`;
  const front = `M${x0} ${yt}H${x1}V${yb}H${x0}Z`;
  const side = `M${x1} ${yt}L${x1 + dx} ${yt - dy}V${yb - dy}L${x1} ${yb}Z`;
  return `<defs>${shade(`${id}h`, 0.06, 0.12)}<clipPath id="${id}f"><path d="${front}"/></clipPath><clipPath id="${id}s"><path d="${side}"/></clipPath>${o.defs ?? ''}</defs>
  ${o.top}
  <path d="${side}" fill="${o.sideFill}"/>
  <g clip-path="url(#${id}s)"><g transform="${skew}">${o.side}</g><path d="${side}" fill="#000" opacity=".14"/></g>
  <path d="${front}" fill="${o.frontFill}"/>
  <g clip-path="url(#${id}f)">${o.front}</g>
  <path d="${front}" fill="url(#${id}h)"/>
  <path d="${side}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${front}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/** Quinoa seeds: small round dots in cream / beige, one path per colour; `keep` = only where it says yes. */
function quinoaSeeds(n: number, box: [number, number, number, number], seed: number, w: number, keep?: (x: number, y: number) => boolean) {
  const [x, y, bw, bh] = box;
  const r = rng(seed);
  const colors = ['#efe2c0', '#dcc596', '#f7efd8', '#c9ad78', '#b89a6a'];
  const d = colors.map(() => '');
  for (let k = 0, made = 0; k < n * 5 && made < n; k++) {
    const cx = x + r() * bw;
    const cy = y + r() * bh;
    const c = Math.floor(r() * colors.length);
    if (keep && !keep(cx, cy)) continue;
    d[c] += `M${cx.toFixed(1)} ${cy.toFixed(1)}h0`;
    made++;
  }
  return d.map((p, i) => (p ? `<path d="${p}" stroke="${colors[i]}" stroke-width="${w}" stroke-linecap="round"/>` : '')).join('');
}

/** A crimped heat-sealed top (plastic bag): a band over the front and side with fine vertical ribs. */
function crimpTop(g: Bag, fill: string, h = 6) {
  const { x0, x1, yt, dx, dy } = g;
  const ribs = Array.from({ length: Math.floor((x1 - x0) / 2.4) }, (_, i) => `M${+(x0 + 1.6 + i * 2.4).toFixed(1)} ${yt - h + 1}V${yt - 0.6}`).join('');
  const band = `M${x0} ${yt}V${yt - h}H${x1}L${x1 + dx} ${yt - h - dy}V${yt - dy}L${x1} ${yt}Z`;
  return `<path d="${band}" fill="${fill}"/><path d="${ribs}" stroke="#000" stroke-width=".5" opacity=".18"/>
  <path d="M${x1} ${yt - h}V${yt}" stroke="${INK}" stroke-width="1"/>
  <path d="${band}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
}

const QN: Bag = { x0: 28, x1: 92, yt: 32, yb: 122, dx: 9, dy: 4 };

/**
 * HaNamal "קינואה יבשה" 500 g (GS1 spin): royal blue bag, the white "הנמל"
 * name with a swoosh, "מוצרים טובים לבית" and the red "מהדרין" ribbon,
 * "קינואה יבשה / Dried Quinoa", a green line, then a burlap sack full of
 * quinoa with the green "500 גרם" disc; light blue gussets with a green line.
 */
function haNamalQuinoa() {
  const g = QN;
  const X = (fx: number) => +(g.x0 + (g.x1 - g.x0) * fx).toFixed(1);
  const Y = (fy: number) => +(g.yt + (g.yb - g.yt) * fy).toFixed(1);
  const blue = '#1f4fb4';
  const defs = grad('hnb', [[0, '#2558c0'], [1, '#1a43a0']], true);
  const sack = `M${X(0.04)} ${Y(0.62)}C${X(0.2)} ${Y(0.54)} ${X(0.75)} ${Y(0.52)} ${X(0.97)} ${Y(0.6)}L${X(1)} ${Y(1)}H${X(0)}Z`;
  const pile = (x: number, y: number) => ((x - X(0.5)) / ((g.x1 - g.x0) * 0.38)) ** 2 + ((y - Y(0.72)) / ((g.yb - g.yt) * 0.16)) ** 2 < 1;
  const front = `<rect x="${g.x0}" y="${g.yt}" width="64" height="90" fill="url(#hnb)"/>
  <path d="${sack}" fill="#a77b46"/>
  <path d="${sack}" fill="none" stroke="#6e4c26" stroke-width=".7"/>
  <path d="M${X(0.08)} ${Y(0.7)}H${X(0.95)}M${X(0.05)} ${Y(0.8)}H${X(0.97)}M${X(0.04)} ${Y(0.9)}H${X(0.98)}" stroke="#8a6234" stroke-width=".5" stroke-dasharray="1 .6" opacity=".7"/>
  <ellipse cx="${X(0.5)}" cy="${Y(0.72)}" rx="24.5" ry="14.6" fill="#c8ad78"/>
  ${quinoaSeeds(620, [X(0.1), Y(0.55), 52, 30], 21, 1.5, pile)}
  <path d="M${g.x0} ${Y(0.555)}H${g.x1}" stroke="#7cc242" stroke-width="2.2"/>
  ${T(X(0.5), Y(0.17), 9.4, '#fff', 'הנמל', 26, { weight: 900 })}
  <path d="M${X(0.18)} ${Y(0.215)}Q${X(0.5)} ${Y(0.27)} ${X(0.88)} ${Y(0.16)}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>
  ${T(X(0.52), Y(0.235), 2.3, '#fff', 'מוצרים טובים לבית', 17, { weight: 600 })}
  <path d="M${X(0.3)} ${Y(0.255)}H${X(0.76)}L${X(0.73)} ${Y(0.3)}H${X(0.27)}Z" fill="#e2242b" stroke="#fff" stroke-width=".4"/>
  ${T(X(0.515), Y(0.29), 3.2, '#fff', 'מהדרין', 12, { weight: 900 })}
  ${stamp(X(0.11), Y(0.26), 7, 5)}
  ${T(X(0.5), Y(0.42), 7.2, '#fff', 'קינואה יבשה', 44, { weight: 700 })}
  ${T(X(0.5), Y(0.505), 4.6, '#f2e9b8', 'Dried Quinoa', 34, { weight: 800, font: SERIF })}
  <circle cx="${X(0.19)}" cy="${Y(0.82)}" r="7.4" fill="#7cc242" stroke="#fff" stroke-width=".8"/>
  ${T(X(0.19), Y(0.82) + 1, 4.6, '#fff', '500', 9.4, { weight: 900 })}${T(X(0.19), Y(0.82) + 4.4, 1.9, '#fff', 'גרם', 4, { weight: 700 })}`;
  const side = `<rect x="${g.x1}" y="0" width="20" height="200" fill="${blue}"/>
  <rect x="${g.x1}" y="${Y(0.56)}" width="20" height="60" fill="#3a8fe0"/>
  <path d="M${g.x1} ${Y(0.555)}H${g.x1 + 20}" stroke="#7cc242" stroke-width="2.4"/>
  <path d="M${g.x1 + 4} ${Y(0.1)}H${g.x1 + 16}M${g.x1 + 4} ${Y(0.13)}H${g.x1 + 14}M${g.x1 + 4} ${Y(0.16)}H${g.x1 + 16}" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 .5" opacity=".6"/>`;
  const top = crimpTop(g, '#1d48a6', 5);
  return standBag('hn', g, { front, frontFill: blue, side, sideFill: blue, top, defs });
}

const SQ: Bag = { x0: 38, x1: 86, yt: 30, yb: 122, dx: 8, dy: 4 };

/**
 * Sugat "קינואה" 500 g (GS1 spin): a tall clear bag, the quinoa seen down
 * the left, black print on the right that turns red at the bottom, the red
 * Sugat box with its gold line, white "קינואה", the script "Quinoa Royal" and
 * a silver scoop full of quinoa; "500 גרם" at the bottom.
 */
function sugatQuinoa() {
  const g = SQ;
  const X = (fx: number) => +(g.x0 + (g.x1 - g.x0) * fx).toFixed(1);
  const Y = (fy: number) => +(g.yt + (g.yb - g.yt) * fy).toFixed(1);
  const red = '#d71f27';
  const defs = `${grad('sqk', [[0, '#151515'], [0.62, '#1d1414'], [0.86, '#8c1418'], [1, '#c41d24']], true)}${grad('sqm', [[0, '#e9ecef'], [0.5, '#9ea4aa'], [1, '#d2d6da']])}`;
  const print = `M${X(0.3)} ${g.yt}H${g.x1}V${g.yb}H${X(0.38)}C${X(0.3)} ${Y(0.8)} ${X(0.36)} ${Y(0.5)} ${X(0.3)} ${g.yt}Z`;
  const scoop = `M${X(0.4)} ${Y(0.8)}C${X(0.42)} ${Y(0.66)} ${X(0.7)} ${Y(0.6)} ${X(0.92)} ${Y(0.64)}C${X(0.98)} ${Y(0.74)} ${X(0.82)} ${Y(0.84)} ${X(0.58)} ${Y(0.86)}C${X(0.48)} ${Y(0.87)} ${X(0.4)} ${Y(0.85)} ${X(0.4)} ${Y(0.8)}Z`;
  const inScoop = (x: number, y: number) => ((x - X(0.66)) / 12) ** 2 + ((y - Y(0.72)) / 5.6) ** 2 < 1;
  const front = `<rect x="${g.x0}" y="${g.yt}" width="48" height="92" fill="#cbb282"/>
  ${quinoaSeeds(900, [g.x0, g.yt, 20, 92], 5, 1.4)}
  <path d="${print}" fill="url(#sqk)"/>
  <path d="M${X(0.98)} ${Y(0.46)}L${X(0.78)} ${Y(0.64)}" stroke="url(#sqm)" stroke-width="3" stroke-linecap="round"/>
  <path d="${scoop}" fill="url(#sqm)" stroke="#5a5f64" stroke-width=".5"/>
  <ellipse cx="${X(0.66)}" cy="${Y(0.72)}" rx="12.4" ry="6" fill="#c8ad78"/>
  ${quinoaSeeds(260, [X(0.66) - 12, Y(0.72) - 6, 24, 12], 9, 1, inScoop)}
  <rect x="${X(0.44)}" y="${Y(0.09)}" width="24" height="11" rx=".8" fill="${red}" stroke="#fff" stroke-width=".4"/>
  <path d="M${X(0.46)} ${Y(0.19)}Q${X(0.69)} ${Y(0.215)} ${X(0.92)} ${Y(0.185)}" fill="none" stroke="#c9a24a" stroke-width="1"/>
  ${T(X(0.69), Y(0.17), 9.4, '#fff', 'סוגת', 17.6, { weight: 900 })}
  ${T(X(0.68), Y(0.34), 8.4, '#fff', 'קינואה', 24, { weight: 800 })}
  ${T(X(0.68), Y(0.41), 3.8, '#e8e2d2', 'Quinoa Royal', 24, { weight: 400, font: SCRIPT })}
  ${T(X(0.72), Y(0.955), 2.8, '#fff', '500 גרם', 11, { weight: 700 })}
  <path d="M${X(0.05)} ${Y(0.12)}C${X(0.1)} ${Y(0.4)} ${X(0.12)} ${Y(0.6)} ${X(0.06)} ${Y(0.9)}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>`;
  const side = `<rect x="${g.x1}" y="0" width="20" height="200" fill="#151515"/>
  <rect x="${g.x1}" y="${Y(0.8)}" width="20" height="40" fill="#b81c22"/>
  <rect x="${g.x1 + 3}" y="${Y(0.08)}" width="14" height="6" rx=".6" fill="${red}"/>
  <path d="M${g.x1 + 3} ${Y(0.2)}H${g.x1 + 17}M${g.x1 + 3} ${Y(0.23)}H${g.x1 + 15}M${g.x1 + 3} ${Y(0.26)}H${g.x1 + 17}" stroke="#ddd" stroke-width=".6" stroke-dasharray="1.2 .5" opacity=".6"/>`;
  const top = crimpTop(g, '#e9dcbd', 4);
  return standBag('sq', g, { front, frontFill: '#cbb282', side, sideFill: '#151515', top, defs });
}

// ---------------------------------------------------------------- coconut cream (Master Chef carton + light can, Taste of Asia can)

/** The black band with a white Greek key (meander) along it, x0..x1 from y, `h` high. */
function greekKey(x0: number, x1: number, y: number, h: number, c = '#fff') {
  const u = h * 1.15;
  const f = (v: number) => +v.toFixed(2);
  let d = '';
  for (let x = x0 + h * 0.2; x + u <= x1; x += u) {
    d += `M${f(x)} ${f(y + h * 0.8)}V${f(y + h * 0.2)}H${f(x + u * 0.78)}V${f(y + h * 0.66)}H${f(x + u * 0.36)}V${f(y + h * 0.42)}`;
  }
  return `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="#151515"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${f(h * 0.09)}"/>`;
}

/** Half a coconut at x, y (half width `s`): brown hairy shell, white flesh with a cream rim; `rot` degrees. */
function coconutHalf(x: number, y: number, s: number, rot = 0) {
  const f = (v: number) => +v.toFixed(2);
  const hair = [-0.7, -0.35, 0, 0.35, 0.7].map((k) => `M${f(k * s)} ${f(s * 0.55)}l${f(s * 0.08)} ${f(s * 0.16)}`).join('');
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M${-s} 0A${s} ${f(s * 0.78)} 0 0 0 ${s} 0Z" fill="#7a4a24" stroke="#4a2a12" stroke-width=".5"/>
  <path d="${hair}" stroke="#a87444" stroke-width=".5"/>
  <ellipse rx="${s}" ry="${f(s * 0.34)}" fill="#f1e6cc" stroke="#4a2a12" stroke-width=".5"/><ellipse rx="${f(s * 0.84)}" ry="${f(s * 0.26)}" fill="#fff"/></g>`;
}

/** A whole brown coconut (round, with fibre strokes). */
function coconutWhole(x: number, y: number, r: number) {
  const f = (v: number) => +v.toFixed(2);
  const fib = [-0.5, -0.1, 0.3].map((k) => `M${f(x + k * r)} ${f(y - r * 0.7)}q${f(r * 0.3)} ${f(r * 0.6)} ${f(r * 0.1)} ${f(r * 1.3)}`).join('');
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#8a5a30" stroke="#4a2a12" stroke-width=".5"/><path d="${fib}" stroke="#b5875a" stroke-width=".5" fill="none"/>`;
}

/** A palm leaf: a curved stem from x, y with thin leaflets on both sides, turned `rot` degrees. */
function palmLeaf(x: number, y: number, len: number, rot: number, c = '#3f8f3a') {
  const f = (v: number) => +v.toFixed(2);
  let d = '';
  for (let k = 0.15; k < 1; k += 0.14) {
    const px = k * len;
    const w = len * 0.32 * (1 - k * 0.6);
    d += `M${f(px)} 0L${f(px + w * 0.7)} ${f(-w)}L${f(px + w * 0.2)} 0ZM${f(px)} 0L${f(px + w * 0.7)} ${f(w)}L${f(px + w * 0.2)} 0Z`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="${d}" fill="${c}"/><path d="M0 0H${len}" stroke="#2c6a2a" stroke-width=".6"/></g>`;
}

/** The Master Chef logo (black box, white "מאסטר / שף", orange tile with a fork and spoon) in a 37 x 21 box at x, y, scaled `k`. */
const mcLogo = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0H37V21H0Z" fill="#1b1b1b"/><path d="M24.4 3.4H35V18H24.4Z" fill="#f0a018"/>
  <path d="M26.6 5.6V16M26 5.6V9M27.2 5.6V9M29.8 8.6Q29.8 5.4 30.6 5.4Q31.4 5.4 31.4 8.6Q31.4 10 30.6 10V16M33 5.6Q34 7 33.6 11H33V16" stroke="#1b1b1b" stroke-width=".7" fill="none" stroke-linecap="round"/>
  ${T(12.4, 8.6, 5, '#fff', 'מאסטר', 20, { weight: 800 })}${T(12.4, 18.6, 10, '#fff', 'שף', 15, { weight: 900 })}</g>`;

/**
 * Master Chef "קרם קוקוס 17-18% שומן" 250 ml (photos: GS1 spin): a white
 * Tetra carton, the black Greek key band, the Master Chef logo over half a
 * coconut that pours its cream into a brown bowl, palm leaves, the red
 * sat-fat label, "250 מ"ל", a gold "רכיבים טבעיים בלבד" band, "ללא חומרים
 * משמרים" and a black band "מתאים לבישול, שייקים, קינוחים ועוד.".
 */
function masterChefCoconut() {
  const front = `${greekKey(26, 80, 36, 6)}
    <circle cx="53" cy="56" r="17" fill="#7a4a24" stroke="#4a2a12" stroke-width=".6"/>
    <circle cx="53" cy="56" r="14.4" fill="#f1e6cc"/><circle cx="53" cy="56.6" r="13.2" fill="#fff"/>
    <path d="M51 70Q52.4 78 52 86H54.6Q54 78 55 70Z" fill="#f6f8fa" stroke="#c4c9ce" stroke-width=".45"/>
    ${mcLogo(39, 44, 0.76)}
    <path d="M39 60H67.2V68.6H39Z" fill="#2a2a2a" stroke="#c9a54a" stroke-width=".6"/>
    ${T(53.1, 63.6, 3.4, '#fff', 'קרם קוקוס', 18, { weight: 800 })}${T(53.1, 67.4, 3, '#fff', '17-18% שומן', 16, { weight: 800 })}
    ${palmLeaf(28, 96, 22, -18)}${palmLeaf(30, 100, 18, 8, '#4fa04a')}
    <path d="M33 86H75Q73 100 54 101Q35 100 33 86Z" fill="#7a4a24" stroke="#4a2a12" stroke-width=".6"/>
    <ellipse cx="54" cy="86" rx="21" ry="3.6" fill="#fbfaf6" stroke="#4a2a12" stroke-width=".5"/>
    ${redMark(72.6, 97, 6.2, 'sat')}
    ${T(56, 106.4, 3.4, '#222', '250 מ״ל', 12, { weight: 800 })}
    <path d="M26 108.6H80V112.6H26Z" fill="#c9a54a"/>${T(53, 111.6, 2.8, '#2a2a2a', 'רכיבים טבעיים בלבד', 26, { weight: 800 })}
    ${T(53, 116.4, 3.2, '#2a2a2a', 'ללא חומרים משמרים', 30, { weight: 900 })}
    <path d="M26 118H80V122H26Z" fill="#151515"/>${T(53, 121, 2.4, '#fff', 'מתאים לבישול, שייקים, קינוחים ועוד.', 46, { weight: 700 })}`;
  const side = `${greekKey(80, 100, 36, 6)}${T(90, 50, 3, '#222', 'מאסטר שף', 14, { weight: 900 })}
    <path d="M83 54H97M83 57H97M83 60H95" stroke="#9a9a94" stroke-width=".7"/>
    <path d="M82.4 64H97.6V100H82.4ZM82.4 68H97.6M82.4 72H97.6M82.4 76H97.6M82.4 80H97.6M82.4 84H97.6M82.4 88H97.6M82.4 92H97.6M82.4 96H97.6M88 64V100" fill="none" stroke="#555" stroke-width=".5"/>
    <path d="M80 118H100V122H80Z" fill="#151515"/>`;
  return carton({ b: { x0: 38, yT: 34, w: 40, h: 86, dx: 14, dy: 6 }, front, side, frontFill: '#fbfbf8', sideFill: '#f3f3ef', topFill: '#f6f6f2', straw: true });
}

/**
 * Master Chef "קרם קוקוס לייט" 400 ml (photos: GS1 spin): a white can, the
 * black Greek key band, the tall black Master Chef box, half a coconut with
 * a milk splash, palm leaves, the green "ASIA FINEST" oval, the green "קרם
 * קוקוס / לייט" box over a black "מופחת שומן וקלוריות*" strip, the red
 * sat-fat label, "תכולה: 400 מ"ל".
 */
function masterChefCoconutLight() {
  const print = (L: number, R: number) => `<rect x="${L}" y="10" width="${R - L}" height="110" fill="#fbfbf8"/>
  ${greekKey(L, R, 28, 6)}
  ${palmLeaf(L - 2, 92, 26, -48)}${palmLeaf(L, 98, 22, -20, '#4fa04a')}
  <ellipse cx="42" cy="44" rx="9" ry="5.4" fill="none" stroke="#3f8f3a" stroke-width=".7"/>${T(42, 43.6, 2.6, '#3f8f3a', 'ASIA', 8, { weight: 900 })}${T(42, 46.8, 2.2, '#3f8f3a', 'FINEST', 9, { weight: 900 })}
  <path d="M54 34Q53 50 55 66H59.4Q58 50 58.6 34Z" fill="#fff" stroke="#c4c9ce" stroke-width=".5"/>
  ${coconutHalf(53, 74, 16, -18)}
  <path d="M46 70Q44 62 49 64Q50 58 54 64Q57 57 60 63Q65 60 63 68Z" fill="#fff" stroke="#c4c9ce" stroke-width=".5"/>
  <path d="M70 34H94V80H70Z" fill="#151515"/>
  <path d="M75 37.4H89V50H75Z" fill="#f0a018"/>
  <path d="M78 39.6V48M77.4 39.6V42.6M78.6 39.6V42.6M82 42Q82 39.4 82.8 39.4Q83.6 39.4 83.6 42Q83.6 43.4 82.8 43.4V48M86 39.6Q87 41 86.6 44.6H86V48" stroke="#151515" stroke-width=".8" fill="none" stroke-linecap="round"/>
  ${T(82, 60, 5.6, '#fff', 'מאסטר', 20, { weight: 800 })}${T(82, 75, 13, '#fff', 'שף', 18, { weight: 900 })}
  <path d="M64 80H${R}V92H64Z" fill="#5aa83a"/>
  ${T(80, 85.4, 4.6, '#fff', 'קרם קוקוס', 26, { weight: 900 })}${T(80, 91, 4.6, '#fff', 'לייט', 12, { weight: 900 })}
  <path d="M60 92H${R}V96.6H60Z" fill="#151515"/>${T(80, 95.6, 2.8, '#fff', 'מופחת שומן וקלוריות*', 30, { weight: 800 })}
  ${redMark(41, 102, 6.6, 'sat')}
  ${T(76, 106, 3, '#222', 'תכולה: 400 מ״ל', 22, { weight: 800 })}`;
  return oliveCan('mcc', print, 'silver');
}

/**
 * Taste of Asia "קרם קוקוס" 400 ml (photos: GS1 spin): a navy top with
 * white leaf drawings over a gold line, a light blue label, a white panel
 * with the red square "Q" mark and red "Taste of Asia", navy "קרם קוקוס /
 * COCONUT CREAM", the KF Passover circle, a "ללא גלוטן" circle, coconut
 * halves and a whole coconut, the red sat-fat label, "400 מ"ל".
 */
function tasteOfAsiaCoconut() {
  const leaf = (x: number, y: number, rot: number) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 -8Q6 -2 0 8Q-6 -2 0 -8ZM0 -7V7M0 -3L3 -5M0 0L3.4 -2M0 3L3 1M0 -3L-3 -5M0 0L-3.4 -2M0 3L-3 1" fill="none" stroke="#e6ecf6" stroke-width=".55"/></g>`;
  const print = (L: number, R: number) => `<rect x="${L}" y="10" width="${R - L}" height="110" fill="#cfe0f0"/>
  <rect x="${L}" y="10" width="${R - L}" height="35" fill="#2c4a86"/>
  ${leaf(44, 36, -10)}${leaf(64, 35, 0)}${leaf(84, 36, 10)}
  <rect x="${L}" y="45" width="${R - L}" height="2" fill="#c9a54a"/>
  <path d="${rbox(34, 50, 60, 19, 2)}" fill="#fff"/>
  <path d="${rbox(36.4, 52.4, 12, 13, 2.4)}" fill="#d8231f"/>
  <path d="${rbox(38.8, 54.6, 7.2, 6.4, 1.6)}" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M41 63H46" stroke="#fff" stroke-width="1.4"/>
  ${T(71, 57.6, 5.4, '#d8231f', 'Taste of', 24, { weight: 900 })}${T(70, 66.4, 8.6, '#d8231f', 'Asia', 30, { weight: 900 })}
  ${T(62, 77.4, 7, '#1f3a72', 'קרם קוקוס', 34, { weight: 900 })}${T(60, 84, 3.6, '#1f3a72', 'COCONUT CREAM', 32, { weight: 800 })}
  <circle cx="88" cy="76" r="3.6" fill="none" stroke="#1f3a72" stroke-width=".7"/>${T(88, 77.4, 3, '#1f3a72', 'KF', 4, { weight: 900 })}
  <circle cx="40" cy="94" r="4.6" fill="#fff" stroke="#1f3a72" stroke-width=".5"/>${T(40, 93.4, 2, '#1f3a72', 'ללא', 4.4, { weight: 800 })}${T(40, 96, 2, '#1f3a72', 'גלוטן', 6, { weight: 800 })}
  ${coconutWhole(70, 92, 7.4)}${coconutHalf(58, 98, 8.6, 12)}${coconutHalf(74, 103, 8, -8)}
  ${redMark(89, 97, 6.6, 'sat')}
  ${T(54, 110.4, 3.6, '#1f3a72', '400 מ״ל', 13, { weight: 800 })}`;
  return oliveCan('tac', print, 'silver');
}

// ---------------------------------------------------------------- margarine bricks (Blue Band "מחמאה", Mazola, Shimrit)

/** The Blue Band bow: a white ribbon across with a knot of two loops at x, y (width w). */
function blueBandBow(x: number, y: number, w: number, c = '#fff') {
  const f = (v: number) => +v.toFixed(2);
  const h = w * 0.16;
  return `<path d="M${f(x - w / 2)} ${f(y - h * 0.25)}H${f(x - h * 1.3)}M${f(x + h * 1.3)} ${f(y - h * 0.25)}H${f(x + w / 2)}M${f(x - w / 2)} ${f(y + h * 0.25)}H${f(x - h * 1.3)}M${f(x + h * 1.3)} ${f(y + h * 0.25)}H${f(x + w / 2)}" stroke="${c}" stroke-width="${f(h * 0.22)}"/>
  <path d="M${f(x - h * 1.5)} ${f(y - h)}L${f(x + h * 1.5)} ${f(y + h)}M${f(x - h * 1.5)} ${f(y + h)}L${f(x + h * 1.5)} ${f(y - h)}" stroke="${c}" stroke-width="${f(h * 0.5)}" stroke-linecap="round"/>
  <path d="M${f(x - h * 1.5)} ${f(y - h)}Q${f(x - h * 2.6)} ${f(y)} ${f(x - h * 1.5)} ${f(y + h)}M${f(x + h * 1.5)} ${f(y - h)}Q${f(x + h * 2.6)} ${f(y)} ${f(x + h * 1.5)} ${f(y + h)}" fill="none" stroke="${c}" stroke-width="${f(h * 0.3)}"/>`;
}

/** A round shortbread cookie (beige, darker rim) at x, y; `jam` = a red jam window and icing sugar. */
function cookie(x: number, y: number, r: number, jam = false) {
  const f = (v: number) => +v.toFixed(2);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#e2b36c" stroke="#b07a34" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="${f(r * 0.82)}" fill="${jam ? '#faf6ee' : '#ecc584'}"/>${jam
    ? `<circle cx="${x}" cy="${y}" r="${f(r * 0.3)}" fill="#d0202a" stroke="#8e1018" stroke-width=".4"/><circle cx="${f(x - r * 0.08)}" cy="${f(y - r * 0.1)}" r="${f(r * 0.09)}" fill="#fff" opacity=".7"/>`
    : `<circle cx="${f(x - r * 0.3)}" cy="${f(y - r * 0.2)}" r="${f(r * 0.08)}" fill="#c48a44"/><circle cx="${f(x + r * 0.25)}" cy="${f(y + r * 0.2)}" r="${f(r * 0.08)}" fill="#c48a44"/>`}`;
}

/** A cinnamon bun seen from above: a golden round with a brown spiral. */
function cinnamonBun(x: number, y: number, r: number) {
  const f = (v: number) => +v.toFixed(2);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#d99a4a" stroke="#8a5420" stroke-width=".5"/>
  <path d="M${x} ${y}m${f(r * 0.12)} 0a${f(r * 0.12)} ${f(r * 0.12)} 0 1 0 ${f(-r * 0.24)} 0a${f(r * 0.3)} ${f(r * 0.3)} 0 1 0 ${f(r * 0.5)} 0a${f(r * 0.5)} ${f(r * 0.5)} 0 1 0 ${f(-r * 0.86)} 0a${f(r * 0.72)} ${f(r * 0.72)} 0 1 0 ${f(r * 1.3)} 0" fill="none" stroke="#7a4214" stroke-width="${f(r * 0.1)}"/>`;
}

/**
 * Blue Band "מחמאה" 200 g (photos: GS1 spin): a navy top with the white bow
 * and big white "מחמאה" over "בלו·בנד", a red band with white "מרגרינה בטעם
 * חמאה / לאפיה, בישול וטיגון", three white badges, "משקל נקי 200 גרם"; on
 * the right a photo of cookies, the kashrut stamp and the red sat-fat label.
 */
function blueBandMahmaa() {
  const navy = '#1d2f63';
  const red = '#d42a2c';
  const front = `<rect x="${BX0}" y="${BYT}" width="88" height="60" fill="${navy}"/>
  <rect x="${BXf(0.64)}" y="${BYT}" width="${+(88 * 0.36).toFixed(2)}" height="60" fill="#f2e4cf"/>
  ${cookie(BXf(0.76), BYf(0.42), 6.4)}${cookie(BXf(0.93), BYf(0.32), 5.6)}${cookie(BXf(0.92), BYf(0.56), 5)}
  <rect x="${BXf(0.66)}" y="${BYf(0.05)}" width="13" height="10" rx="1.4" fill="#fff" stroke="#556" stroke-width=".4"/>${stamp(BXf(0.735), BYf(0.13), 9, 5, '#556')}
  ${blueBandBow(BXf(0.32), BYf(0.12), 22)}
  ${T(BXf(0.32), BYf(0.38), 12, '#fff', 'מחמאה', 38, { weight: 900 })}
  ${T(BXf(0.32), BYf(0.48), 3.8, '#fff', 'בלו·בנד', 14, { weight: 800 })}
  <rect x="${BX0}" y="${BYf(0.53)}" width="${+(88 * 0.64).toFixed(2)}" height="${+(60 * 0.47).toFixed(2)}" fill="${red}"/>
  ${T(BXf(0.32), BYf(0.61), 3.8, '#fff', 'מרגרינה בטעם חמאה', 36, { weight: 800 })}${T(BXf(0.32), BYf(0.68), 3.8, '#fff', 'לאפיה, בישול וטיגון', 36, { weight: 800 })}
  ${[0.12, 0.32, 0.52].map((fx, k) => `<rect x="${BXf(fx) - 7}" y="${BYf(0.72)}" width="14" height="8" rx="1.6" fill="#fff"/>${T(BXf(fx), BYf(0.79), 2, red, ['ללא כולסטרול', 'ללא חומרים משמרים', 'פחות מ-0.5% טראנס'][k], 12, { weight: 800 })}`).join('')}
  ${T(BXf(0.32), BYf(0.95), 2.8, '#fff', 'משקל נקי 200 גרם', 22, { weight: 800 })}
  ${redMark(BXf(0.84), BYf(0.8), 7.4, 'sat')}`;
  return butterBrick('bbm', { front, frontFill: navy, top: '#25386f', side: '#1a2a58', fold: '#0b1430' });
}

/**
 * Mazola "מרגרינה בטעם טבעי ללא תוספת מלח" 200 g (photos: GS1 spin): a
 * yellow box with a photo of cinnamon buns on the left, the white leaf with
 * green "Mazola", a canola flower, a brown band with yellow script "מרגרינה
 * בטעם טבעי / ללא תוספת מלח לאפיה ובישול", three green ticks (canola, omega
 * 3-6, no cholesterol), the kashrut stamps and the red sat-fat label.
 */
function mazolaMargarine() {
  const brown = '#7a4a1c';
  const green = '#2f7a2a';
  const front = `<rect x="${BX0}" y="${BYT}" width="88" height="60" fill="#f4cc1c"/>
  <rect x="${BX0}" y="${BYT}" width="${+(88 * 0.36).toFixed(2)}" height="60" fill="#c98a3a"/>
  ${cinnamonBun(BXf(0.1), BYf(0.2), 9)}${cinnamonBun(BXf(0.28), BYf(0.3), 8)}${cinnamonBun(BXf(0.18), BYf(0.52), 7)}
  <path d="M${BX0} ${BYf(0.6)}H${BXf(0.36)}V${BYB}H${BX0}Z" fill="${brown}" opacity=".88"/>
  ${T(BXf(0.18), BYf(0.71), 3.6, '#f4cc1c', 'מרגרינה בטעם', 26, { weight: 700, font: SCRIPT })}${T(BXf(0.18), BYf(0.82), 3.6, '#f4cc1c', 'טבעי ללא תוספת', 28, { weight: 700, font: SCRIPT })}${T(BXf(0.18), BYf(0.93), 3.6, '#f4cc1c', 'מלח לאפיה ובישול', 28, { weight: 700, font: SCRIPT })}
  <path d="M${BXf(0.39)} ${BYf(0.52)}Q${BXf(0.35)} ${BYf(0.12)} ${BXf(0.54)} ${BYf(0.05)}Q${BXf(0.7)} ${BYf(0.17)} ${BXf(0.68)} ${BYf(0.4)}Q${BXf(0.6)} ${BYf(0.6)} ${BXf(0.39)} ${BYf(0.52)}Z" fill="#fff" stroke="#9ab83a" stroke-width="1"/>
  ${T(BXf(0.53), BYf(0.36), 7.6, green, 'Mazola', 21, { weight: 900 })}
  ${[0.64, 0.73, 0.82].map((fy, k) => `<path d="M${BXf(0.655)} ${BYf(fy) - 1}l.9 1.1l1.8 -2.2" stroke="${green}" stroke-width=".7" fill="none"/>${T(BXf(0.64), BYf(fy), 2.3, '#3a2a0a', ['עשירה בשמן קנולה', 'מקור לאומגה 3-6', 'ללא כולסטרול'][k], 18, { weight: 800, anchor: 'start' })}`).join('')}
  ${T(BXf(0.55), BYf(0.95), 2.4, '#3a2a0a', '200 גרם', 8, { weight: 800 })}
  ${stamp(BXf(0.86), BYf(0.13), 9, 5, '#5a4a1a')}${stamp(BXf(0.86), BYf(0.28), 8, 4.4, '#5a4a1a')}
  ${redMark(BXf(0.82), BYf(0.66), 7, 'sat')}
  ${canolaSprig(BXf(0.95), BYf(0.94), 0.5, -10)}`;
  return butterBrick('mzm', { front, frontFill: '#f4cc1c', top: '#f0c419', side: '#e2b414', fold: '#7a5a08' });
}

/**
 * Shimrit "מרגרינה בטעם חמאה לאפייה ובישול" 200 g (photos: GS1 spin): red
 * foil with a white lace band and a gold strip on top, jam cookies dusted
 * with icing sugar on a white plate, the red "שמרית" logo on white, white
 * "מרגרינה בטעם חמאה / לאפייה ובישול", the green "ללא שומן מוקשה" box, a
 * "חדש!" flag and "200 גרם". No red label anywhere on this pack.
 */
function shimritMargarine() {
  const red = '#d6262a';
  const lace = Array.from({ length: 15 }, (_, k) => `<circle cx="${(BX0 + 3 + k * 6.2).toFixed(1)}" cy="${BYT + 4.6}" r="2.2" fill="#fff"/><circle cx="${(BX0 + 3 + k * 6.2).toFixed(1)}" cy="${BYT + 4.6}" r=".7" fill="#e7d9c8"/>`).join('');
  const front = `<rect x="${BX0}" y="${BYT}" width="88" height="60" fill="${red}"/>
  <rect x="${BX0}" y="${BYT}" width="88" height="5" fill="#fff"/>${lace}
  <rect x="${BX0}" y="${BYT + 7}" width="88" height="2.4" fill="#d8b45a"/>
  <path d="M${BX0} ${BYf(0.2)}H${BXf(0.4)}Q${BXf(0.46)} ${BYf(0.6)} ${BXf(0.38)} ${BYB}H${BX0}Z" fill="#f6f2ea"/>
  ${cookie(BXf(0.16), BYf(0.45), 9.6, true)}${cookie(BXf(0.26), BYf(0.8), 9, true)}
  <path d="M${BX0} ${BYf(0.18)}L${BXf(0.12)} ${BYf(0.18)}L${BXf(0.1)} ${BYf(0.3)}H${BX0}Z" fill="#c21a1e"/>${T(BXf(0.055), BYf(0.27), 2.6, '#fff', 'חדש!', 7, { weight: 900 })}
  ${T(BXf(0.7), BYf(0.4), 11, red, 'שמרית', 32, { weight: 900, font: SCRIPT }).replace('<text ', '<text stroke="#fff" stroke-width="1.8" stroke-linejoin="round" paint-order="stroke" ')}
  ${T(BXf(0.7), BYf(0.55), 4.4, '#fff', 'מרגרינה בטעם חמאה', 38, { weight: 800 })}${T(BXf(0.7), BYf(0.64), 3.6, '#fff', 'לאפייה ובישול', 22, { weight: 800 })}
  <path d="${rbox(BXf(0.56), BYf(0.72), 24, 7, 1.6)}" fill="#3a9a3a" stroke="#fff" stroke-width=".5"/>${T(BXf(0.56) + 12, BYf(0.72) + 5, 3.2, '#fff', 'ללא שומן מוקשה', 19, { weight: 800 })}
  ${T(BXf(0.93), BYf(0.96), 2.4, '#fff', '200 גרם', 8, { weight: 700 })}`;
  return butterBrick('smr', { front, frontFill: red, top: '#c92226', side: '#b81e22', fold: '#5a0a0c' });
}

// ---------------------------------------------------------------- soy drinks (1 L cartons, flat top with a cap)

const KRAFT = '#b39a78';
/** Kraft-paper flecks over the box x/y/w/h (a fixed pattern, so the drawing stays the same). */
const kraftFlecks = (x: number, y: number, w: number, h: number) =>
  `<path d="${Array.from({ length: 26 }, (_, k) => `M${(x + ((k * 37) % 97) / 97 * w).toFixed(1)} ${(y + ((k * 53) % 89) / 89 * h).toFixed(1)}h.9`).join('')}" stroke="#8f7656" stroke-width=".6" opacity=".5"/>`;

/** A drip edge: a band from y0 to y1 with drips hanging at the given [x, length] points. */
const dripBand = (x0: number, x1: number, y0: number, y1: number, drips: [number, number][], fill: string) =>
  `<path d="M${x0} ${y0}H${x1}V${y1}${drips
    .slice()
    .sort((a, b) => b[0] - a[0])
    .map(([x, l]) => `H${x + 1.8}V${y1 + l - 1.8}A1.8 1.8 0 0 1 ${x - 1.8} ${y1 + l - 1.8}V${y1}`)
    .join('')}H${x0}Z" fill="${fill}"/>`;

/**
 * Tnuva "Alternative" soy drink 1 L: kraft carton with a blue dripping top,
 * Tnuva logo, "ALTERNATIVE", "SOY DRINK" down the left side, a blue
 * "משקה סויה" box, a white arrow, the blue "I'm so fresh" heart and a blue
 * band at the bottom.
 */
function alternativeSoy() {
  const blue = '#3eb2de';
  const front = `<rect x="26" y="36" width="54" height="86" fill="${KRAFT}"/>${kraftFlecks(26, 52, 54, 58)}
    ${dripBand(26, 80, 36, 53, [[31.5, 9], [64, 6], [75, 3]], blue)}
    ${T(51, 61.6, 4.6, '#2c2119', 'תנובה', 12.6, { weight: 900 })}${tnuvaBall(60.4, 60, 2.1, KRAFT)}
    ${T(53, 70, 8.2, '#2c2119', 'ALTERNATIVE', 46, { weight: 900, font: NARROW })}
    <text transform="translate(30.4 74) rotate(90)" font-size="11.4" fill="#eee8de" font-weight="900" font-family="${NARROW.replace(/"/g, '')}" textLength="36" lengthAdjust="spacingAndGlyphs">SOY DRINK</text>
    <rect x="49" y="75" width="25" height="15" fill="${blue}"/>${T(61.5, 81.6, 5.2, '#fff', 'משקה', 16, { weight: 800 })}${T(61.5, 87.8, 5.2, '#fff', 'סויה', 12, { weight: 800 })}
    <path d="M52 96L56 92.6V94.8H68V97.2H56V99.4Z" fill="#f4f1ea"/>
    <path d="M61.5 111.2Q51.6 104.4 54 100.4Q56.6 97.2 61.5 100.8Q66.4 97.2 69 100.4Q71.4 104.4 61.5 111.2Z" fill="${blue}"/>
    ${T(61.5, 103.6, 2.6, '#fff', 'I’m so', 8, { weight: 700 })}${T(61.5, 106.6, 2.6, '#fff', 'fresh', 7.4, { weight: 700 })}
    <rect x="26" y="112" width="54" height="10" fill="${blue}"/>
    ${T(53, 116.2, 2.6, '#fff', 'משקה סויה בתוספת סידן', 34, { weight: 700 })}${T(53, 120, 2.6, '#fff', 'וויטמינים, מפוסטר | 1 ליטר', 40, { weight: 700 })}`;
  const side = `<rect x="80" y="36" width="20" height="86" fill="${KRAFT}"/>${dripBand(80, 100, 36, 53, [[86, 5], [95, 8]], blue)}${sidePrint([84, 87, 90, 93, 96], 62, 112, '#3b2c20')}`;
  return carton({ b: LITRE, front, side, frontFill: KRAFT, sideFill: KRAFT, topFill: blue });
}

/**
 * Tnuva "Alternative SIMPLE" soy drink 1 L: kraft carton, silver top, green
 * "חדש!" circle, Tnuva logo, "ALTERNATIVE", big chalk "SIMPLE", green
 * "משקה סויה ללא סוכרים" box, outlined "רכיבים: מים, פולי סויה, מלח", a
 * chalk soy pod, green band "משקה סויה 1 ליטר".
 */
function alternativeSimpleSoy() {
  const green = '#55a66f';
  const chalk = '#f1ece3';
  const front = `<rect x="26" y="36" width="54" height="86" fill="${KRAFT}"/>${kraftFlecks(26, 40, 54, 68)}
    <rect x="26" y="36" width="54" height="4" fill="#c7c9cb"/>
    <circle cx="71" cy="51" r="6.2" fill="${green}"/>${T(71, 52.6, 3.6, '#fff', 'חדש!', 8.4, { weight: 900 })}
    ${T(50, 58.6, 4.4, '#2c2119', 'תנובה', 12, { weight: 900 })}${tnuvaBall(59, 57, 2, KRAFT)}
    ${T(53, 66.4, 7.4, '#2c2119', 'ALTERNATIVE', 44, { weight: 900, font: NARROW })}
    ${T(53, 79, 13, '#e4ded4', 'SIMPLE', 42, { weight: 900, font: NARROW })}
    <rect x="31" y="81.6" width="44" height="4.6" fill="${green}"/>${T(53, 85, 3.4, '#fff', 'משקה סויה ללא סוכרים', 38, { weight: 800 })}
    <rect x="31" y="87.6" width="44" height="4.6" fill="none" stroke="#2c2119" stroke-width=".5"/>${T(53, 91, 3, '#2c2119', 'רכיבים: מים, פולי סויה, מלח', 40, { weight: 700 })}
    <path d="M31 107.6Q42 110.6 53 106Q64 101.4 71 95.2Q63 98.4 52.6 100.2Q40.6 102.2 31 107.6Z" fill="#a88d69" stroke="${chalk}" stroke-width=".9" stroke-linejoin="round"/>
    <g fill="none" stroke="${chalk}" stroke-width=".8"><circle cx="41" cy="104.6" r="2.5"/><circle cx="49" cy="103.2" r="2.6"/><circle cx="57" cy="101" r="2.5"/><path d="M68.6 96.4L71 93.6M66.4 95Q68 93 72.6 93.6Q70.6 97.4 66.4 95ZM71 94Q74.6 92.6 77 95.4Q73.6 97.6 71 94Z"/></g>
    <rect x="26" y="110" width="54" height="12" fill="${green}"/>
    ${T(53, 115.4, 4.6, '#e6f1e7', 'משקה סויה', 22, { weight: 700 })}${T(53, 120.6, 4.6, '#e6f1e7', '1 ליטר', 13, { weight: 700 })}`;
  const side = `<rect x="80" y="36" width="20" height="86" fill="${green}"/><rect x="80" y="36" width="20" height="4" fill="#c7c9cb"/>${sidePrint([84, 87, 90, 93, 96], 54, 112, '#1f3b27')}`;
  return carton({ b: LITRE, front, side, frontFill: KRAFT, sideFill: green, topFill: '#c7c9cb' });
}

/**
 * Alpro "Barista" soy drink 1 L: white carton with a green dripping top,
 * "להקצפה מושלמת", the blue "alpro" name with a green leaf, black
 * "BARISTA", green "סויה", a latte seen from above among soy beans on pale
 * green patches, black "1 ליטר" tag.
 */
function alproBaristaSoy() {
  const green = '#8bc540';
  const front = `<rect x="26" y="36" width="54" height="86" fill="#fbfcf7"/>
    <path d="M26 92Q36 86 44 92T62 90T80 88V122H26Z" fill="#d6ebbb"/><path d="M26 104Q34 98 42 104T60 106T80 100V122H26Z" fill="#b6da86" opacity=".8"/>
    ${dripBand(26, 80, 36, 46, [[30, 4], [41, 2.4], [58, 5], [72, 3]], green)}
    ${T(53, 53.4, 3.2, '#2a2a2a', 'להקצפה מושלמת', 22, { weight: 800 })}
    ${T(53, 66, 11.4, '#21408e', 'alpro', 32, { weight: 900 })}<path d="M41.6 56.2Q44.6 52.4 48.6 54Q46 57.6 41.6 56.2Z" fill="#5aae37"/>
    ${T(53, 75.6, 7, '#1c1c1c', 'BARISTA', 28, { weight: 900, font: NARROW })}<path d="M39 77.4H67" stroke="#1c1c1c" stroke-width=".6"/>
    ${T(53, 84.6, 7, '#5ea52c', 'סויה', 15, { weight: 900 })}
    <g fill="#ecdcaa" stroke="#b49a5c" stroke-width=".6"><ellipse cx="35.4" cy="89.4" rx="3.6" ry="2.6" transform="rotate(-20 35.4 89.4)"/><ellipse cx="71" cy="90.4" rx="3.6" ry="2.6" transform="rotate(25 71 90.4)"/><ellipse cx="33.4" cy="104" rx="3.4" ry="2.5"/></g>
    <path d="M61.6 107.6L65.6 111.2" stroke="#2f2f2f" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="53" cy="99" r="12.6" fill="#2f2f2f"/><circle cx="53" cy="99" r="11" fill="#f3f2ee"/><circle cx="53" cy="99" r="9.4" fill="#c6894b"/>
    <path d="M53 94.2Q47.6 95 47.4 99.6Q49 104.4 53 106Q57 104.4 58.6 99.6Q58.4 95 53 94.2Z" fill="#f6eadb"/><path d="M53 106V108" stroke="#f6eadb" stroke-width="1"/>
    <path d="M49.2 97.6Q53 99.2 56.8 97.6M48.6 100.6Q53 102.4 57.4 100.6M49.8 103.4Q53 104.8 56.2 103.4" fill="none" stroke="#c6894b" stroke-width=".8"/>
    <rect x="31" y="112.4" width="12" height="4.6" rx=".8" fill="#1c1c1c"/>${T(37, 116, 3.2, '#fff', '1 ליטר', 9, { weight: 800 })}`;
  const side = `<rect x="80" y="36" width="20" height="86" fill="#fbfcf7"/>${dripBand(80, 100, 36, 46, [[85, 3], [95, 5]], green)}${sidePrint([84, 87, 90, 93, 96], 54, 112, '#3a5a26')}`;
  return carton({ b: LITRE, front, side, frontFill: '#fbfcf7', sideFill: '#f2f5ec', topFill: green });
}

// ---------------------------------------------------------------- parmesan

/**
 * Euro "Parmigiano Reggiano" 150 g: a vacuum pack that narrows to the bottom, on a blue-grey tray.
 * Navy top with the two red labels (sat fat, sodium), a white chalet line, white "Euro" over a white
 * "מחלבות אירופה" bar, the Italian flag and the gold-edged "PARMIGIANO REGGIANO" badge; the cheese
 * through the clear middle with the navy "פרמג׳אנו רג׳אנו" title on white; the black bottom with the
 * red-yellow DOP seal, the round cheese emblem, gold "PARMIGIANO REGGIANO" and "תכולה: 150 גרם".
 */
function euroParmigiano() {
  const d = 'M39 14Q39 8 45 8H83Q89 8 89 14L82 115Q81.6 120 77 120H51Q46.4 120 46 115Z';
  const gold = '#d4b25a';
  return `<defs><clipPath id="epr"><path d="${d}"/></clipPath>${shade('eprh', 0.1, 0.22)}</defs>
  <path d="M44 12Q44 6 50 6H88Q94 6 94 12L87 117Q86.6 122 82 122H56Z" fill="#7d8fa8" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <g clip-path="url(#epr)">
    <rect x="30" y="0" width="70" height="130" fill="#ead69c"/>
    <path d="M40 50L60 44L88 52M44 66L70 58" stroke="#f7ecc6" stroke-width="2.4" opacity=".7"/>
    <path d="M30 0H100V49L30 42Z" fill="#1c2c6a"/>
    ${redMark(46.4, 16.4, 4.6, 'sat')}${redMark(46.4, 26.4, 4.6, 'sodium')}
    <path d="M58 22L64 17.6L70 22M60 22V25H68V22M62.4 25V23.2H64.6V25M71 25L76 21.6L80 25" fill="none" stroke="#fff" stroke-width=".6"/>
    ${T(67, 32.4, 7.4, '#fff', 'Euro', 19, { weight: 900 })}
    <rect x="53.6" y="34.2" width="27" height="3.6" rx=".6" fill="#fff"/>${T(67.1, 36.9, 2.6, '#1c2c6a', 'מחלבות אירופה', 18, { weight: 800 })}
    <rect x="43" y="40" width="1.6" height="3" fill="#2f9a47"/><rect x="44.6" y="40" width="1.6" height="3" fill="#fff"/><rect x="46.2" y="40" width="1.6" height="3" fill="#d6262a"/>
    <rect x="52.6" y="39" width="27" height="7.4" rx="1" fill="#141414" stroke="${gold}" stroke-width=".6"/>
    ${T(66.1, 42.3, 2.8, '#e9c96c', 'PARMIGIANO', 21, { weight: 800 })}${T(66.1, 45.4, 2.8, '#e9c96c', 'REGGIANO', 17, { weight: 800 })}
    <path d="M30 52L100 54V63L30 61Z" fill="#f8f8f6"/>
    ${T(64.6, 57.6, 5.2, '#1c2c6a', 'פרמג׳אנו רג׳אנו', 38, { weight: 900 })}${T(64.6, 61.6, 3, '#4a4a4a', 'גבינה קשה 30% שומן', 25, { weight: 700 })}
    <path d="M30 66L100 73V130H30Z" fill="#141414"/>
    <circle cx="48.4" cy="80" r="3.6" fill="#c8281e" stroke="#f2c230" stroke-width=".9"/><circle cx="48.4" cy="80" r="1.4" fill="#f2c230"/>
    <path d="M54 79.4H78M54 81.6H74" stroke="#8a8a8a" stroke-width=".5" stroke-dasharray="1.2 .5"/>
    <circle cx="64" cy="95" r="6.4" fill="#222" stroke="${gold}" stroke-width=".5"/>
    <ellipse cx="62.6" cy="96" rx="3.8" ry="2.4" fill="#d9b25a"/><path d="M63.6 93.4L68.4 95.6L64.6 98.2Z" fill="#f1d68a" stroke="#a98634" stroke-width=".3"/>
    ${T(64, 106.4, 3.6, gold, 'PARMIGIANO', 22, { weight: 900 })}${T(64, 110.2, 3.6, gold, 'REGGIANO', 18, { weight: 900 })}
    ${T(64, 116.2, 2.6, '#fff', 'תכולה: 150 גרם', 17, { weight: 700 })}
    <path d="M34 4L56 60M72 2L96 40" stroke="#fff" stroke-width="1.4" opacity=".16"/>
  </g>
  <path d="${d}" fill="url(#eprh)"/>
  <path d="${d}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

/**
 * Zanelli "פרמז׳נו" 200 g: a cheese wedge (point up) in clear vacuum film, the blue "Zanelli" tag at
 * the top, a teal label down the wedge with the white title turned sideways, the white "200 גרם" box,
 * the two red labels (sat fat, sodium), tiny print, the barcode and the Italian flag.
 */
function zanelliParmesano() {
  const wedge = 'M57 16H81L91 116H37Z';
  const label = 'M58.6 30H80.2L87.6 104H42.4Z';
  return `<defs><clipPath id="zpw"><path d="${wedge}"/></clipPath>${shade('zph', 0.08, 0.18)}</defs>
  <path d="M54 12H84L96 120H32Z" fill="#f2f4f6" opacity=".8" stroke="#c9ced3" stroke-width="1"/>
  <path d="${wedge}" fill="#efe0b2"/>
  <g clip-path="url(#zpw)">
    <rect x="30" y="111" width="70" height="6" fill="#d8b866"/>
    <path d="${label}" fill="#2b8ea2" stroke="#2b8ea2" stroke-width="3" stroke-linejoin="round"/>
    <g transform="rotate(-90 64 70)">
      <rect x="83.4" y="62.4" width="10" height="10.4" rx="2" fill="#fff"/>${T(88.4, 66.4, 2.4, '#2b8ea2', 'תכולה:', 6.8, { weight: 800 })}${T(88.4, 70.8, 3.8, '#2b8ea2', '200', 7.2, { weight: 900 })}
      ${T(64, 68, 9, '#fff', 'פרמז׳נו', 30, { weight: 900 })}
      ${T(64, 72.6, 2.4, '#fff', 'רכיבים: חלב פרה מפוסטר,', 26, { weight: 700 })}${T(64, 75.6, 2.4, '#fff', 'שמן זית 8%, מלח, מקריש.', 24, { weight: 700 })}
      <rect x="36" y="63" width="9" height="14" fill="#e4eef2"/><path d="M37.2 65H43.8M37.2 67H43.8M37.2 69H43.8M37.2 71H43.8M37.2 73H43.8M37.2 75H43.8" stroke="#2b8ea2" stroke-width=".5"/>
    </g>
    ${redMark(70, 52, 4.8, 'sat')}${redMark(70, 62.4, 4.8, 'sodium')}
    <rect x="50" y="92" width="26" height="8" fill="#fff"/><path d="M52 93V98.6M53.2 93V98.6M55 93V98.6M56.4 93V98.6M58.6 93V98.6M60 93V98.6M62.2 93V98.6M64 93V98.6M65.6 93V98.6M67.8 93V98.6M69 93V98.6M71.4 93V98.6M73 93V98.6" stroke="#222" stroke-width=".7"/>
    <rect x="46" y="84" width="2" height="4" fill="#2f9a47"/><rect x="48" y="84" width="2" height="4" fill="#fff"/><rect x="50" y="84" width="2" height="4" fill="#d6262a"/>
  </g>
  <path d="${wedge}" fill="url(#zph)"/>
  <path d="${wedge}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M55 8.6L80 6.6L81.4 17.4L56.4 19.4Z" fill="#1f6db5" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M78.6 6.8L81 6.6L81.6 12Z" fill="#7ac143"/>
  ${T(68.2, 16, 7, '#fff', 'Zanelli', 22, { weight: 900 }).replace('<text ', '<text transform="rotate(-4.6 68 13)" font-style="italic" ')}`;
}

/**
 * Tnuva "השף הלבן" Geva parmesan flakes 100 g: a black pillow bag with a teal top, white "תנובה" logo,
 * the white outlined "השף הלבן" box, teal "פתיתי גבע פרמזן", white "גבינה קשה מחלב בקר, מגוררת, 23%
 * שומן", a parmesan chunk and a dark bowl of flakes, two teal icons and the two red labels.
 */
function tnuvaGevaParmesan() {
  const teal = '#35b1c1';
  const flakes = [[44, 46], [47, 50], [42.6, 53], [46, 56], [49.4, 47.4], [44.6, 59.4], [48, 61]]
    .map(([x, y], k) => `<rect x="${x}" y="${y}" width="1.6" height=".7" fill="#f3efe2" transform="rotate(${k * 37} ${x} ${y})"/>`).join('');
  const print = `<rect x="18" y="10" width="92" height="112" fill="#1b1c1e"/>
  <path d="M18 10H110V30Q64 33 18 30Z" fill="${teal}"/>
  ${T(31, 42.4, 4.6, '#fff', 'תנובה', 13, { weight: 900 })}${tnuvaBall(40.4, 40.8, 2.2, '#1b1c1e')}
  <rect x="87.6" y="34.4" width="14.4" height="13" fill="none" stroke="#fff" stroke-width=".7"/>${T(94.8, 40.2, 4.4, '#fff', 'השף', 9, { weight: 800 })}${T(94.8, 45.6, 4.4, '#fff', 'הלבן', 10, { weight: 800 })}
  ${T(85, 60, 7, teal, 'פתיתי גבע', 30, { weight: 800 })}${T(88.4, 68.4, 7, teal, 'פרמזן', 21, { weight: 800 })}
  ${T(84, 76, 3, '#fff', 'גבינה קשה מחלב בקר,', 27, { weight: 700 })}${T(85.4, 80, 3, '#fff', 'מגוררת, 23% שומן', 22, { weight: 700 })}${T(91, 84.4, 2.6, '#d9d9d9', '100 גרם', 10, { weight: 700 })}
  ${flakes}
  <ellipse cx="47" cy="66" rx="10.6" ry="3.8" fill="#3a3b3e"/><ellipse cx="47" cy="65" rx="8" ry="2.4" fill="#f0e9d2"/>
  <path d="M23.6 81Q27 70 37 67.4Q45 68 53 71.6Q57.6 82 55.4 94Q43 100.4 28.6 97.6Q22 90.6 23.6 81Z" fill="#e8d39a"/>
  <path d="M23.6 81Q27 70 37 67.4Q45 68 53 71.6L51 75Q44 71.6 37.6 71.4Q29.6 74 25.6 82.6Z" fill="#c29a55"/>
  <path d="M33 80Q36 86 33.4 93M43 77Q47.6 84 45 92M50 80Q52 86 51 90" stroke="#f6ebc6" stroke-width="1.3" fill="none"/>
  <path d="M28 86Q31 84 30 90M38 88L40 94" stroke="#c9ad6c" stroke-width=".7" fill="none"/>
  <rect x="24" y="100" width="7" height="8" fill="none" stroke="${teal}" stroke-width=".6"/><rect x="33" y="100" width="7" height="8" fill="none" stroke="${teal}" stroke-width=".6"/>
  <path d="M25.6 106V104.6M27.4 106V103.4M29.2 106V102.2" stroke="#fff" stroke-width=".7"/><circle cx="35" cy="104" r=".6" fill="#fff"/><circle cx="37" cy="103" r=".6" fill="#fff"/><circle cx="38" cy="105" r=".6" fill="#fff"/>
  ${redMark(80, 103, 7.4, 'sodium')}${redMark(97, 103, 7.4, 'sat')}`;
  return sealedBag('tgp', { x0: 18, x1: 110, top: 14, bot: 118, waist: 3, seam: '#2a2b2e', fill: '#1b1c1e', print });
}

// ---------------------------------------------------------------- puff pastry (frozen 1 kg)

/** A golden puff-pastry triangle (borekas) at x, y, size r, turned by a degrees; sesame on top when `sesame`. */
const pastryTri = (x: number, y: number, r: number, a: number, sesame = true) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${r / 10})"><path d="M-10 6Q-9 -2 0 -9Q9 -2 10 6Q0 9 -10 6Z" fill="#d9a04c" stroke="#9a6326" stroke-width="1"/>
  <path d="M-7 4Q0 6 7 4M-5 1Q0 2.4 5 1" stroke="#f0c77c" stroke-width="1.2" fill="none"/>${
    sesame ? '<path d="M-3 -3h1.4M1 -4.6h1.4M2.6 -1h1.4M-1.6 .2h1.4M-5 1.6h1.4" stroke="#fbf1d8" stroke-width="1"/>' : ''
  }</g>`;

/**
 * Yinon "בצק עלים מרודד" 1 kg: a tall orange roll bag with crimped ends: the navy "ינון" oval with a
 * yellow edge, "כשר פרווה", the hand-written "בצק עלים מרודד", blue lines, a photo panel (folded
 * dough sheets, a spinach pastry and a strawberry tart), the vegan heart, the red sat-fat label and
 * "תכולה: 1 ק״ג".
 */
function yinonPuff() {
  const print = `<rect x="38" y="4" width="52" height="122" fill="#f6a12a"/>
  <path d="M38 4H90V30Q64 26 38 30Z" fill="#fbc04a" opacity=".7"/>
  <ellipse cx="64" cy="22" rx="17" ry="6.4" fill="#f7d44a" transform="rotate(-8 64 22)"/><ellipse cx="64" cy="22" rx="15" ry="5" fill="#1f3a93" transform="rotate(-8 64 22)"/>
  ${T(64, 25, 7, '#f7d44a', 'ינון', 14, { weight: 900 })}
  ${T(76, 32.4, 2.2, '#5a3510', 'כשר פרווה', 9, { weight: 800 })}
  ${T(64, 41.4, 6.4, '#8a3d10', 'בצק עלים מרודד', 46, { weight: 700, font: SCRIPT })}
  <rect x="38" y="45" width="52" height="2" fill="#2b4aa6"/>
  <rect x="38" y="47" width="52" height="64" fill="#f6dfaa"/>
  <path d="M42 62Q52 56 64 60Q58 66 44 68Z" fill="#efd08a" stroke="#c99a4c" stroke-width=".7"/><path d="M46 64Q56 60 66 63Q60 69 48 70Z" fill="#f3dca0" stroke="#c99a4c" stroke-width=".7"/>
  <path d="M63 70L78 66L82 80L67 84Z" fill="#d9a04c" stroke="#9a6326" stroke-width=".8"/><path d="M67 73L77 70.4M68 77L79 74M69 81L80 78" stroke="#4f7a2c" stroke-width="1.4"/>
  <path d="M44 76Q50 72 58 76L57 84Q50 86 45 84Z" fill="#d9a04c" stroke="#9a6326" stroke-width=".8"/><path d="M48 73L50 70L52 73M50 70V68" stroke="#3f8a2c" stroke-width="1" fill="none"/>
  <path d="M44 96Q56 90 68 96V106Q56 110 44 106Z" fill="#e7b25c" stroke="#9a6326" stroke-width=".8"/><path d="M45 100Q56 96 67 100M45 103Q56 99.6 67 103" stroke="#f6d48c" stroke-width=".8" fill="none"/>
  <path d="M50 93Q51 86 56 87Q61 88 59 94Q55 97 50 93Z" fill="#d8262b"/><path d="M53 87L55 84.6L57 87" stroke="#3f8a2c" stroke-width="1" fill="none"/><path d="M52.6 90h.6M56 91h.6M54 93h.6" stroke="#fbe9a8" stroke-width=".7"/>
  <path d="M84.6 56.6Q80.6 53.6 81.6 51.6Q82.8 50.2 84.6 51.8Q86.4 50.2 87.6 51.6Q88.6 53.6 84.6 56.6Z" fill="#d8262b"/>
  ${redMark(83.4, 104, 5.2, 'sat')}
  <rect x="38" y="111" width="52" height="2" fill="#2b4aa6"/>
  ${T(62, 117.6, 3.4, '#fff', 'תכולה: 1 ק״ג', 18, { weight: 800 })}`;
  return sealedBag('yip', { x0: 40, x1: 88, top: 6, bot: 124, waist: 2, seam: '#f08c1c', fill: '#f6a12a', print });
}

/**
 * Maadanot "בצק עלים מרודד" 1 kg: a flat pillow pack lying down, crimped at both ends: pastries on
 * baking paper on the left with the red sat-fat label, the brown "בצק עלים מרודד" box with three small
 * icons, the yellow right part with the red "מעדנות" logo and "1 ק״ג | מוקפא".
 */
function maadanotPuff() {
  const d = 'M14 44H114Q112.6 64 114 84H14Q15.4 64 14 44Z';
  const zig = (x: number) => {
    let p = `M${x} 44`;
    for (let y = 44, k = 0; y < 84; y += 2, k++) p += `L${x + (k % 2 ? 0 : -2.6)} ${y + 2}`;
    return p;
  };
  return `<defs><clipPath id="mdp"><path d="${d}"/></clipPath>${shade('mdph', 0.06, 0.1)}<linearGradient id="mdpv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>
  <path d="${zig(14)}L14 84L18 84L18 44Z" fill="#d9d4cb" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
  <path d="${zig(116.6)}L116.6 84L112 84L112 44Z" fill="#f2c230" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
  <g clip-path="url(#mdp)">
    <rect x="10" y="40" width="110" height="50" fill="#ebe6de"/>
    <path d="M20 50L44 46L52 58L30 62Z" fill="#f6f3ee" opacity=".8"/><path d="M30 70L58 66L62 82L34 84Z" fill="#f6f3ee" opacity=".6"/>
    ${pastryTri(28, 54, 7, -30)}${pastryTri(44, 52, 6.4, 20, false)}${pastryTri(52, 76, 7.6, -10)}${pastryTri(22, 74, 5.6, 40, false)}
    <rect x="70" y="40" width="50" height="50" fill="#f2c230"/>
    <rect x="52" y="49" width="26" height="25" fill="#7a5132"/><rect x="53.4" y="50.4" width="23.2" height="22.2" fill="none" stroke="#c9ab86" stroke-width=".5"/>
    ${T(65, 57.2, 4.8, '#f6ead8', 'בצק עלים', 18, { weight: 800 })}${T(65, 63, 4.8, '#f6ead8', 'מרודד', 13, { weight: 800 })}
    ${T(65, 66.4, 1.7, '#f6ead8', '*למגוון מאפים מלוחים ומתוקים', 20, { weight: 700 })}
    <path d="M55 67.6H61V71.6H55ZM62 67.6H68V71.6H62ZM69 67.6H75V71.6H69Z" fill="none" stroke="#f6ead8" stroke-width=".4"/>
    <path d="M58 70.8L58 69L60 70.8ZM63 70.4H67M71 71L72 68.4L73 71" fill="none" stroke="#f6ead8" stroke-width=".4"/>
    <path d="M84 49.6L106 48L105 57.6L83 59Z" fill="#d6262a"/>${T(94.4, 56.2, 6, '#fff', 'מעדנות', 20, { weight: 900 }).replace('<text ', '<text transform="rotate(-4 94 54)" ')}
    <ellipse cx="94.6" cy="61" rx="8" ry="2.2" fill="#1c1c1c"/>${T(94.6, 62, 2, '#fff', 'מוגש בחום', 11, { weight: 700 })}
    ${T(94.6, 68.6, 2.6, '#3a2a1a', '1 ק״ג | מוקפא', 15, { weight: 800 })}
    <circle cx="91" cy="76.4" r="3" fill="none" stroke="#3a2a1a" stroke-width=".4"/><circle cx="100" cy="76.4" r="3" fill="none" stroke="#3a2a1a" stroke-width=".4"/>
    ${redMark(40, 68, 5.6, 'sat')}
  </g>
  <path d="${d}" fill="url(#mdpv)"/>
  <path d="${d}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
}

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
  'alarz-tahini': alArzTahini,
  'harbracha-tahini': harBrachaTahini,
  'achva-tahini': achvaTahini,
  'baraka-tahini-whole': barakaTahini,
  'shufersal-tahini': shufersalTahini,
  'yadmordechai-silan': yadMordechaiSilan,
  'kaliatgat-silan': kaliatGatSilan,
  'tzabar-hummus': tzabarHummus,
  'shamir-hummus': shamirHummus,
  'skippy-pb': skippyPb,
  'bd-pb': bdPb,
  'tavor-pb': tavorPb,
  'shufersal-pb': shufersalPb,
  'telma-cornflakes': telmaCornflakes,
  'kelloggs-cornflakes': kelloggsCornflakes,
  'ramilevy-cornflakes': ramiLevyCornflakes,
  'eichut-pita': eichutPita,
  'bernoli-pita': bernoliPita,
  'dagan-flour': daganFlour,
  'sugat-flour': sugatFlour,
  'rama-labneh': ramaLabneh,
  'jacobs-labneh': jacobsLabneh,
  'starkist-tuna': starkistTuna,
  'viliger-tuna': viligerTuna,
  'filtuna-tuna': filtunaCan,
  'ramilevy-tuna': ramiLevyTuna,
  'duet-bread-ww': duetBread,
  'lachmenu-bread-ww': lachmenuBread,
  'jahshan-olive-oil': jahshanOil,
  'ybarra-olive-oil': ybarraOil,
  'taaman-olive-oil': taamanOil,
  'shufersal-olive-oil': shufersalOil,
  'neria-olive-oil': neriaOil,
  'sugat-rice': sugatRice,
  'daawat-rice': daawatRice,
  'sunwhite-rice': sunwhiteRice,
  'shkedia-rice': shkediaRice,
  'osem-pasta': osemPasta,
  'barilla-pasta': barillaPasta,
  'molisana-pasta': molisanaPasta,
  'prinir-crushed': priNirCrushed,
  'motola-olives': motolaOlives,
  'beithashita-olives': beitHashitaOlives,
  'prinir-olives': priNirOlives,
  'milomor-canola': milomorCanola,
  'etzhazait-canola': etzHazaitCanola,
  'willifood-canola': williFoodCanola,
  'reine-mustard': reineMustard,
  'maille-mustard': mailleMustard,
  'hellmanns-mustard': hellmannsMustard,
  'hellmanns-mayo-light': hellmannsMayoLight,
  'masterchef-mayo-light': masterChefMayoLight,
  'osem-breadcrumbs': osemBreadcrumbs,
  'sugat-breadcrumbs': sugatBreadcrumbs,
  'masterchef-breadcrumbs': masterChefBreadcrumbs,
  'mutti-crushed': muttiCrushed,
  'mazon-couscous-ww': mazonCouscous,
  'sugat-couscous-ww': sugatCouscous,
  'tnuva-butter': tnuvaButter,
  'euro-butter': euroButter,
  'valio-butter': valioButter,
  'hanamal-quinoa': haNamalQuinoa,
  'sugat-quinoa': sugatQuinoa,
  'masterchef-coconut': masterChefCoconut,
  'tasteofasia-coconut': tasteOfAsiaCoconut,
  'masterchef-coconut-light': masterChefCoconutLight,
  'blueband-mahmaa': blueBandMahmaa,
  'mazola-margarine': mazolaMargarine,
  'shimrit-margarine': shimritMargarine,
  'alternative-soy': alternativeSoy,
  'alternative-simple-soy': alternativeSimpleSoy,
  'alpro-barista-soy': alproBaristaSoy,
  'euro-parmigiano': euroParmigiano,
  'zanelli-parmesano': zanelliParmesano,
  'tnuva-geva-parmesan': tnuvaGevaParmesan,
  'yinon-puff': yinonPuff,
  'maadanot-puff': maadanotPuff,
};

/** True when the product has its own drawing. */
export const hasProductPic = (id: string) => Object.prototype.hasOwnProperty.call(PICS, id);

/** The drawing (SVG body for VIEW), or '' when there is none. */
export function productPic(id: string): string {
  return hasProductPic(id) ? PICS[id]() : '';
}

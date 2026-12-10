// Contact sheet of the brand product drawings (src/data/productPics.ts), to
// check each one against its real pack photo while drawing.
// Usage: node qa/product-sheet.cjs [height] [out.png]
//        PHOTOS=<dir> ...   (dir/<barcode>/front.jpg is shown next to the drawing)
//        DARK=1 ...         (dark page)  SMALL=1 (also the 44 px list size)
//        ONLY=id,id ...     (only these products; a prefix like "emek-" works)
// Writes qa/shots/product-sheet.png by default. A red dashed box = a product
// without its own drawing (every product needs one; the test checks it too).
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'product-sheet-'));
const bundle = (src, out) => execSync(`npx esbuild ${src} --bundle --format=cjs --platform=node --outfile=${path.join(TMP, out)} --log-level=warning`, { cwd: ROOT });
bundle('src/data/productPics.ts', 'pics.cjs');
bundle('src/data/products.ts', 'products.cjs');
const { productPic, hasProductPic, VIEW } = require(path.join(TMP, 'pics.cjs'));
const { PRODUCTS } = require(path.join(TMP, 'products.cjs'));
const size = +(process.argv[2] ?? 220);
const out = process.argv[3] ?? path.join(__dirname, 'shots', 'product-sheet.png');
const dark = process.env.DARK === '1';
const photos = process.env.PHOTOS;
const small = process.env.SMALL === '1';
const [vx, vy, vw, vh] = VIEW.split(' ').map(Number);
const pad = 8;
const box = `${vx - pad} ${vy - pad} ${vw + 2 * pad} ${vh + 2 * pad}`;
const w = Math.round((size * (vw + 2 * pad)) / (vh + 2 * pad));
// Same sticker edge as #bloom-sticker (src/ui/Stickers.tsx).
const filter = `<svg width="0" height="0" style="position:absolute"><defs><filter id="bloom-sticker" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="grow"/><feFlood flood-color="#fffdf9"/><feComposite in2="grow" operator="in" result="border"/><feGaussianBlur in="grow" stdDeviation="1.6" result="blur"/><feOffset in="blur" dx="0" dy="1.6" result="off"/><feFlood flood-color="#6b4f43" flood-opacity="0.28"/><feComposite in2="off" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="border"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs></svg>`;
// Each drawing is its own <img> in the app (ids / gradients would clash on one page), so here too.
const img = (id, h) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${Math.round((h * (vw + 2 * pad)) / (vh + 2 * pad))}" height="${h}">${filter.replace(/<svg[^>]*>|<\/svg>/g, '')}<g filter="url(#bloom-sticker)">${productPic(id)}</g></svg>`;
  return `<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}" height="${h}">`;
};
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const list = only ? PRODUCTS.filter((p) => only.some((o) => p.id.startsWith(o))) : PRODUCTS;
const cells = list.map((p) => {
  const photo = photos && fs.existsSync(path.join(photos, p.code, 'front.jpg')) ? `<img class="ph" src="file://${path.join(photos, p.code, 'front.jpg')}" style="max-height:${size}px;max-width:${w + 40}px">` : '';
  return `<div class="c${hasProductPic(p.id) ? '' : ' gen'}"><div class="r">${photo}${img(p.id, size)}${small ? img(p.id, 44) : ''}</div><b>${p.id}</b></div>`;
}).join('');
const cols = photos ? 3 : 5;
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:${dark ? '#24212a' : '#f6f1ec'};font:12px system-ui;color:${dark ? '#eee' : '#333'}}.g{display:grid;grid-template-columns:repeat(${cols},auto);gap:8px;justify-content:start}.c{display:flex;flex-direction:column;align-items:center;padding:8px;border-radius:12px;background:${dark ? '#2f2b36' : '#efe8e1'}}.r{display:flex;gap:8px;align-items:center}.gen{outline:2px dashed #c00}b{font-weight:600;margin-top:4px}.ph{border-radius:6px}</style><div class="g">${cells}</div>`;
fs.writeFileSync(path.join(TMP, 'sheet.html'), html);
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: cols * ((photos ? 2 : 1) * (w + 40) + 30) + 30, height: 600 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(TMP, 'sheet.html'));
  await p.waitForTimeout(200);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('product-sheet:', list.length, 'products ->', out);
})();

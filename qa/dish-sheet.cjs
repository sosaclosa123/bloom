// Contact sheet of the Kitchen dish pictures (src/data/dishPics.ts), to look
// at many drawings at once while drawing new ones.
// Usage: node qa/dish-sheet.cjs [from] [to] [height] [out.png]
//        PICK=3,17,40 node qa/dish-sheet.cjs 0 0 190      (only these, big)
//        DARK=1 ...                                         (dark page)
// Writes qa/shots/dish-sheet.png by default. A red dashed box = a recipe that
// still uses a generic picture (every built-in recipe needs its own).
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'dish-sheet-'));
const bundle = (src, out) => execSync(`npx esbuild ${src} --bundle --format=cjs --platform=node --outfile=${path.join(TMP, out)} --log-level=warning`, { cwd: ROOT });
bundle('src/data/dishPics.ts', 'pics.cjs');
bundle('src/data/recipes.ts', 'recipes.cjs');
bundle('src/data/ingredients.ts', 'ing.cjs');
const { dishPic, hasPic } = require(path.join(TMP, 'pics.cjs'));
const { RECIPES } = require(path.join(TMP, 'recipes.cjs'));
const { INGREDIENT } = require(path.join(TMP, 'ing.cjs'));
const from = +(process.argv[2] ?? 0);
const to = +(process.argv[3] || RECIPES.length);
const size = +(process.argv[4] ?? 96);
const out = process.argv[5] ?? path.join(__dirname, 'shots', 'dish-sheet.png');
const dark = process.env.DARK === '1';
const pick = process.env.PICK ? process.env.PICK.split(',').map(Number) : null;
const list = pick ? pick.map((i) => RECIPES[i]) : RECIPES.slice(from, to);
const idx = (i) => (pick ? pick[i] : from + i);
// Same sticker edge as #bloom-sticker (src/ui/Stickers.tsx).
const filter = `<svg width="0" height="0" style="position:absolute"><defs><filter id="bloom-sticker" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="grow"/><feFlood flood-color="#fffdf9"/><feComposite in2="grow" operator="in" result="border"/><feGaussianBlur in="grow" stdDeviation="1.6" result="blur"/><feOffset in="blur" dx="0" dy="1.6" result="off"/><feFlood flood-color="#6b4f43" flood-opacity="0.28"/><feComposite in2="off" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="border"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs></svg>`;
const w = Math.round((size * 132) / 102);
const cells = list
  .map((r, i) => `<div class="c${hasPic(r.id) ? '' : ' gen'}"><svg viewBox="-6 -6 132 102" width="${w}" height="${size}"><g filter="url(#bloom-sticker)">${dishPic(r, INGREDIENT)}</g></svg><b>${idx(i)} ${r.en}</b></div>`)
  .join('');
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:${dark ? '#24212a' : '#f6f1ec'};font:11px system-ui;color:${dark ? '#eee' : '#333'}}.g{display:grid;grid-template-columns:repeat(8,${w + 14}px);gap:6px}.c{display:flex;flex-direction:column;align-items:center;padding:6px;border-radius:12px;background:${dark ? '#2f2b36' : '#efe8e1'};text-align:center}.gen{outline:2px dashed #c00}b{font-weight:600;margin-top:3px}</style>${filter}<div class="g">${cells}</div>`;
fs.writeFileSync(path.join(TMP, 'sheet.html'), html);
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 8 * (w + 20) + 30, height: 600 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(TMP, 'sheet.html'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('dish-sheet:', list.length, 'pictures ->', out);
})();

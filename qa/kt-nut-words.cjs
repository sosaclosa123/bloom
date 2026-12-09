// Recipe nutrition boxes: no word may be split across lines (Hebrew "פחמימות"
// on a narrow phone). PC + phone, EN/HE, text sizes. Usage: qa/run.sh kt-nut-words.cjs
const { chromium } = require('playwright');
const { data: SAMPLE } = require('./sample-data.cjs');
const RUNS = [
  ['phone', 'he', 'large', 320, 680],
  ['phone', 'he', 'medium', 320, 680],
  ['phone', 'he', 'large', 360, 740],
  ['phone', 'he', 'large', 384, 800],
  ['phone', 'he', 'medium', 340, 700],
  ['phone', 'en', 'large', 320, 680],
  ['phone', 'he', 'medium', 412, 860],
  ['pc', 'he', 'large', 900, 700],
  ['pc', 'en', 'medium', 1280, 800],
];
(async () => {
  const b = await chromium.launch();
  const problems = [];
  for (const [dev, lang, size, w, h] of RUNS) {
    const phone = dev === 'phone';
    const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    await p.evaluate(([d, lang, size]) => {
      d = JSON.parse(JSON.stringify(d));
      d.settings = { ...d.settings, language: lang, healthEnabled: true, fontSize: size };
      localStorage.clear();
      localStorage.setItem('bloom-data-v1', JSON.stringify(d));
      localStorage.setItem('bloom-tab', 'health');
      localStorage.setItem('bloom-health-tab', 'kitchen');
    }, [SAMPLE, lang, size]);
    await p.reload();
    await p.waitForSelector('.kt-meal', { timeout: 8000 });
    const tag = `${dev}-${lang}-${size}-${w}`;
    for (let i = 0; i < 6; i++) {
      await p.locator('.kt-meal-name').last().click();
      await p.waitForSelector('.kt-nut', { timeout: 5000 });
      await p.waitForTimeout(250);
      const r = await p.evaluate(() => {
        const out = [];
        for (const span of document.querySelectorAll('.kt-nut span')) {
          const box = span.getBoundingClientRect();
          const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const re = /\S+/g;
            let m;
            while ((m = re.exec(n.data))) {
              const range = document.createRange();
              range.setStart(n, m.index);
              range.setEnd(n, m.index + m[0].length);
              const rects = [...range.getClientRects()].filter((x) => x.width > 0);
              const tops = new Set(rects.map((x) => Math.round(x.top)));
              if (tops.size > 1) out.push(`split "${m[0]}"`);
              for (const x of rects) if (x.left < box.left - 0.5 || x.right > box.right + 0.5) out.push(`"${m[0]}" spills out`);
            }
          }
        }
        return { out, cols: getComputedStyle(document.querySelector('.kt-nut')).gridTemplateColumns.split(' ').length, n: document.querySelectorAll('.kt-nut span').length };
      });
      if (r.out.length) problems.push(`${tag}: ${[...new Set(r.out)].join(', ')} (${r.n} boxes, ${r.cols} cols)`);
      if (i === 0) await p.locator('.kt-nut').screenshot({ path: `shots/kt-nut-${tag}.png` });
      await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
      await p.locator('.kt-meal .kt-other').last().click();
    }
    console.log('run', tag);
    await ctx.close();
  }
  await b.close();
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'OK: no split or spilled words');
  process.exitCode = problems.length ? 1 : 0;
})();

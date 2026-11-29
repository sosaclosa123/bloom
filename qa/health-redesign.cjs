// Health redesign QA (Nov 2026): Today, Food, Body, food pills, Add food,
// My meals (create + eat), on PC and phone, EN/HE, light/dark. Reports cut
// text (clip-check detector) and page errors; shots in shots/hr-*.png.
// Usage: qa/run.sh health-redesign.cjs    (ONLY=pc or ONLY=phone to narrow)
const { chromium } = require('playwright');
const fs = require('fs');
const { data: SAMPLE } = require('./sample-data.cjs');
const src = fs.readFileSync(__dirname + '/clip-check.cjs', 'utf8');
const detect = eval('(' + src.slice(src.indexOf('const detect = () => {') + 'const detect = '.length, src.indexOf('(async () => {')).trim().replace(/;$/, '') + ')');
const RUNS = [
  ['pc', 'en', 'light', 'medium', 1280, 760],
  ['pc', 'he', 'dark', 'large', 1093, 640],
  ['phone', 'en', 'dark', 'medium', 360, 740],
  ['phone', 'he', 'light', 'large', 320, 680],
].filter((r) => !process.env.ONLY || r[0] === process.env.ONLY);
// Side-scrolling rows (tabs) are allowed to go off screen.
const ok = (x) => !/hl-subtabs|OFFSCREEN button\. "(Today|Food|Kitchen|Body|Medicines|Goals|IBD|Trends|היום|אוכל|מטבח|גוף|תרופות|מטרות|IBD)|pill-title|settings-tabs/.test(x);
(async () => {
  const b = await chromium.launch();
  const problems = [];
  for (const [dev, lang, theme, size, w, h] of RUNS) {
    const phone = dev === 'phone';
    const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(`${dev} ${lang}: page error ${e.message}`));
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    await p.evaluate(([d, lang, theme, size]) => {
      const pad = (n) => String(n).padStart(2, '0');
      const n = new Date();
      const date = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
      const m = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
      const it = (text, grams, k, pr, per) => ({ text, grams, kcal: k, protein: pr, fat: 3, carbs: 20, sugars: 1, per100: per ? { kcal: (k / grams) * 100, protein: (pr / grams) * 100, fat: 2, carbs: 10, sugars: 0.5 } : null, source: 'il' });
      const bowl = { ...m('r1'), kind: 'recipe', name: lang === 'he' ? 'קערת אורז' : 'Rice bowl', label: 'healthy', items: [it(lang === 'he' ? 'אורז' : 'Rice', 100, 130, 2.7, true), it(lang === 'he' ? 'חזה עוף' : 'Chicken breast', 150, 248, 46.5, true)] };
      const f = (id, label, meal, text, grams, kcal, protein, extra = {}) => ({ ...m(id), kind: 'food', date, time: '09:00', meal, label, text, tags: [], grams, kcal, protein, fat: 3, carbs: 10, per100: null, source: 'il', ...extra });
      d = JSON.parse(JSON.stringify(d));
      d.health = [
        { ...m('pr'), kind: 'profile', age: 27, sex: 'female', heightCm: 165, weightKg: 62, activity: 'light', exerciseMin: 20, hot: 'no', fluidLimit: false, fluidLimitMl: null, glassMl: 250, ibdType: null, ibdLocation: '', ibdMeds: '', ostomy: null, typicalStools: null, triggerFoods: '', done: true, completed: true, qVersion: 2, goal: 'lose', pace: 'normal' },
        bowl,
        f('f1', 'meal', 'breakfast', lang === 'he' ? 'יוגורט חלבון' : 'Protein yogurt', 200, 140, 20),
        { ...f('f2', 'healthy', 'lunch', bowl.name, 250, 378, 49.2), source: 'recipe', recipe: { id: 'r1', portions: 1, items: bowl.items } },
        f('f3', 'snack', 'snack', lang === 'he' ? 'במבה' : 'Bamba', 25, 134, 3.8, { snack: true }),
        f('f4', 'drink', 'drink', lang === 'he' ? 'שוקו' : 'Chocolate milk', 250, 190, 8.2),
        f('f5', 'fast', 'dinner', lang === 'he' ? 'פיצה' : 'Pizza slice', 120, 300, 12),
        { ...m('md'), kind: 'med', name: 'Vitamin D', dose: '', times: ['08:00', '20:00'], remind: false, active: true, supplement: true, every: 1, unit: 'day', startDate: date, sticker: 'pill' },
        { ...m('bd'), kind: 'body', date, weightKg: 62, exerciseMin: 30, steps: 4200 },
        { ...m('ts'), kind: 'test', date, name: 'Vitamin B12', value: 410, unit: 'pg/mL', ibd: false, note: '' },
      ];
      // Past days for the calorie balance: deficits, a surplus, and one half-logged day.
      [1900, 1500, 2600, 600, 1700, 1400, 2100, 1600, 1550].forEach((k, i) => {
        const dd = new Date(n.getFullYear(), n.getMonth(), n.getDate() - (i + 1));
        const ds = `${dd.getFullYear()}-${pad(dd.getMonth() + 1)}-${pad(dd.getDate())}`;
        d.health.push({ ...f(`past${i}`, 'meal', 'lunch', 'Lunch', 300, k, 40), date: ds });
      });
      d.settings = { ...d.settings, language: lang, healthEnabled: true, theme, fontSize: size };
      localStorage.clear();
      localStorage.setItem('bloom-data-v1', JSON.stringify(d));
      localStorage.setItem('bloom-tab', 'health');
      localStorage.setItem('bloom-health-tab', 'today');
    }, [SAMPLE, lang, theme, size]);
    await p.reload();
    await p.waitForTimeout(900);
    const tag = `${dev}-${lang}-${theme}-${size}`;
    console.log('run', tag);
    const shot = async (name) => {
      await p.waitForTimeout(350);
      const cut = (await p.evaluate(detect)).filter(ok);
      if (cut.length) problems.push(`${tag} ${name}: ${cut.slice(0, 6).join(' | ')}`);
      await p.screenshot({ path: `shots/hr-${name}-${tag}.png` });
    };
    const tab = async (i) => {
      await p.locator('.hl-subtabs [role="tab"]').nth(i).click();
      await p.waitForTimeout(500);
    };
    const esc = async () => {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    };
    await shot('today');
    // Calm list: water one-button (+ step, ▾ amounts, remembered), mood/sleep/energy pop-ups, dose tick, food + body windows.
    const ml = async () => p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).health.find((x) => x.kind === 'checkin')?.waterMl ?? 0);
    const w0 = await ml();
    await p.locator('.cl-split-add').click();
    await p.waitForTimeout(200);
    const w1 = await ml();
    await p.locator('.cl-split-more').click();
    await shot('water-pop');
    await p.locator('.cl-water-pop .hl-pills button').first().click(); // 50 ml
    await p.waitForTimeout(200);
    await p.locator('.cl-split-add').click();
    await p.waitForTimeout(200);
    const w2 = await ml();
    if (w2 - w1 !== 50) problems.push(`${tag}: water +50 added ${w2 - w1} (first add ${w1 - w0})`);
    await p.locator('.cl-water-minus').click();
    await p.waitForTimeout(200);
    if ((await ml()) !== w1) problems.push(`${tag}: water − did not remove 50`);
    const rows = p.locator('.cl-list > .cl-row button.cl-main');
    for (const i of [1, 2, 3]) {
      await rows.nth(i).click();
      await shot(`row${i}`);
      await esc();
    }
    const ticks = await p.locator('.cl-tick.on').count();
    await p.locator('.cl-tick').first().click();
    await p.waitForTimeout(200);
    if ((await p.locator('.cl-tick.on').count()) !== ticks + 1) problems.push(`${tag}: dose tick did not mark taken`);
    await p.locator('.cl-row', { hasText: lang === 'he' ? 'אוכל' : 'Food' }).locator('button.cl-main').first().click();
    await shot('addfood');
    await p.locator('.cl-food-win .hl-ft-click').nth(1).click();
    await shot('mealedit');
    await esc();
    await esc();
    await p.locator('.cl-row', { hasText: lang === 'he' ? 'גוף' : 'Body' }).locator('button.cl-main').first().click();
    await shot('bodyedit');
    await esc();
    await tab(1);
    await shot('food');
    // Calm Food: tools in the search bar, pills only once typing, rows open History / Balance / My meals.
    if (await p.locator('.hl-food-addbox .hl-pill-picks').count()) problems.push(`${tag}: food pills should hide until typing`);
    await p.locator('.hl-food-addbox input').first().fill(lang === 'he' ? 'ביצה' : 'egg');
    await p.waitForTimeout(500);
    if (!(await p.locator('.hl-food-addbox .hl-pill-picks').count())) problems.push(`${tag}: food pills missing while typing`);
    await shot('food-typing');
    await p.locator('.hl-food-addbox input').first().fill('');
    await p.locator('.hl-food-addbox .hl-tool').nth(1).click();
    await shot('food-again');
    await p.locator('.hl-food-addbox .hl-tool').nth(1).click();
    for (const i of [0, 1]) {
      await p.locator('.hl-food-calm .wl-side .cl-row button').nth(i).click();
      await shot(`food-win${i}`);
      if (i === 1) {
        await p.locator('.hl-balance').screenshot({ path: `shots/hr-balance-card-${tag}.png` }).catch(() => {});
      }
      await esc();
    }
    await p.locator('.hl-food-calm .wl-side .cl-row button').nth(2).click();
    await p.locator('.cl-win .hl-meals-card .link-btn').click();
    await p.waitForTimeout(300);
    await p.locator('.hl-recipe input').first().fill(lang === 'he' ? 'טוסט וביצה' : 'Toast & egg');
    await p.locator('.hl-recipe .hl-food-search input').fill(lang === 'he' ? 'ביצה' : 'egg');
    await p.waitForTimeout(800);
    await p.locator('.hl-recipe .hl-food-results button').first().click().catch(() => problems.push(`${tag}: no search result for egg`));
    await p.locator('.hl-recipe .hl-food-actions .btn-primary').click().catch(() => {});
    await p.waitForTimeout(300);
    await shot('createmeal');
    await p.locator('.hl-recipe .modal-foot .btn-primary').click().catch(() => {});
    await p.waitForTimeout(300);
    const meals = await p.locator('.hl-meals-list li').count();
    if (meals !== 2) problems.push(`${tag}: expected 2 saved meals after creating one, found ${meals}`);
    await esc();
    const before = await p.locator('.hl-day-list .hl-ft-row:not(.hl-ft-head)').count();
    await p.locator('.hl-food-calm .wl-side .cl-row button').nth(2).click();
    await p.locator('.cl-win .hl-meals-list li .btn-primary').first().click();
    await p.waitForTimeout(300);
    await esc();
    const after = await p.locator('.hl-day-list .hl-ft-row:not(.hl-ft-head)').count();
    if (after !== before + 1) problems.push(`${tag}: "Eat" should add one line (${before} -> ${after})`);
    await shot('food-after');
    await tab(3);
    await shot('meds');
    await tab(4);
    await shot('body');
    // Calm Body: typing in a row saves it; the weight chart + test history open from rows.
    await p.locator('.hl-body-card .cl-field input').nth(2).fill('5000');
    await p.waitForTimeout(400);
    const steps = await p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).health.filter((x) => x.kind === 'body').map((x) => x.steps));
    if (!steps.includes(5000)) problems.push(`${tag}: steps typed in the Body row were not saved (${steps})`);
    await p.locator('.hl-body-card button.cl-main').first().click();
    await shot('weightchart');
    await esc();
    await p.locator('.hl-tests button.cl-main').first().click();
    await shot('testedit');
    await esc();
    await p.locator('.hl-tests button.cl-main', { hasText: lang === 'he' ? 'לאורך זמן' : 'over time' }).click();
    await shot('testhist');
    await esc();
    await ctx.close();
  }
  await b.close();
  console.log(problems.length ? problems.join('\n') : 'health-redesign: no problems found');
})();

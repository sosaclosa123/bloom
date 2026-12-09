// Kitchen QA (Nov 2026; whole-day page Dec 2026): meal cards (pick meals,
// Back / Other per card, remembered), Why, Recipes (search, craving, fridge), a
// recipe, Cook mode (timer, log to Food), Plan (fill week), Shopping, Taste;
// PC + phone, EN/HE, light/dark. Cut text + page errors; shots in shots/kt-*.png.
// Usage: qa/run.sh kitchen.cjs   (ONLY=pc or ONLY=phone to narrow)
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
// Side-scrolling Health tabs and the Health header (scrolled away on a phone) are fine.
const ok = (x) => !/OFFSCREEN button\.kt-chip|hl-subtabs|pill-title|settings-tabs|OFFSCREEN button\. "(Today|Food|Kitchen|Medicines|Body|Goals|IBD|היום|אוכל|מטבח|תרופות|גוף|מטרות)|CUT-BY page span\. "(Today|היום)"|hl-private|דוח לרופא|Doctor report/.test(x);
(async () => {
  const b = await chromium.launch();
  const problems = [];
  for (const [dev, lang, theme, size, w, h] of RUNS) {
    const phone = dev === 'phone';
    const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(`${dev} ${lang}: page error ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && !/favicon|Failed to load resource|firebase|net::/.test(m.text()) && problems.push(`${dev} ${lang}: console ${m.text().slice(0, 160)}`));
    // A fixed morning (07:30, time keeps running) so every meal is still ahead today.
    const pad = (n) => String(n).padStart(2, '0');
    const d0 = new Date();
    const today = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`;
    await p.clock.install({ time: new Date(`${today}T07:30:00`) });
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    await p.evaluate(([d, lang, theme, size]) => {
      const pad = (n) => String(n).padStart(2, '0');
      const n = new Date();
      const date = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
      const m = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
      const f = (id, time, text, kcal, protein, extra = {}) => ({ ...m(id), kind: 'food', date, time, meal: 'lunch', label: 'meal', text, tags: [], grams: 200, kcal, protein, fat: 10, carbs: 30, per100: null, source: 'il', ...extra });
      d = JSON.parse(JSON.stringify(d));
      d.health = [
        { ...m('pr'), kind: 'profile', age: 27, sex: 'female', heightCm: 165, weightKg: 62, activity: 'light', exerciseMin: 20, hot: 'no', fluidLimit: false, fluidLimitMl: null, glassMl: 250, ibdType: null, ibdLocation: '', ibdMeds: '', ostomy: null, typicalStools: null, triggerFoods: '', done: true, completed: true, qVersion: 2, goal: 'lose', pace: 'normal' },
        // Snacks only so far (no meal eaten yet): a yogurt at 07:00 and late-night fries.
        f('f1', '07:00', lang === 'he' ? 'יוגורט' : 'Yogurt', 150, 8, { tags: ['dairy'], meal: 'breakfast', label: 'snack' }),
        f('f2', '00:10', lang === 'he' ? "צ'יפס" : 'French fries', 320, 4, { tags: ['fried'], meal: 'snack', label: 'snack' }),
      ];
      d.settings = { ...d.settings, language: lang, healthEnabled: true, theme, fontSize: size };
      localStorage.clear();
      localStorage.setItem('bloom-data-v1', JSON.stringify(d));
      localStorage.setItem('bloom-tab', 'health');
      localStorage.setItem('bloom-health-tab', 'kitchen');
    }, [SAMPLE, lang, theme, size]);
    await p.reload();
    await p.waitForSelector('.kt-meal', { timeout: 8000 });
    await p.waitForTimeout(600);
    const tag = `${dev}-${lang}-${theme}-${size}`;
    console.log('run', tag);
    const shot = async (name) => {
      await p.waitForTimeout(350);
      const cut = (await p.evaluate(detect)).filter(ok);
      if (cut.length) problems.push(`${tag} ${name}: ${cut.slice(0, 6).join(' | ')}`);
      await p.screenshot({ path: `shots/kt-${name}-${tag}.png` });
    };
    const esc = async () => {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    };
    // Whole day (owner, demo F): one card per picked meal, different dishes, the total.
    const cards = p.locator('.kt-ideas .kt-meal');
    const names = () => p.locator('.kt-meal-name').allTextContents();
    if ((await cards.count()) !== 3) problems.push(`${tag}: ${await cards.count()} meal cards at 07:30 (want 3)`);
    const n3 = await names();
    if (new Set(n3).size !== n3.length) problems.push(`${tag}: the same dish on two cards: ${n3.join(' | ')}`);
    if (!(await p.locator('.kt-total .kt-total-fit').count())) problems.push(`${tag}: no "Together … fits / over" line`);
    await shot('main');
    await p.locator('.kt-meal .kt-why').first().click();
    await p.waitForSelector('.kt-float.kt-why-pop');
    await shot('why');
    await esc();
    if (await p.locator('.kt-float.kt-why-pop').count()) problems.push(`${tag}: Escape did not close "Why this?"`);
    // ‹ Back / Other › on the dinner card.
    const dinner = p.locator('.kt-meal[data-meal="dinner"]');
    const dn = () => dinner.locator('.kt-meal-name').textContent();
    const name1 = await dn();
    if (!(await dinner.locator('.kt-back').isDisabled())) problems.push(`${tag}: Back should be off on the first idea`);
    await dinner.locator('.kt-other').click();
    const name2 = await dn();
    if (name1 === name2) problems.push(`${tag}: "Other" did not change the idea`);
    await dinner.locator('.kt-other').click();
    const name3 = await dn();
    await shot('other');
    await dinner.locator('.kt-back').click();
    if ((await dn()) !== name2) problems.push(`${tag}: Back did not return to the previous idea`);
    await dinner.locator('.kt-back').click();
    if ((await dn()) !== name1) problems.push(`${tag}: Back twice did not return to the first idea`);
    await dinner.locator('.kt-other').click();
    await dinner.locator('.kt-other').click();
    if ((await dn()) !== name3) problems.push(`${tag}: Other after Back should go forward through the same ideas`);
    const nOther = await names();
    if (new Set(nOther).size !== nOther.length) problems.push(`${tag}: Other gave a dish already on another card: ${nOther.join(' | ')}`);
    // The ideas stay after a reload (remembered on this device for today).
    await p.reload();
    await p.waitForSelector('.kt-meal');
    await p.waitForTimeout(400);
    if ((await names()).join('|') !== nOther.join('|')) problems.push(`${tag}: ideas changed after a reload: ${nOther.join(' | ')} -> ${(await names()).join(' | ')}`);
    // Pick meals: Lunch off -> 2 cards; Breakfast off -> dinner only (no total); the last one stays on.
    const chip = (m) => p.locator(`.kt-meal-pick [data-meal="${m}"]`);
    await chip('lunch').click();
    if ((await cards.count()) !== 2) problems.push(`${tag}: Lunch off -> ${await cards.count()} cards`);
    await chip('breakfast').click();
    if ((await cards.count()) !== 1 || (await p.locator('.kt-total').count())) problems.push(`${tag}: dinner only -> ${await cards.count()} cards, total line ${await p.locator('.kt-total').count()}`);
    if ((await dn()) !== name3) problems.push(`${tag}: the dinner idea changed when other meals were switched off`);
    await chip('dinner').click();
    if ((await cards.count()) !== 1) problems.push(`${tag}: the last meal could be switched off`);
    const savedMeals = await p.evaluate(() => localStorage.getItem('bloom-kt-meals'));
    if (savedMeals !== 'dinner') problems.push(`${tag}: picked meals not remembered: "${savedMeals}"`);
    await shot('dinner-only');
    await chip('breakfast').click();
    await chip('lunch').click();
    // Recipes: search the whole database (two words: ingredient + kosher type).
    await p.locator('.kt-tools button').nth(0).click();
    await p.locator('.kt-recipes .kt-search input').fill(lang === 'he' ? 'סלמון פרווה' : 'salmon parve');
    await shot('search');
    const found = await p.locator('.kt-recipes .kt-found-row').count();
    if (found < 2) problems.push(`${tag}: search "salmon parve" found ${found}`);
    await p.locator('.kt-recipes .kt-search input').fill('');
    // Craving schnitzel (fries already today) -> the oven one first (now inside Recipes).
    await p.locator('.kt-modes button').first().click();
    await p.waitForSelector('.kt-crave');
    await shot('crave');
    await p.locator('.kt-crave .kt-chip').first().click();
    await p.waitForTimeout(300);
    const cr = await p.locator('.kt-recipes .kt-tile-name').first().textContent();
    if (!/oven|בתנור/i.test(cr)) problems.push(`${tag}: craving schnitzel shows "${cr}" first`);
    await shot('crave-result');
    await p.locator('.kt-mode-on .kt-chip button').click();
    // My fridge (inside Recipes): dishes from what's at home, each with its missing count.
    await p.locator('.kt-modes button').nth(1).click();
    await p.locator('.kt-fridge .kt-chip').nth(0).click();
    await p.locator('.kt-fridge .kt-chip').nth(30).click();
    await shot('fridge');
    await p.locator('.kt-fridge .modal-foot .btn-primary').click();
    await p.waitForTimeout(300);
    const fr = await p.locator('.kt-recipes .kt-tile').count();
    if (fr < 1 || fr >= 190) problems.push(`${tag}: my fridge shows ${fr} dishes`);
    if ((await p.locator('.kt-recipes .kt-tile-miss').count()) !== fr) problems.push(`${tag}: my fridge: a tile without its missing count`);
    await shot('fridge-result');
    await p.locator('.kt-mode-on .kt-chip button').click();
    if ((await p.locator('.kt-recipes .kt-tile').count()) < 190) problems.push(`${tag}: removing "My fridge" did not bring every dish back`);
    await esc();
    // Recipe view + cook mode (from an idea card).
    await p.locator('.kt-meal-name').first().click();
    await shot('view');
    await p.locator('.kt-view .modal-foot .kt-bar-plan').click();
    await p.locator('.kt-plan-pop .kt-chip').nth(1).click();
    await shot('view-plan');
    await p.locator('.kt-view .modal-foot .btn-primary').click();
    await shot('cook-ready');
    await p.locator('.kt-cook .kt-cook-nav .btn-primary').click();
    await shot('cook-step');
    const steps = await p.locator('.kt-cook-dots i').count();
    for (let i = 0; i < steps - 1; i++) {
      if (await p.locator('.kt-cook-timer .btn-primary').count()) {
        await p.locator('.kt-cook-timer .btn-primary').click();
        await p.waitForTimeout(1300);
        const left = await p.locator('.kt-cook-timer b').textContent();
        if (!/:\d\d/.test(left)) problems.push(`${tag}: timer shows "${left}"`);
        await shot('cook-timer');
        await p.locator('.kt-cook-timer .btn-ghost').first().click();
      }
      await p.locator('.kt-cook .kt-cook-nav .btn-primary').click();
      await p.waitForTimeout(120);
    }
    await shot('cook-end');
    await p.locator('.kt-cook-end .btn-primary').click();
    await p.waitForTimeout(300);
    const logged = await p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).health.filter((x) => x.kind === 'food' && x.productId?.startsWith('kitchen:')));
    if (logged.length !== 1 || !logged[0].kosher || !(logged[0].kcal > 0)) problems.push(`${tag}: log to Food failed ${JSON.stringify(logged).slice(0, 200)}`);
    await esc();
    // Recipes window.
    await p.locator('.kt-tools button').nth(0).click();
    await p.locator('.kt-recipes input').fill(lang === 'he' ? 'שקשוקה' : 'shakshuka');
    await shot('recipes');
    await p.locator('.kt-recipes input').fill('');
    // Category chips: every food category has recipes; sort works.
    if (await p.locator('.kt-more-chips').count()) await p.locator('.kt-more-chips').click();
    const chips = p.locator('.kt-cats .kt-chip');
    for (let i = 1; i < 13; i++) {
      await chips.nth(i).click();
      await p.waitForTimeout(80);
      const n = await p.locator('.kt-recipes .kt-tile').count();
      const name = await chips.nth(i).textContent();
      if (n < 3) problems.push(`${tag}: category "${name}" shows only ${n}`);
      if (i === 1) console.log(`   ${tag} Israeli: ${n}`);
      await chips.nth(i).click();
    }
    await chips.nth(0).click();
    console.log(`   ${tag} all: ${await p.locator('.kt-recipes .kt-tile').count()}`);
    await p.locator('.kt-sort select').selectOption('protein');
    await shot('recipes-cats');
    await chips.nth(4).click();
    await shot('recipes-chicken');
    await chips.nth(0).click();
    await p.locator('.kt-recipes .modal-body > .btn').click();
    await p.locator('.kt-my input').first().fill(lang === 'he' ? 'הפסטה שלי' : 'My pasta');
    await p.locator('.kt-my .kt-search input').fill(lang === 'he' ? 'חזה' : 'chicken breast');
    await p.locator('.kt-my .kt-hits button').first().click();
    await p.locator('.kt-my .kt-search input').fill(lang === 'he' ? 'פרמזן' : 'parmesan');
    await p.locator('.kt-my .kt-hits button').first().click();
    await shot('my-meatdairy');
    if (!(await p.locator('.kt-my .kt-warn').count())) problems.push(`${tag}: meat+dairy warning missing`);
    await esc();
    await esc();
    // Plan.
    await p.locator('.kt-tools button').nth(1).click();
    await p.locator('.kt-plan .kt-plan-top .btn').click();
    await p.waitForTimeout(300);
    const planned = await p.locator('.kt-plan .kt-row').count();
    if (planned < 6) problems.push(`${tag}: fill week planned ${planned}`);
    await shot('plan');
    await esc();
    // Shopping.
    await p.locator('.kt-tools button').nth(2).click();
    await shot('shop');
    const before = await p.locator('.kt-shop-list li').count();
    await p.locator('.kt-tick').first().click();
    await p.waitForTimeout(200);
    if ((await p.locator('.kt-shop-list li').count()) !== before - 1) problems.push(`${tag}: bought did not remove the item`);
    await p.locator('.kt-home-toggle').click();
    await p.locator('.kt-home .btn').first().click();
    await p.waitForTimeout(200);
    await shot('shop-out');
    await esc();
    // Taste.
    await p.locator('.kt-tools button').nth(3).click();
    await shot('taste');
    await esc();
    await ctx.close();
  }
  await b.close();
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'kitchen: all good');
  process.exit(problems.length ? 1 : 0);
})();

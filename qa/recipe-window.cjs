// Kitchen recipe window (phase 5a, owner approved demo 1, Dec 2026): clicks
// through every part on PC + phone, EN/HE, light/dark, medium/large text and
// checks what was saved, that every pop-up panel is fully on screen and on
// top, that the bottom buttons are reachable, and that no text is cut.
// Shots: qa/shots/rw-*. Usage: qa/run.sh recipe-window.cjs
const { chromium } = require('playwright');
const path = require('path');
const { data: SAMPLE } = require('./sample-data.cjs');

const SHOTS = path.join(__dirname, 'shots');
const RID = 'protein-pancakes';

const detect = (root) => {
  const out = [];
  const vw = innerWidth;
  for (const top of document.querySelectorAll(root))
    for (const el of top.querySelectorAll('*')) {
      if (el instanceof SVGElement || el.closest('.sr-only')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('').trim();
      if (!txt) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const id = `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className ?? '').split(' ')[0]} "${txt.slice(0, 30)}"`;
      const inScroller = (() => {
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (['auto', 'scroll'].includes(getComputedStyle(a).overflowX)) return true;
        return false;
      })();
      if ((r.right > vw + 1 || r.left < -1) && !inScroller) out.push('OFFSCREEN ' + id);
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible' && !['auto', 'scroll'].includes(cs.overflowX)) out.push('ELLIPSIS ' + id);
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const acs = getComputedStyle(a);
        if (['auto', 'scroll'].includes(acs.overflowY) || ['auto', 'scroll'].includes(acs.overflowX)) break;
        if (acs.overflowX === 'visible' && acs.overflowY === 'visible') continue;
        const ar = a.getBoundingClientRect();
        const cutY = acs.overflowY !== 'visible' && (r.bottom > ar.bottom + 1.5 || r.top < ar.top - 1.5);
        const cutX = acs.overflowX !== 'visible' && (r.right > ar.right + 1.5 || r.left < ar.left - 1.5);
        if (cutY || cutX) {
          out.push('CUT ' + id);
          break;
        }
      }
    }
  return [...new Set(out)];
};

/** Is the element fully inside the window and the thing actually drawn at its middle? */
const onTop = (sel) => {
  const el = document.querySelector(sel);
  if (!el) return 'missing';
  const r = el.getBoundingClientRect();
  if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) return `off screen ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} (window ${innerWidth}x${innerHeight})`;
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 20));
  return hit && (el === hit || el.contains(hit)) ? 'ok' : `covered by ${hit?.className}`;
};

const RUNS = [
  ['pc', 'en', 'light', 'medium', 1280, 760],
  ['pc', 'he', 'dark', 'large', 900, 650],
  ['phone', 'en', 'light', 'medium', 412, 915],
  ['phone', 'he', 'dark', 'large', 360, 740],
  ['phone', 'en', 'dark', 'large', 320, 640],
];

(async () => {
  const b = await chromium.launch();
  const problems = [];
  for (const [dev, lang, theme, size, w, h] of RUNS) {
    const phone = dev === 'phone';
    const tag = `${dev}-${lang}-${theme}-${size}-${w}`;
    const bad = (m) => problems.push(`${tag}: ${m}`);
    const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => bad(`page error ${e.message}`));
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    await p.evaluate(
      ([d, lang, theme, size]) => {
        d = JSON.parse(JSON.stringify(d));
        d.health = [];
        d.settings = { ...d.settings, language: lang, theme, fontSize: size, healthEnabled: true };
        localStorage.clear();
        localStorage.setItem('bloom-data-v1', JSON.stringify(d));
        localStorage.setItem('bloom-tab', 'health');
        localStorage.setItem('bloom-health-tab', 'kitchen');
      },
      [SAMPLE, lang, theme, size],
    );
    await p.reload();
    await p.waitForSelector('.kt-meal', { timeout: 10000 });
    let n = 0;
    const shot = (name) => p.screenshot({ path: path.join(SHOTS, `rw-${tag}-${String(++n).padStart(2, '0')}-${name}.png`) });
    const kitchen = () => p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).health.find((x) => x.kind === 'kitchen' && !x.deletedAt) ?? {});
    /** Wait until the saved data passes `fn` (the store saves a moment later). */
    const saved = async (what, fn) => {
      for (let i = 0; i < 20; i++) {
        if (fn(await kitchen())) return true;
        await p.waitForTimeout(100);
      }
      bad(`not saved: ${what} ${JSON.stringify(await kitchen()).slice(0, 300)}`);
      return false;
    };
    const cut = async (name) => {
      const c = await p.evaluate(detect, '.kt-view, .kt-float, .kt-win');
      for (const x of c) bad(`${name}: ${x}`);
    };
    /** Wait until the windows finished opening (they open slightly tilted). */
    const settle = () =>
      p.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect?.target?.classList?.contains('modal') && a.effect.getTiming().iterations !== Infinity)
            .map((a) => a.finished.catch(() => {})),
        ),
      );
    const panel = async (name, sel) => {
      await p.waitForSelector(sel);
      await p.waitForTimeout(120);
      const r = await p.evaluate(onTop, sel);
      if (r !== 'ok') bad(`${name} panel ${r}`);
      await cut(name);
    };
    const footer = async (name) => {
      const res = await p.evaluate(() =>
        [...document.querySelectorAll('.kt-view .modal-foot button')].map((el) => {
          const r = el.getBoundingClientRect();
          const inside = r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 && r.width > 20;
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          // (a "Added to Food" toast may sit over it for a few seconds)
          return inside && hit && (el === hit || el.contains(hit) || hit.closest('.toasts')) ? '' : `${el.textContent || el.getAttribute('aria-label')} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}`;
        }),
      );
      for (const x of res.filter(Boolean)) bad(`${name}: footer button not reachable: ${x}`);
    };
    const missingText = () => p.locator('.kt-ing-foot .muted').textContent();
    const row = (i) => p.locator('.kt-ing2 > li').nth(i);

    // ---- open the recipe from Recipes
    await p.locator('.kt-tools button').nth(0).click();
    await p.locator('.kt-recipes input').fill(lang === 'he' ? 'פנקייק חלבון' : 'protein pancakes');
    await p.locator('.kt-recipes .kt-found-row').first().click();
    await p.waitForSelector('.kt-view .kt-ing2');
    await p.waitForTimeout(300);
    await shot('view');
    await cut('view');
    await footer('view');
    const rows = await p.locator('.kt-ing2 > li').count();
    if (rows !== 9) bad(`expected 9 ingredients, got ${rows}`);
    if ((await p.locator('.kt-ing2 .kt-ing-art, .kt-ing2 .prod-art').count()) !== rows) bad('a sticker is missing next to an ingredient');
    if ((await p.locator('.kt-ing2 .prod-art').count()) !== 1) bad('cottage cheese should show its brand pack (phase 6)');

    // ---- tabs
    await p.locator('.kt-tabs [role=tab]').nth(1).click();
    const steps = await p.locator('.kt-steps > li').count();
    if (steps !== 4) bad(`Steps tab shows ${steps} steps (want 4)`);
    if (await p.locator('.kt-meals').count()) bad('Meals stepper shows on the Steps tab');
    await shot('steps');
    await cut('steps');
    await p.locator('.kt-tabs [role=tab]').nth(0).click();

    // ---- Meals − / +: amounts change, saved per recipe
    const oats = async () => (await row(0).locator('.kt-ing-amt').textContent()).replace(/\s/g, '');
    const a2 = await oats();
    await p.locator('.kt-stepper button').nth(1).click(); // +
    await saved('meals 3', (k) => k.meals?.[RID] === 3);
    const a3 = await oats();
    if (!/120/.test(a3)) bad(`oats for 3 meals = "${a3}" (was "${a2}", want 120 g)`);
    await p.locator('.kt-stepper button').nth(0).click();
    await p.locator('.kt-stepper button').nth(0).click(); // 1 meal
    await saved('meals 1', (k) => k.meals?.[RID] === 1);
    if (!/40/.test(await oats())) bad(`oats for 1 meal = "${await oats()}" (want 40 g)`);
    await p.locator('.kt-stepper button').nth(1).click(); // back to 2
    await saved('meals 2', (k) => k.meals?.[RID] === 2);

    // ---- "I have it" ticks (a normal item -> have; a staple -> ran out)
    const m0 = await missingText();
    await row(0).locator('input[type=checkbox]').check();
    await saved('have oats', (k) => k.have?.includes('oats'));
    const m1 = await missingText();
    if (m0 === m1) bad(`missing count did not change after a tick ("${m0}")`);
    await row(4).locator('input[type=checkbox]').uncheck(); // baking powder: a staple
    await saved('baking powder ran out', (k) => k.out?.includes('baking-powder'));
    await row(4).locator('input[type=checkbox]').check();
    await saved('baking powder back', (k) => !k.out?.includes('baking-powder'));

    // ---- Add N to Shopping
    await p.locator('.kt-shop-btn').click();
    await saved('shopFor', (k) => !!k.shopFor?.[RID]);
    if (!(await p.locator('.kt-on-list').count())) bad('"On your shopping list" line missing after adding');
    await shot('on-list');

    // ---- ⓘ on honey (no brands: the small panel; cottage's ⓘ = the brand window, qa/brands.cjs): swap chip -> my swap
    await row(8).locator('.kt-ing-btn').nth(0).click();
    await panel('info', '.kt-float.kt-info');
    await shot('info');
    await p.locator('.kt-info .kt-chip').first().click();
    await saved('swap honey', (k) => !!k.swapIn?.[RID]?.honey);
    if (!(await p.locator('.kt-swaps').count())) bad('swap line missing after a swap');
    // ⋯ -> "Back to honey"
    await row(8).locator('.kt-ing-btn').nth(1).click();
    await panel('more', '.kt-float.kt-menu');
    await shot('more-back');
    await p.locator('.kt-float .kt-menu-item').first().click();
    await saved('swap undone', (k) => !k.swapIn?.[RID]);
    // ⋯ -> Never suggest -> confirm
    await row(2).locator('.kt-ing-btn').nth(1).click();
    await p.locator('.kt-float .kt-menu-item.danger').click();
    await panel('never ask', '.kt-float .kt-never-ask');
    await shot('never-ask');
    await p.locator('.kt-never-ask .btn-danger').click();
    await saved('never cottage', (k) => k.never?.includes('cottage'));
    if (!(await p.locator('.kt-swaps').count())) bad('no swap line after "Never suggest" (cottage has a swap)');

    // ---- My note
    await p.locator('.kt-note-add').click();
    await p.locator('.kt-note textarea').fill(lang === 'he' ? 'פחות דבש' : 'Less honey');
    await p.locator('.kt-note .btn-primary').click();
    await saved('note', (k) => /Less honey|פחות דבש/.test(k.notes?.[RID] ?? ''));
    await cut('note');

    // ---- ♥, ⋯ Not for me / Suggest it again
    await p.locator('.kt-view .modal-foot .kt-bar-ic').nth(0).click();
    await saved('liked', (k) => k.rated?.[RID] === 1);
    await p.locator('.kt-view .modal-foot .kt-bar-ic').nth(1).click();
    await panel('dish menu', '.kt-float.kt-menu');
    await p.locator('.kt-float .kt-menu-item').first().click();
    await saved('not for me', (k) => k.rated?.[RID] === -1);
    if (!(await p.locator('.kt-notme').count())) bad('"Not for me" tag missing');
    await p.locator('.kt-view .modal-foot .kt-bar-ic').nth(1).click();
    await p.locator('.kt-float .kt-menu-item').first().click();
    await saved('suggest again', (k) => k.rated?.[RID] === undefined);

    // ---- Plan: tomorrow
    await p.locator('.kt-view .modal-foot .kt-bar-plan').click();
    await panel('plan', '.kt-float.kt-plan-pop');
    await shot('plan');
    await p.locator('.kt-plan-pop .kt-chip').nth(1).click();
    const tomorrow = await p.evaluate(() => {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    });
    await saved('planned tomorrow', (k) => k.plan?.[tomorrow]?.includes(RID));
    await p.keyboard.press('Escape');
    if (!(await p.locator('.kt-view').count())) bad('Escape on a panel closed the whole recipe window');

    // ---- Shopping list: the recipe is there ("For:" chip) and opens it again
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    if (await p.locator('.kt-view').count()) bad('recipe window did not close with Escape');
    await p.locator('.kt-tools button').nth(2).click();
    await p.waitForSelector('.kt-shop-for');
    if ((await p.locator('.kt-shop-for .kt-chip-open').count()) < 1) bad('Shopping: no "For:" chip for the added recipe');
    await p.waitForTimeout(400);
    await shot('shopping');
    await cut('shopping');
    await p.locator('.kt-shop-for .kt-chip-open').first().click();
    await p.waitForSelector('.kt-view .kt-ing2');
    if (!(await p.locator('.kt-note').count())) bad('note not shown when the recipe opens again');

    // ---- I ate it -> a food line + "Cooked once"; it leaves the shopping list
    await p.locator('.kt-view .modal-foot .btn-soft').click();
    await panel('ate', '.kt-float.kt-ate-pop');
    await shot('ate');
    await p.locator('.kt-ate-pop .btn-primary').click();
    await p.waitForTimeout(400);
    const foods = await p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).health.filter((x) => x.kind === 'food' && x.productId === 'kitchen:protein-pancakes'));
    if (foods.length !== 1 || !(foods[0].kcal > 0) || foods[0].kosher !== 'dairy' || foods[0].visibility !== 'private') bad(`"I ate it" food line wrong: ${JSON.stringify(foods).slice(0, 300)}`);
    if (!(await p.locator('.kt-cooked').count())) bad('"Cooked once" tag missing after "I ate it"');
    await saved('eaten = off the shopping list', (k) => !k.shopFor?.[RID]);
    await shot('after-ate');
    await cut('after-ate');
    await footer('after-ate');

    // ---- Cook it -> Cook mode
    await p.locator('.kt-view .modal-foot .btn-primary').click();
    await p.waitForSelector('.kt-cook');
    await shot('cook');

    // ---- 5c: recipe tiles, mixable chips (⌄ for more), Taste = real filters (removable)
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    await p.locator('.kt-tools button').nth(0).click();
    await p.waitForSelector('.kt-recipes .kt-tile');
    await settle();
    const tiles = () => p.locator('.kt-recipes .kt-tile').count();
    const total = await tiles();
    if (total < 190) bad(`Recipes shows ${total} tiles`);
    const perRow = await p.evaluate(() => {
      const t = [...document.querySelectorAll('.kt-recipes .kt-tile')].slice(0, 4).map((x) => x.getBoundingClientRect().top);
      return t.filter((y) => Math.abs(y - t[0]) < 2).length;
    });
    const wantRow = phone || w <= 560 ? 2 : 3;
    if (perRow !== wantRow) bad(`tiles per row = ${perRow} (want ${wantRow})`);
    if ((await p.locator('.kt-recipes .kt-tile-miss').count()) !== total) bad('missing-count badge not on every tile (something is ticked "I have it")');
    await shot('tiles');
    await cut('tiles');
    // one line of chips; ⌄ shows the rest
    const rowTops = await p.evaluate(() => [...new Set([...document.querySelectorAll('.kt-cats .kt-chip:not(.kt-chip-hide)')].map((x) => Math.round(x.getBoundingClientRect().top)))].length);
    if (rowTops !== 1) bad(`collapsed chips show ${rowTops} lines`);
    if (await p.locator('.kt-more-chips').count()) {
      await p.locator('.kt-more-chips').click();
      if (await p.locator('.kt-cats .kt-chip-hide').count()) bad('⌄ did not show every chip');
      await shot('chips-open');
    } else bad('no ⌄ (more chips) button - all 16 chips fit on one line?');
    const chip = (i) => p.locator('.kt-cats .kt-chip').nth(i);
    await chip(2).click(); // soups
    const soups = await tiles();
    await chip(4).click(); // + chicken = chicken soups
    const chSoups = await tiles();
    await chip(2).click(); // chicken only
    const chicken = await tiles();
    await chip(6).click(); // chicken or fish
    const chFish = await tiles();
    await chip(4).click(); // fish only
    const fish = await tiles();
    if (!(chSoups >= 1 && chSoups < soups && chSoups < chicken)) bad(`Soups + Chicken = ${chSoups} (soups ${soups}, chicken ${chicken}): should narrow`);
    if (chFish !== chicken + fish) bad(`Chicken + Fish = ${chFish}, want ${chicken} + ${fish} (either one)`);
    const savedCats = await p.evaluate(() => localStorage.getItem('bloom-kt-cats'));
    if (savedCats !== 'fish') bad(`picked chips not remembered: "${savedCats}"`);
    await chip(0).click(); // All
    if ((await tiles()) !== total) bad('"All" did not clear the chips');
    // 5d: search results say why they matched (name / ingredient / labels), words marked
    const search = p.locator('.kt-recipes .kt-search input');
    await search.fill(lang === 'he' ? 'קוטג' : 'cottage');
    await p.waitForSelector('.kt-found-row');
    if (await p.locator('.kt-recipes .kt-tile').count()) bad('search shows tiles instead of rows');
    const pills = await p.locator('.kt-found-row .kt-why-pill').allTextContents();
    if (!pills.some((x) => /In the name|בשם המנה/.test(x))) bad(`search "cottage": no "In the name" reason (${pills.slice(0, 3).join(' | ')})`);
    if (!pills.some((x) => /Has:|מכיל:/.test(x))) bad(`search "cottage": no "Has:" reason (${pills.slice(0, 3).join(' | ')})`);
    if (!(await p.locator('.kt-found-row mark').count())) bad('search: matched words are not marked');
    await shot('search-why');
    await cut('search-why');
    await search.fill(lang === 'he' ? 'חריף ערב' : 'hot dinner');
    await p.waitForTimeout(150);
    const hot = await p.locator('.kt-found-row').count();
    if (hot < 1) bad('search "hot dinner" found nothing');
    if ((await p.locator('.kt-found-row .kt-why-pill').count()) !== hot) bad('a search result has no "why" line');
    await shot('search-hot');
    await search.fill('');
    if ((await tiles()) !== total) bad('clearing the search did not bring the tiles back');
    await p.keyboard.press('Escape');
    // Taste: Italian only -> only Italian dishes; ✕ in Recipes removes it
    await p.locator('.kt-tools button').nth(3).click();
    await p.locator('.kt-taste .kt-chips').nth(0).locator('.kt-chip').nth(5).click(); // italian
    await saved('taste italian', (k) => k.cuisines?.join() === 'italian');
    await p.locator('.kt-taste .kt-chips').nth(1).locator('.kt-chip').nth(3).click(); // hot
    await saved('taste hot', (k) => k.spices?.join() === '2');
    await shot('taste');
    await cut('taste');
    await p.keyboard.press('Escape');
    await p.locator('.kt-tools button').nth(0).click();
    await p.waitForSelector('.kt-recipes .kt-taste-on');
    const both = await tiles();
    if (both > 3) bad(`Italian + Hot shows ${both} dishes`);
    await shot('taste-filtered');
    await p.locator('.kt-recipes .kt-taste-on .kt-chip').nth(1).locator('button').click(); // remove Hot
    await saved('hot removed', (k) => !k.spices?.length);
    const ital = await tiles();
    if (!(ital >= 5 && ital <= 12)) bad(`Italian only = ${ital} dishes`);
    await p.locator('.kt-recipes .kt-taste-on .kt-chip').nth(0).locator('button').click(); // remove Italian
    await saved('italian removed', (k) => !k.cuisines?.length);
    if ((await tiles()) !== total) bad('removing the taste chips did not bring every dish back');
    if (await p.locator('.kt-recipes .kt-taste-on').count()) bad('taste row still shown with no taste filters');
    await p.keyboard.press('Escape');

    // ---- 5b: my own Kitchen recipe shows in Food > My meals (+ Eat, opens the recipe)
    const myName = lang === 'he' ? 'שקשוקה של סבתא' : 'Grandma shakshuka';
    await p.evaluate(
      ([myName]) => {
        const d = JSON.parse(localStorage.getItem('bloom-data-v1'));
        const m = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
        d.health.push({ ...m('mine1'), kind: 'myrecipe', name: myName, servings: 2, time: 30, level: 1, meal: ['breakfast', 'dinner'], ing: [['egg', 220], ['tomato', 400], ['onion', 100], ['olive-oil', 10]], steps: ['Onion', 'Tomatoes', 'Eggs'] });
        d.health.push({ ...m('meal1'), kind: 'recipe', name: 'Yogurt bowl', label: 'meal', items: [{ text: 'Yogurt', grams: 200, kcal: 140, protein: 20, fat: 3, carbs: 10, sugars: 8, per100: { kcal: 70, protein: 10, fat: 1.5, carbs: 5 } }] });
        localStorage.setItem('bloom-data-v1', JSON.stringify(d));
        localStorage.setItem('bloom-health-tab', 'food');
      },
      [myName],
    );
    await p.reload();
    await p.waitForSelector('.hl-food-calm');
    await p.locator('.hl-food-calm .cl-list .cl-main').nth(2).click();
    await p.waitForSelector('.hl-meals-list li');
    await p.waitForTimeout(500); // recipes load
    const mealRows = await p.locator('.hl-meals-list li').count();
    if (mealRows !== 2) bad(`My meals shows ${mealRows} rows (want 2: a saved meal + my Kitchen recipe)`);
    const mine = p.locator('.hl-meals-list li', { hasText: myName });
    const small = (await mine.locator('small').textContent()) ?? '';
    if (!/Kitchen recipe|מתכון מהמטבח/.test(small)) bad(`My meals: Kitchen recipe line = "${small}"`);
    const yog = (await p.locator('.hl-meals-list li', { hasText: 'Yogurt bowl' }).locator('small').textContent()) ?? '';
    if (!/^(1 food|מאכל אחד) ·/.test(yog)) bad(`My meals: one-food meal says "${yog}"`);
    const kcal = Number(((await mine.locator('.hl-meals-kcal').textContent()) ?? '').replace(/[^\d]/g, ''));
    if (!(kcal > 150 && kcal < 600)) bad(`My meals: shakshuka kcal per meal = ${kcal}`);
    await shot('my-meals');
    await cut('my-meals');
    const cutMeals = await p.evaluate(detect, '.cl-win');
    for (const x of cutMeals) bad(`my meals: ${x}`);
    await mine.locator('.btn-primary').click();
    await p.waitForTimeout(400);
    const ate = await p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).health.filter((x) => x.kind === 'food' && x.productId === 'kitchen:my:mine1'));
    const pad = (x) => String(x).padStart(2, '0');
    const nowD = new Date();
    const todayIso = `${nowD.getFullYear()}-${pad(nowD.getMonth() + 1)}-${pad(nowD.getDate())}`;
    if (ate.length !== 1 || ate[0].date !== todayIso || Math.abs(ate[0].kcal - kcal) > 1) bad(`My meals "+ Eat" of my recipe: ${JSON.stringify(ate).slice(0, 300)} (row said ${kcal} kcal)`);
    await mine.locator('.hl-meals-name').click();
    await p.waitForSelector('.kt-view .kt-ing2');
    const title = await p.locator('.kt-view .modal-head').textContent();
    if (!title.includes(myName)) bad(`My meals: opened "${title}" instead of my recipe`);
    if (!(await p.locator('.kt-cooked').count())) bad('my recipe: "Cooked once" missing after eating it from My meals');
    await shot('my-recipe-view');
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape');
    // chips under the search bar
    await p.locator('.hl-tool').nth(1).click();
    const mealChip = p.locator('.hl-meal-chips .hl-meal-chip', { hasText: myName });
    if (!(await mealChip.count())) bad('My meals chips: my Kitchen recipe is missing');
    await shot('my-meals-chips');
    await ctx.close();
  }
  await b.close();
  console.log(problems.length ? problems.join('\n') : 'recipe-window: no problems found');
  process.exitCode = problems.length ? 1 : 0;
})();

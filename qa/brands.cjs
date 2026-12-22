// Kitchen brand window (phase 6, owner approved demo B, Dec 2026): ⓘ next to
// cottage cheese in the protein pancakes -> the product in the recipe, the
// healthier brand with its reasons, all brands as tiles, the tapped brand's
// label, "Use it" (saved per ingredient, changes the dish numbers), the
// pack sticker + brand in the ingredient row, and the Recipes search
// "Dishes | Products" switch. PC + phone, EN/HE, light/dark, medium/large.
// Shots: qa/shots/br-*. Usage: qa/run.sh brands.cjs
const { chromium } = require('playwright');
const path = require('path');
const { data: SAMPLE } = require('./sample-data.cjs');

const SHOTS = path.join(__dirname, 'shots');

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
      if (r.right > vw + 1 || r.left < -1) out.push('OFFSCREEN ' + id);
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible' && !['auto', 'scroll'].includes(cs.overflowX)) out.push('ELLIPSIS ' + id);
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const acs = getComputedStyle(a);
        if (['auto', 'scroll'].includes(acs.overflowY) || ['auto', 'scroll'].includes(acs.overflowX)) break;
        if (acs.overflowX === 'visible' && acs.overflowY === 'visible') continue;
        const ar = a.getBoundingClientRect();
        if ((acs.overflowY !== 'visible' && (r.bottom > ar.bottom + 1.5 || r.top < ar.top - 1.5)) || (acs.overflowX !== 'visible' && (r.right > ar.right + 1.5 || r.left < ar.left - 1.5))) {
          out.push('CUT ' + id);
          break;
        }
      }
    }
  return [...new Set(out)];
};

const RUNS = [
  ['pc', 'en', 'light', 'medium', 1280, 760],
  ['pc', 'he', 'dark', 'large', 900, 650],
  ['phone', 'en', 'light', 'medium', 412, 915],
  ['phone', 'he', 'dark', 'large', 360, 740],
  ['phone', 'he', 'light', 'large', 320, 640],
];

(async () => {
  const b = await chromium.launch();
  const problems = [];
  for (const [dev, lang, theme, size, w, h] of RUNS) {
    const phone = dev === 'phone';
    const he = lang === 'he';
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
    const shot = (name) => p.screenshot({ path: path.join(SHOTS, `br-${tag}-${String(++n).padStart(2, '0')}-${name}.png`) });
    const kitchen = () => p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).health.find((x) => x.kind === 'kitchen' && !x.deletedAt) ?? {});
    const saved = async (what, fn) => {
      for (let i = 0; i < 20; i++) {
        if (fn(await kitchen())) return true;
        await p.waitForTimeout(100);
      }
      bad(`not saved: ${what} ${JSON.stringify(await kitchen()).slice(0, 300)}`);
      return false;
    };
    const cut = async (name) => {
      for (const x of await p.evaluate(detect, '.pr-win, .kt-view, .kt-win')) bad(`${name}: ${x}`);
    };
    const settle = () =>
      p.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect?.target?.classList?.contains('modal') && a.effect.getTiming().iterations !== Infinity)
            .map((a) => a.finished.catch(() => {})),
        ),
      );
    /** The window's footer buttons are on screen and on top. */
    const reachable = async (name) => {
      const res = await p.evaluate(() =>
        [...document.querySelectorAll('.pr-win .modal-foot button, .pr-better .btn')].map((el) => {
          el.scrollIntoView({ block: 'nearest' }); // the "Healthier" card may be scrolled away after tapping a tile
          const r = el.getBoundingClientRect();
          const inside = r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 && r.width > 20;
          if (!inside) return `${el.textContent} off screen ${Math.round(r.left)},${Math.round(r.top)}`;
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return hit && (el === hit || el.contains(hit) || hit.closest('.toasts')) ? '' : `${el.textContent} covered by ${hit?.className}`;
        }),
      );
      for (const x of res.filter(Boolean)) bad(`${name}: button not reachable: ${x}`);
    };
    const cottageRow = p.locator('.kt-ing2 > li').nth(2);
    const kcalNow = async () => +(await p.locator('.kt-view .kt-nut b').first().textContent()).replace(/[^\d]/g, '');

    // ---- the recipe: cottage cheese shows its pack + brand
    await p.locator('.kt-tools button').nth(0).click();
    await p.locator('.kt-recipes input').fill(he ? 'פנקייק חלבון' : 'protein pancakes');
    await p.locator('.kt-recipes .kt-found-row').first().click();
    await p.waitForSelector('.kt-view .kt-ing2');
    await settle();
    if (!(await cottageRow.locator('.prod-art').count())) bad('cottage row has no pack sticker');
    const brandTxt = (await cottageRow.locator('.kt-ing-brand').textContent().catch(() => '')).trim();
    if (!(he ? /תנובה/ : /Tnuva/).test(brandTxt)) bad(`cottage row brand = "${brandTxt}"`);
    const k5 = await kcalNow();

    // ---- ⓘ = the brand window
    await cottageRow.locator('.kt-ing-btn').nth(0).click();
    await p.waitForSelector('.pr-win .pr-tile');
    await settle();
    await p.waitForTimeout(250);
    await shot('window');
    await cut('window');
    await reachable('window');
    const tiles = await p.locator('.pr-win .pr-tile').count();
    if (tiles !== 5) bad(`cottage has ${tiles} brand tiles (want 5)`);
    const curName = await p.locator('.pr-cur-text b').textContent();
    if (!(he ? /קוטג׳ 5% תנובה/ : /Tnuva Cottage cheese 5%/).test(curName)) bad(`"In this recipe" = "${curName}"`);
    const better = (await p.locator('.pr-better-text').textContent().catch(() => '')).trim();
    if (!(he ? /בריא יותר: קוטג׳ 3% תנובה/ : /Healthier: Tnuva Cottage cheese 3%/).test(better)) bad(`healthier card = "${better}"`);
    if (!(he ? /18 קלוריות פחות/ : /18 fewer kcal/).test(better)) bad(`healthier reason lacks the 18 kcal: "${better}"`);
    if (!(he ? /שומן רווי \(1\.8 מול 3\.25/ : /saturated fat \(1\.8 g vs 3\.25 g\)/).test(better)) bad(`healthier reason lacks sat fat 1.8 vs 3.25: "${better}"`);
    if ((await p.locator('.pr-badge.in').count()) !== 1 || (await p.locator('.pr-badge.better').count()) !== 1) bad('badges: want one "In recipe" + one "Healthier"');
    // the label of the product in use: exact numbers as printed
    const lbl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
    for (const want of ['95', '350', '3.25']) if (!lbl.includes(want)) bad(`label lacks ${want}: ${lbl.slice(0, 200)}`);
    if (!(await p.locator('.pr-win .modal-foot .pr-inuse').count())) bad('footer should say "In use" for the product in use');

    // ---- tap Tara: its label + "Use it"
    await p.locator('.pr-win .pr-tile').nth(4).click();
    const lblT = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
    if (!lblT.includes('380') || !(he ? /טרה/ : /Tara/).test(lblT)) bad(`Tara label wrong: ${lblT.slice(0, 200)}`);
    const meal = (await p.locator('.pr-meal').textContent()).replace(/\s+/g, ' ');
    if (!(he ? /מנה עם קוטג׳ 5% טרה/ : /Meal with Tara Cottage cheese 5%/).test(meal)) bad(`meal line = "${meal}"`);
    await shot('tara');
    await cut('tara');
    await reachable('tara');
    await p.locator('.pr-win .modal-foot .btn-primary').click();
    await saved('brand = Tara', (k) => k.brand?.cottage === 'tara-cottage-5');
    await p.waitForTimeout(200);
    if (!(await p.locator('.pr-win .modal-foot .pr-inuse').count())) bad('after "Use it" the footer should say "In use"');
    const cur2 = await p.locator('.pr-cur-text b').textContent();
    if (!(he ? /טרה/ : /Tara/).test(cur2)) bad(`"In this recipe" after Use it = "${cur2}"`);
    // healthier than Tara = Tnuva 3% (Nutri-Score B vs C), with the trade-offs said
    const better2 = (await p.locator('.pr-better-text').textContent().catch(() => '')).trim();
    if (!(he ? /קוטג׳ 3% תנובה/ : /Tnuva Cottage cheese 3%/).test(better2)) bad(`healthier than Tara = "${better2}"`);
    await p.locator('.pr-better .btn').click();
    await saved('brand = Tnuva 3%', (k) => k.brand?.cottage === 'tnuva-cottage-3');
    await shot('used-3');

    // ---- back in the recipe: name, brand and the dish numbers changed
    await p.keyboard.press('Escape');
    await p.waitForTimeout(250);
    if (!(await p.locator('.kt-view').count())) bad('Escape closed the recipe window too');
    const name3 = await cottageRow.locator('.kt-ing-name').textContent();
    if (!/3%/.test(name3)) bad(`row name after Tnuva 3% = "${name3}"`);
    const k3 = await kcalNow();
    // 125 g in 2 meals: 18 kcal less per 100 g -> about 11 kcal less a meal
    if (!(k5 - k3 >= 9 && k5 - k3 <= 13)) bad(`meal kcal ${k5} -> ${k3} (want about 11 less)`);
    await shot('recipe-3');
    await cut('recipe-3');

    // ---- the default again = no pick saved
    await cottageRow.locator('.kt-ing-btn').nth(0).click();
    await p.waitForSelector('.pr-win .pr-tile');
    await p.locator('.pr-win .pr-tile').nth(0).click();
    await p.locator('.pr-win .modal-foot .btn-primary').click();
    await saved('back to the default', (k) => !k.brand?.cottage);
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(250);

    // ---- Recipes search: Dishes | Products
    const search = p.locator('.kt-recipes .kt-search input');
    await search.fill(he ? 'שטראוס' : 'strauss');
    await p.waitForSelector('.kt-search-by');
    const dishes = await p.locator('.kt-recipes .kt-found-row').count();
    await p.locator('.kt-search-by [role=radio]').nth(1).click();
    await p.waitForSelector('.kt-found-row');
    const prods = await p.locator('.kt-recipes .kt-found-row').count();
    if (!(prods > dishes && prods >= 2)) bad(`Products search "strauss": ${prods} dishes (dishes mode ${dishes})`);
    const pill = (await p.locator('.kt-found-row .kt-why-pill').first().textContent()).trim();
    if (!(he ? /עם: קוטג׳ 5% שטראוס/ : /Uses: Strauss Cottage cheese 5%/).test(pill)) bad(`Products reason = "${pill}"`);
    await shot('products');
    await cut('products');
    await search.fill(he ? 'אין כזה מותג' : 'nosuchbrand');
    const hint = await p.locator('.kt-search-by .muted').textContent().catch(() => '');
    if (!(he ? /תנובה/ : /Tnuva/).test(hint)) bad(`no "brands so far" hint when nothing matches: "${hint}"`);

    // ---- milk (label per 100 ml; this Tnuva 1% carton doesn't print saturated fat) + yogurt
    await search.fill(he ? 'שיבולת שועל של לילה' : 'overnight oats');
    await p.waitForSelector('.kt-search-by');
    await p.locator('.kt-search-by [role=radio]').nth(0).click();
    await p.locator('.kt-recipes .kt-found-row').first().click();
    await p.waitForSelector('.kt-view .kt-ing2');
    await settle();
    const milkRow = p.locator('.kt-ing2 > li', { hasText: he ? 'חלב טרי 1%' : 'Fresh milk 1%' });
    if ((await milkRow.count()) !== 1) bad('overnight oats: no "Fresh milk 1%" row');
    else {
      await milkRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 4) bad(`milk has ${n} brand tiles (want 4)`);
      const lm = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!lm.includes(he ? 'ל-100 מ״ל' : 'Per 100 ml')) bad(`milk label not per 100 ml: ${lm.slice(0, 120)}`);
      if (!lm.includes('—') || !lm.includes('43') || !lm.includes('3.35')) bad(`Tnuva 1% label: want 43 kcal, 3.35 g protein and "—" for the unprinted value: ${lm.slice(0, 200)}`);
      if (await p.locator('.pr-better').count()) bad('nothing should be "healthier" than 1% milk');
      if (await p.locator('.pr-cur .hl-red').count()) bad('plain milk shows a red label (its packs have none)');
      await p.locator('.pr-win .pr-tile').nth(3).click();
      const ly = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!(he ? /קרגינן/ : /carrageenan/).test(ly) || !ly.includes('41')) bad(`Yotvata label: ${ly.slice(0, 220)}`);
      await shot('milk');
      await cut('milk');
      await reachable('milk');
      await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
    const yogRow = p.locator('.kt-ing2 > li', { hasText: he ? 'יוגורט ביו 3%' : 'Bio yogurt 3%' });
    if ((await yogRow.count()) !== 1) bad('overnight oats: no "Bio yogurt 3%" row');
    else {
      await yogRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`yogurt has ${n} brand tiles (want 3)`);
      await settle();
      await shot('yogurt');
      await cut('yogurt');
      await p.keyboard.press('Escape');
    }

    // ---- yellow cheese (Gilboa: annatto + E202 on its list) and mozzarella (healthier = Piraeus ball, no lactose "sugar" reason)
    const openRecipe = async (q) => {
      // Close the brand window and the recipe window (one Escape = the top window; wait for each to go).
      for (let k = 0; k < 5 && (await p.locator('.pr-win, .kt-view').count()); k++) {
        await p.keyboard.press('Escape');
        await p.waitForTimeout(400);
      }
      await search.fill(q);
      await p.waitForSelector('.kt-search-by');
      await p.locator('.kt-search-by [role=radio]').nth(0).click();
      await p.locator('.kt-recipes .kt-found-row').first().click();
      await p.waitForSelector('.kt-view .kt-ing2');
      await settle();
    };
    await openRecipe(he ? 'מקרוני וגבינה' : 'mac & cheese');
    const ycRow = p.locator('.kt-ing2 > li', { hasText: he ? 'גבינה צהובה 5% פרוסות' : 'Sliced yellow cheese 5%' });
    if ((await ycRow.count()) !== 1) bad('mac & cheese: no "Sliced yellow cheese 5%" row');
    else {
      await ycRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`yellow cheese has ${n} brand tiles (want 3)`);
      const lg = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!lg.includes('177') || !lg.includes('3.25') || !(he ? /אנאטו/ : /annatto/).test(lg)) bad(`Gilboa label: ${lg.slice(0, 220)}`);
      if ((await p.locator('.pr-cur .pr-chip.warn').count()) !== 2) bad('Gilboa: want 2 warning chips (colouring + preservative)');
      if ((await p.locator('.pr-cur .hl-red').count()) !== 1) bad('Gilboa: want 1 red label (sodium)');
      if (await p.locator('.pr-better').count()) bad('nothing should be "healthier" than Gilboa 5% (the Emek lists are unknown)');
      await shot('yellow');
      await cut('yellow');
      await reachable('yellow');
    }
    await openRecipe(he ? 'פיצה ביתית' : 'homemade pizza');
    const mzRow = p.locator('.kt-ing2 > li', { hasText: he ? 'פתיתי מוצרלה 22%' : 'Grated mozzarella 22%' });
    if ((await mzRow.count()) !== 1) bad('pizza: no "Grated mozzarella 22%" row');
    else {
      await mzRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`mozzarella has ${n} brand tiles (want 3)`);
      const better = p.locator('.pr-better');
      if (!(await better.count())) bad('mozzarella: no "healthier" card (want the Piraeus ball)');
      else {
        const bt = (await better.textContent()).replace(/\s+/g, ' ');
        if (!(he ? /פיראוס/ : /Piraeus/).test(bt) || !bt.includes('200') || !bt.includes('370')) bad(`mozzarella healthier card: ${bt.slice(0, 220)}`);
        if (/1\.3/.test(bt)) bad(`mozzarella healthier card names the lactose (1.3 g) as a reason: ${bt.slice(0, 220)}`);
      }
      await shot('mozzarella');
      await cut('mozzarella');
      await reachable('mozzarella');
      await p.keyboard.press('Escape');
    }
    // ---- tahini (5 brands; Al Arz has no red label, the healthier pick = Baraka whole-sesame; Har Bracha: red label, no fiber line)
    await openRecipe(he ? 'חומוס ביתי' : 'homemade hummus');
    const taRow = p.locator('.kt-ing2 > li', { hasText: he ? 'טחינה' : 'Tahini' });
    if ((await taRow.count()) !== 1) bad(`hummus: ${await taRow.count()} "tahini" rows (want 1)`);
    else {
      await taRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 5) bad(`tahini has ${n} brand tiles (want 5)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Al Arz tahini: its front has no red label');
      const lg = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!lg.includes('670') || !lg.includes('10.5') || !lg.includes('180') || !(he ? /שומשום/ : /Sesame/).test(lg)) bad(`Al Arz label: ${lg.slice(0, 220)}`);
      const better = p.locator('.pr-better');
      if (!(await better.count())) bad('tahini: no "healthier" card (want Baraka whole-sesame)');
      else {
        const bt = (await better.textContent()).replace(/\s+/g, ' ');
        if (!(he ? /בארכה/ : /Baraka/).test(bt) || !bt.includes('180') || !/\b20\b/.test(bt)) bad(`tahini healthier card: ${bt.slice(0, 220)}`);
      }
      await shot('tahini');
      await cut('tahini');
      await reachable('tahini');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'הר ברכה' : 'Har Bracha' }).click();
      await settle();
      const hb = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!hb.includes('699') || !hb.includes('220')) bad(`Har Bracha label: ${hb.slice(0, 220)}`);
      if (/fiber|סיבים/i.test(hb)) bad('Har Bracha label shows a fiber line (the pack prints none)');
      if ((await p.locator('.pr-label .hl-red').count()) !== 1) bad('Har Bracha: want 1 red label (saturated fat, as on its front)');
      await cut('tahini-hb');
      await p.keyboard.press('Escape');
    }
    // ---- olive oil (the same dish, 14 g): 5 brands, every label per 100 ml, all extra virgin with
    //      nearly the same numbers: no red label, Nutri-Score B (olive oil counts as 100% "fruit &
    //      veg" in Nutri-Score), no healthier pick; Jahshan = the default (its label has no sugars line)
    const ooRow = p.locator('.kt-ing2 > li', { hasText: he ? 'שמן זית' : 'Olive oil' });
    if ((await ooRow.count()) !== 1) bad(`hummus: ${await ooRow.count()} "olive oil" rows (want 1)`);
    else {
      if (!/השאן|Jahshan/.test(await ooRow.textContent())) bad('hummus: the olive oil row is not Jahshan');
      await ooRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 5) bad(`olive oil has ${n} brand tiles (want 5)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Jahshan olive oil: no red label (a single-ingredient oil)');
      if ((await p.locator('.pr-cur .pr-ns.g-b').count()) !== 1) bad('Jahshan olive oil: want Nutri-Score B (like the MoH olive oil)');
      if (await p.locator('.pr-better').count()) bad('olive oil: a "healthier" card (all five are about the same, want none)');
      const jl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!jl.includes(he ? 'ל-100 מ״ל' : 'Per 100 ml') || !jl.includes('828') || !jl.includes('92') || !jl.includes('—')) bad(`Jahshan label: ${jl.slice(0, 260)}`);
      await shot('olive-oil');
      await cut('olive-oil');
      await reachable('olive-oil');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'נריה' : 'Neria' }).click();
      await settle();
      const nl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!nl.includes('824') || !nl.includes('91.6') || !nl.includes('14.6')) bad(`Neria label: ${nl.slice(0, 260)}`);
      await cut('olive-oil-neria');
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Neria olive oil', (k) => k.brand?.['olive-oil'] === 'neria-olive-oil');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Neria olive oil in use: a "healthier" card (want none)');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'השאן' : 'Jahshan' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('olive oil back to Jahshan = the default', (k) => !k.brand?.['olive-oil']);
      await p.keyboard.press('Escape');
    }
    // ---- silan (2 brands, 100% dates: no red label, no healthier pick; Yad Mordechai prints no fiber line)
    await openRecipe(he ? 'פרגיות בסילאן' : 'Chicken thighs with silan');
    const siRow = p.locator('.kt-ing2 > li', { hasText: he ? 'סילאן' : 'Silan' });
    if ((await siRow.count()) !== 1) bad(`chicken thighs: ${await siRow.count()} "silan" rows (want 1)`);
    else {
      await siRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`silan has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('silan: 100% dates, its front has no red label');
      if (await p.locator('.pr-better').count()) bad('silan: a "healthier" card (both are the same Nutri-Score, want none)');
      const ym = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ym.includes('304') || !ym.includes('64') || !(he ? /מג׳הול/ : /Medjool/).test(ym)) bad(`Yad Mordechai silan label: ${ym.slice(0, 220)}`);
      if (/fiber|סיבים/i.test(ym)) bad('Yad Mordechai silan label shows a fiber line (the pack prints none)');
      await shot('silan');
      await cut('silan');
      await reachable('silan');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'קליית גת' : 'Kaliat Gat' }).click();
      await settle();
      const kg = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!kg.includes('304') || !kg.includes('73') || !/fiber|סיבים/i.test(kg)) bad(`Kaliat Gat silan label: ${kg.slice(0, 220)}`);
      await cut('silan-kg');
      await p.keyboard.press('Escape');
    }
    // ---- hummus (Tzabar = default, prints no fiber line; Shamir prints fiber; nothing healthier than Tzabar)
    await openRecipe(he ? 'חומוס עם מקלות ירקות' : 'Hummus with vegetable sticks');
    const huRow = p.locator('.kt-ing2 > li', { hasText: he ? 'חומוס' : 'Hummus' });
    if ((await huRow.count()) !== 1) bad(`veg sticks: ${await huRow.count()} "hummus" rows (want 1)`);
    else {
      await huRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`hummus has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Tzabar hummus: its front has no red label');
      if (await p.locator('.pr-better').count()) bad('hummus: a "healthier" card for Tzabar (want none)');
      const tz = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!tz.includes('185') || !tz.includes('395') || !tz.includes('7.9') || !(he ? /סורבט/ : /sorbate/).test(tz)) bad(`Tzabar hummus label: ${tz.slice(0, 260)}`);
      if (/fiber|סיבים/i.test(tz)) bad('Tzabar hummus label shows a fiber line (the pack prints none)');
      await shot('hummus');
      await cut('hummus');
      await reachable('hummus');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'שמיר' : 'Shamir' }).click();
      await settle();
      const sh = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sh.includes('272') || !sh.includes('219') || !sh.includes('4.7') || !/fiber|סיבים/i.test(sh)) bad(`Shamir hummus label: ${sh.slice(0, 260)}`);
      await cut('hummus-shamir');
      await p.keyboard.press('Escape');
    }
    // ---- peanut butter (Skippy = default: red sat-fat label by the rules; Shkedei Tavor = healthier;
    //      Shufersal: no photo of its ingredient list; B&D: peanuts only, no red label)
    await openRecipe(he ? 'תפוח עם חמאת בוטנים' : 'Apple with peanut butter');
    const pbRow = p.locator('.kt-ing2 > li', { hasText: he ? 'חמאת בוטנים' : 'Peanut butter' });
    if ((await pbRow.count()) !== 1) bad(`apple: ${await pbRow.count()} "peanut butter" rows (want 1)`);
    else {
      await pbRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 4) bad(`peanut butter has ${n} brand tiles (want 4)`);
      if ((await p.locator('.pr-cur .hl-red').count()) !== 1) bad('Skippy: want 1 red label (saturated fat)');
      const better = p.locator('.pr-better');
      if (!(await better.count()) || !(await better.textContent()).includes(he ? 'שקד תבור' : 'Shkedei Tavor')) bad('Skippy: the healthier pick should be Shkedei Tavor');
      const sk = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sk.includes('593') || !sk.includes('400') || !sk.includes('23') || !(he ? /מוקשה/ : /hydrogenated/).test(sk)) bad(`Skippy label: ${sk.slice(0, 260)}`);
      await shot('pb');
      await cut('pb');
      await reachable('pb');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'שופרסל' : 'Shufersal' }).click();
      await settle();
      const sf = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sf.includes('642') || !sf.includes('301') || !sf.includes('11.3')) bad(`Shufersal peanut butter label: ${sf.slice(0, 260)}`);
      if (!(await p.locator('.pr-label .pr-ing .muted').count())) bad('Shufersal peanut butter: its ingredient list is unknown, want the "not known" note');
      if ((await p.locator('.pr-label .hl-red').count()) !== 1) bad('Shufersal peanut butter: want 1 red label (saturated fat)');
      await shot('pb-shufersal');
      await cut('pb-shufersal');
      await p.locator('.pr-win .pr-tile', { hasText: 'B&D' }).click();
      await settle();
      const bdl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!bdl.includes('617') || !bdl.includes('7.1') || !(he ? /בוטנים \(100%\)/ : /Peanuts \(100%\)/).test(bdl)) bad(`B&D label: ${bdl.slice(0, 260)}`);
      if (await p.locator('.pr-label .hl-red').count()) bad('B&D: peanuts only, its front has no red label');
      await cut('pb-bd');
      await p.keyboard.press('Escape');
    }
    // ---- cornflakes (Telma = default: no red label, prints no saturated-fat line, nothing healthier;
    //      Kellogg's: red sodium label on its front -> Telma is its healthier pick; Rami Levy: sodium 400 is
    //      not ABOVE 400, so no red label)
    await openRecipe(he ? 'שניצל בתנור' : 'Oven-baked schnitzel');
    const cfRow = p.locator('.kt-ing2 > li', { hasText: he ? 'קורנפלקס' : 'Cornflakes' });
    if ((await cfRow.count()) !== 1) bad(`schnitzel: ${await cfRow.count()} "cornflakes" rows (want 1)`);
    else {
      await cfRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`cornflakes has ${n} brand tiles (want 3)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Telma cornflakes: its front has no red label');
      if (await p.locator('.pr-better').count()) bad('Telma cornflakes: a "healthier" card (want none)');
      const te = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!te.includes('375') || !te.includes('83.3') || !te.includes('—') || !(he ? /מתחלב/ : /emulsifier/i).test(te)) bad(`Telma cornflakes label: ${te.slice(0, 260)}`);
      await shot('cf');
      await cut('cf');
      await reachable('cf');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'קלוגס' : 'Kellogg' }).click();
      await settle();
      const ke = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ke.includes('378') || !ke.includes('452')) bad(`Kellogg's label: ${ke.slice(0, 260)}`);
      if ((await p.locator('.pr-label .hl-red').count()) !== 1) bad("Kellogg's: want 1 red label (sodium, as on its front)");
      await cut('cf-kelloggs');
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved("brand = Kellogg's", (k) => k.brand?.cornflakes === 'kelloggs-cornflakes');
      await p.waitForTimeout(200);
      const bt = (await p.locator('.pr-better-text').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /תלמה/ : /Telma/).test(bt)) bad(`healthier than Kellogg's = "${bt}"`);
      await shot('cf-kelloggs');
      await cut('cf-kelloggs-used');
      await p.locator('.pr-better .btn').click();
      await saved('cornflakes back to Telma = the default', (k) => !k.brand?.cornflakes);
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'רמי לוי' : 'Rami Levy' }).click();
      await settle();
      const rl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!rl.includes('374') || !rl.includes('400') || !rl.includes('9.2')) bad(`Rami Levy cornflakes label: ${rl.slice(0, 260)}`);
      if (await p.locator('.pr-label .hl-red').count()) bad('Rami Levy cornflakes: sodium 400 is not above 400, want no red label');
      await cut('cf-ramilevy');
      await p.keyboard.press('Escape');
    }
    // ---- white pita (2 bags; Eichut HaPita = default, prints no saturated-fat line; no healthier pick
    //      either way: one has less salt, the other more fiber)
    await openRecipe(he ? 'סביח בפיתה' : 'Classic sabich pita');
    const piRow = p.locator('.kt-ing2 > li', { hasText: he ? 'פיתות' : 'Pita' });
    if ((await piRow.count()) !== 1) bad(`sabich: ${await piRow.count()} "pita" rows (want 1)`);
    else {
      await piRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`pita has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Eichut HaPita pita: no red label');
      if (await p.locator('.pr-better').count()) bad('pita: a "healthier" card (want none: less salt vs more fiber)');
      const ei = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ei.includes('237') || !ei.includes('335') || !ei.includes('1000') || !ei.includes('—')) bad(`Eichut HaPita label: ${ei.slice(0, 260)}`);
      // pack size in the reader's language ("1000 g" showed as "g 1000" in Hebrew)
      const amt = (await p.locator('.pr-label .hl-label-amt').textContent()).trim();
      if (amt !== (he ? '1000 גרם' : '1000 g')) bad(`Eichut HaPita pack size "${amt}"`);
      // "meal 734 (−3)": the minus sign must sit LEFT of the number in Hebrew too (was "(3−)")
      const sign = await p.locator('.pr-win .pr-tile', { hasText: he ? 'ברנולי' : 'Bernoli' }).locator('.pr-diff bdi').evaluate((el) => {
        // one x per character (React may split "−" and "3" into two text nodes)
        const xs = [];
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let tn = w.nextNode(); tn; tn = w.nextNode())
          for (let i = 0; i < tn.length; i++) {
            const r = document.createRange();
            r.setStart(tn, i);
            r.setEnd(tn, i + 1);
            xs.push(r.getBoundingClientRect().left);
          }
        return { txt: el.textContent, ok: xs.length > 1 && xs[0] < xs[1] };
      }).catch((e) => ({ txt: String(e).slice(0, 80), ok: false }));
      if (sign.txt !== '−3' || !sign.ok) bad(`pita tile: meal difference "${sign.txt}" (want "−3" with the minus on the left)`);
      await shot('pita');
      await cut('pita');
      await reachable('pita');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'ברנולי' : 'Bernoli' }).click();
      await settle();
      const be = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!be.includes('234') || !be.includes('397') || !be.includes('1.8')) bad(`Bernoli pita label: ${be.slice(0, 260)}`);
      if (await p.locator('.pr-label .hl-red').count()) bad('Bernoli pita: no red label');
      await cut('pita-bernoli');
      await p.keyboard.press('Escape');
    }
    // ---- white flour (Dagan = default, Sugat): the same food -> no healthier pick; neither pack
    //      prints saturated fat ("—") or fiber (that row is left out)
    await openRecipe(he ? 'לביבות תפוחי אדמה' : 'Potato latkes');
    const flRow = p.locator('.kt-ing2 > li', { hasText: he ? 'קמח' : 'flour' });
    if ((await flRow.count()) !== 1) bad(`latkes: ${await flRow.count()} "flour" rows (want 1)`);
    else {
      if (!(he ? /דגן/ : /Dagan/).test(await flRow.textContent())) bad('latkes: the flour row is not Dagan');
      await flRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`flour has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-better').count()) bad('flour: a "healthier" card (want none: the same food)');
      const dg = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!dg.includes('347') || !dg.includes('74.3') || !dg.includes('10.2') || !dg.includes('—') || /Dietary fiber|סיבים/.test(dg)) bad(`Dagan flour label: ${dg.slice(0, 260)}`);
      const amt = (await p.locator('.pr-label .hl-label-amt').textContent()).trim();
      if (amt !== (he ? '1 ק״ג' : '1 kg')) bad(`Dagan flour pack size "${amt}"`);
      await shot('flour');
      await cut('flour');
      await reachable('flour');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'סוגת' : 'Sugat' }).click();
      await settle();
      const sg = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sg.includes('347') || !sg.includes('73.7') || !sg.includes('10.8')) bad(`Sugat flour label: ${sg.slice(0, 260)}`);
      await cut('flour-sugat');
      await p.keyboard.press('Escape');
    }
    // ---- labneh (Jacobs = default: no red label, the healthiest; Rama: red sodium label, and with Rama
    //      in use the healthier card = Jacobs: less salt + more protein, but more calories)
    await openRecipe(he ? 'פיתה לבנה וזעתר' : "Labneh & za'atar pita");
    const lbRow = p.locator('.kt-ing2 > li', { hasText: he ? 'לאבנה' : 'Labneh' });
    if ((await lbRow.count()) !== 1) bad(`labneh pita: ${await lbRow.count()} "labneh" rows (want 1)`);
    else {
      if (!(he ? /משק יעקבס/ : /Jacobs Farm/).test(await lbRow.textContent())) bad('labneh pita: the labneh row is not Jacobs Farm');
      await lbRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`labneh has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Jacobs labneh: no red label');
      if (await p.locator('.pr-better').count()) bad('Jacobs labneh: a "healthier" card (want none: it is the healthier one)');
      const jl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!jl.includes('105') || !jl.includes('240') || !jl.includes('12') || !(he ? /חלבוני חלב/ : /milk proteins/).test(jl)) bad(`Jacobs labneh label: ${jl.slice(0, 260)}`);
      const amt = (await p.locator('.pr-label .hl-label-amt').textContent()).trim();
      if (amt !== (he ? '500 גרם' : '500 g')) bad(`Jacobs labneh pack size "${amt}"`);
      await shot('labneh');
      await cut('labneh');
      await reachable('labneh');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'ראמה' : 'Rama' }).click();
      await settle();
      const rl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!rl.includes('81') || !rl.includes('450') || !(he ? /E1401/ : /E1401/).test(rl)) bad(`Rama labneh label: ${rl.slice(0, 260)}`);
      if ((await p.locator('.pr-label .hl-red').count()) !== 1) bad('Rama labneh: want 1 red label (sodium, as on its tub)');
      await cut('labneh-rama');
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Rama labneh', (k) => k.brand?.labneh === 'rama-labneh');
      await p.waitForTimeout(200);
      const bt = (await p.locator('.pr-better-text').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /משק יעקבס/ : /Jacobs Farm/).test(bt) || !bt.includes('240') || !bt.includes('450')) bad(`healthier than Rama labneh = "${bt}"`);
      await shot('labneh-rama');
      await cut('labneh-rama-used');
      await p.locator('.pr-better .btn').click();
      await saved('labneh back to Jacobs = the default', (k) => !k.brand?.labneh);
      await p.keyboard.press('Escape');
    }
    // ---- canned tuna (labels per 100 g DRAINED, shown so; Viliger = default, closest to the MoH tuna;
    //      StarKist = the healthier pick: less salt + more protein, but more calories; Filtuna: no
    //      pack size on its photos; "Use it" on the pick, then back to the default)
    await openRecipe(he ? 'סלט טונה' : 'Tuna salad');
    const tuRow = p.locator('.kt-ing2 > li', { hasText: he ? 'טונה' : 'tuna' });
    if ((await tuRow.count()) !== 1) bad(`tuna salad: ${await tuRow.count()} "tuna" rows (want 1)`);
    else {
      if (!(he ? /ויליגר/ : /Viliger/).test(await tuRow.textContent())) bad('tuna salad: the tuna row is not Viliger');
      await tuRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 4) bad(`tuna has ${n} brand tiles (want 4)`);
      // The search "Tuna salad" opens Tuna salad itself (240 g of tuna), not "Tuna pasta salad".
      const sub = (await p.locator('.pr-win .pr-sub').textContent()).replace(/\s+/g, ' ');
      if (!sub.includes('240')) bad(`"Tuna salad" search opened another dish: "${sub}"`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Viliger tuna: no red label');
      const drained = he ? /ל-100 גרם מסונן/ : /per 100 g drained/i;
      const vl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!vl.includes('94') || !vl.includes('280') || !vl.includes('22') || !drained.test(vl)) bad(`Viliger tuna label: ${vl.slice(0, 260)}`);
      const cur = (await p.locator('.pr-cur').textContent()).replace(/\s+/g, ' ');
      if (!drained.test(cur)) bad(`tuna "in this recipe" line: ${cur.slice(0, 200)}`);
      const bt = (await p.locator('.pr-better-text').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /סטארקיסט/ : /StarKist/).test(bt) || !bt.includes('170') || !bt.includes('280') || !drained.test(bt)) bad(`healthier than Viliger tuna = "${bt}"`);
      await shot('tuna');
      await cut('tuna');
      await reachable('tuna');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'פילטונה' : 'Filtuna' }).click();
      await settle();
      const fl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!fl.includes('98') || !fl.includes('395') || !fl.includes('23.2')) bad(`Filtuna label: ${fl.slice(0, 260)}`);
      if (await p.locator('.pr-label .hl-label-amt').count()) bad('Filtuna: no pack size on its photos (want no size pill)');
      await cut('tuna-filtuna');
      await p.locator('.pr-better .btn').click();
      await saved('brand = StarKist tuna', (k) => k.brand?.['tuna-can'] === 'starkist-tuna');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('StarKist tuna in use: a "healthier" card (want none)');
      await shot('tuna-starkist');
      await cut('tuna-starkist');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'ויליגר' : 'Viliger' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('tuna back to Viliger = the default', (k) => !k.brand?.['tuna-can']);
      await p.keyboard.press('Escape');
    }
    // ---- whole wheat bread (the same dish: 120 g; Duet = default, closest to the MoH bread;
    //      Lachmenu = the healthier pick: fewer kcal, more fiber + protein, but more salt; its
    //      label has no sugars line ("—"); neither pack shows a red label)
    const brRow = p.locator('.kt-ing2 > li', { hasText: he ? 'לחם' : 'bread' });
    if ((await brRow.count()) !== 1) bad(`tuna salad: ${await brRow.count()} "bread" rows (want 1)`);
    else {
      if (!(he ? /דואט/ : /Duet/).test(await brRow.textContent())) bad('tuna salad: the bread row is not Duet');
      await brRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`bread has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Duet bread: no red label (399 mg is not above 400)');
      const dl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!dl.includes('244') || !dl.includes('399') || !dl.includes('8.3')) bad(`Duet bread label: ${dl.slice(0, 260)}`);
      const bt = (await p.locator('.pr-better-text').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /לחמנו/ : /Lachmenu/).test(bt) || !bt.includes('13.1') || !bt.includes('495') || !bt.includes('399')) bad(`healthier than Duet bread = "${bt}"`);
      await shot('bread');
      await cut('bread');
      await reachable('bread');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'לחמנו' : 'Lachmenu' }).click();
      await settle();
      const ll = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ll.includes('172') || !ll.includes('495') || !ll.includes('14.1') || !ll.includes('13.1') || !ll.includes('—')) bad(`Lachmenu bread label: ${ll.slice(0, 300)}`);
      if (await p.locator('.pr-label .hl-red').count()) bad('Lachmenu bread: no red label on its panel');
      await cut('bread-lachmenu');
      await p.locator('.pr-better .btn').click();
      await saved('brand = Lachmenu bread', (k) => k.brand?.['bread-ww'] === 'lachmenu-bread-ww');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Lachmenu bread in use: a "healthier" card (want none)');
      await shot('bread-lachmenu');
      await cut('bread-lachmenu-used');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'דואט' : 'Duet' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('bread back to Duet = the default', (k) => !k.brand?.['bread-ww']);
      await p.keyboard.press('Escape');
    }
    // ---- rice (dry labels; 4 brands from the GS1 pack photos): Sugat = the default, no red label,
    //      Nutri-Score B, no sat-fat line ("—"); the pick = Daawat, only for its protein (8.7 vs 6.9).
    await openRecipe(he ? 'עוף ואורז בסיר אחד' : 'One-pot chicken & rice');
    const riRow = p.locator('.kt-ing2 > li', { hasText: he ? 'אורז' : 'rice' });
    if ((await riRow.count()) !== 1) bad(`chicken & rice: ${await riRow.count()} "rice" rows (want 1)`);
    else {
      if (!(he ? /סוגת/ : /Sugat/).test(await riRow.textContent())) bad('chicken & rice: the rice row is not Sugat');
      await riRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 4) bad(`rice has ${n} brand tiles (want 4)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Sugat rice: no red label');
      if ((await p.locator('.pr-cur .pr-ns.g-b').count()) !== 1) bad('Sugat rice: want Nutri-Score B');
      const sl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sl.includes('336') || !sl.includes('78.6') || !sl.includes('—')) bad(`Sugat rice label: ${sl.slice(0, 260)}`);
      const better = p.locator('.pr-better');
      if (!(await better.count())) bad('rice: no "healthier" card (want Daawat, more protein)');
      else {
        const bt = (await better.textContent()).replace(/\s+/g, ' ');
        if (!(he ? /דאוואט/ : /Daawat/).test(bt) || !bt.includes('8.7') || !bt.includes('6.9')) bad(`rice healthier card: ${bt.slice(0, 220)}`);
      }
      await shot('rice');
      await cut('rice');
      await reachable('rice');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'יסמין' : 'Jasmine' }).click();
      await settle();
      const jl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!jl.includes('358') || !jl.includes('8.5')) bad(`Shkedia rice label: ${jl.slice(0, 260)}`);
      await cut('rice-shkedia');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'סוגת' : 'Sugat' }).click();
      await settle();
      await p.locator('.pr-better .btn').click();
      await saved('brand = Daawat rice', (k) => k.brand?.rice === 'daawat-rice');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Daawat rice in use: a "healthier" card (want none)');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'סוגת' : 'Sugat' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('rice back to Sugat = the default', (k) => !k.brand?.rice);
      await p.keyboard.press('Escape');
    }
    // ---- dry pasta (3 brands; named "durum wheat pasta", not the shape): Barilla = the default,
    //      Nutri-Score A, no red label, no sat-fat line ("—"); no pick for Barilla, Barilla is the pick for Osem.
    await openRecipe(he ? 'ספגטי בולונז' : 'Spaghetti bolognese');
    const paRow = p.locator('.kt-ing2 > li', { hasText: he ? 'פסטה מחיטת דורום' : 'Durum wheat pasta' });
    if ((await paRow.count()) !== 1) bad(`bolognese: ${await paRow.count()} "pasta" rows (want 1)`);
    else {
      if (!(he ? /ברילה/ : /Barilla/).test(await paRow.textContent())) bad('bolognese: the pasta row is not Barilla');
      await paRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`pasta has ${n} brand tiles (want 3)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Barilla pasta: no red label');
      if ((await p.locator('.pr-cur .pr-ns.g-a').count()) !== 1) bad('Barilla pasta: want Nutri-Score A');
      if (await p.locator('.pr-better').count()) bad('Barilla pasta: a "healthier" card (want none)');
      const bl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!bl.includes('359') || !bl.includes('13') || !bl.includes('—')) bad(`Barilla label: ${bl.slice(0, 260)}`);
      await shot('pasta');
      await cut('pasta');
      await reachable('pasta');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'אסם' : 'Osem' }).click();
      await settle();
      const ol = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ol.includes('349') || !ol.includes('3.5')) bad(`Osem pasta label: ${ol.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Osem pasta', (k) => k.brand?.pasta === 'osem-pasta');
      await p.waitForTimeout(200);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /ברילה/ : /Barilla/).test(bt) || !bt.includes('13') || !bt.includes('11')) bad(`Osem in use: healthier card should name Barilla (protein 13 vs 11): ${bt.slice(0, 200)}`);
      await cut('pasta-osem');
      await p.locator('.pr-better .btn').click();
      await saved('pasta back to Barilla = the default', (k) => !k.brand?.pasta);
      await p.keyboard.press('Escape');
    }
    // ---- crushed tomatoes (the same dish, 800 g): Pri-Nir = the default, Mutti = the pick (less salt)
    const ctRow = p.locator('.kt-ing2 > li', { hasText: he ? 'פריניר' : 'Pri-Nir' });
    if ((await ctRow.count()) !== 1) bad(`bolognese: ${await ctRow.count()} Pri-Nir tomato rows (want 1)`);
    else {
      await ctRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`crushed tomatoes has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Pri-Nir tomatoes: no red label');
      const tl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!tl.includes('27') || !tl.includes('349')) bad(`Pri-Nir label: ${tl.slice(0, 260)}`);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /מוטי/ : /Mutti/).test(bt) || !bt.includes('120') || !bt.includes('349')) bad(`tomatoes healthier card: ${bt.slice(0, 220)}`);
      await shot('tomatoes');
      await cut('tomatoes');
      await reachable('tomatoes');
      await p.locator('.pr-better .btn').click();
      await saved('brand = Mutti tomatoes', (k) => k.brand?.['crushed-tomatoes'] === 'mutti-crushed');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Mutti in use: a "healthier" card (want none)');
      await cut('tomatoes-mutti');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'פריניר' : 'Pri-Nir' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('tomatoes back to Pri-Nir = the default', (k) => !k.brand?.['crushed-tomatoes']);
      await p.keyboard.press('Escape');
    }
    // ---- whole wheat couscous (2 brands): Couscous Mazon = the default, no pick for it; Mazon is the pick for Sugat.
    await openRecipe(he ? 'סלט קוסקוס צבעוני' : 'Colourful couscous salad');
    const ccRow = p.locator('.kt-ing2 > li', { hasText: he ? 'קוסקוס מלא' : 'Whole wheat couscous' });
    if ((await ccRow.count()) !== 1) bad(`couscous salad: ${await ccRow.count()} couscous rows (want 1)`);
    else {
      await ccRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`couscous has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Mazon couscous: no red label');
      if (await p.locator('.pr-better').count()) bad('Mazon couscous: a "healthier" card (want none)');
      const ml = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ml.includes('357') || !ml.includes('8.2') || !ml.includes('—')) bad(`Mazon label: ${ml.slice(0, 260)}`);
      await shot('couscous');
      await cut('couscous');
      await reachable('couscous');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'סוגת' : 'Sugat' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Sugat couscous', (k) => k.brand?.['couscous-ww'] === 'sugat-couscous-ww');
      await p.waitForTimeout(200);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /מזון/ : /Mazon/).test(bt) || !bt.includes('8.2') || !bt.includes('6.7')) bad(`Sugat in use: healthier card should name Mazon (fiber 8.2 vs 6.7): ${bt.slice(0, 220)}`);
      await cut('couscous-sugat');
      await p.locator('.pr-better .btn').click();
      await saved('couscous back to Mazon = the default', (k) => !k.brand?.['couscous-ww']);
      await p.keyboard.press('Escape');
    }
    // ---- green olives (3 brands, per 100 g drained, red sodium label on each): Motola = the default
    //      and the pick for the other two (less kcal + sat fat).
    await openRecipe(he ? 'סלט יווני עם פטה' : 'Greek salad with feta');
    const olRow = p.locator('.kt-ing2 > li', { hasText: he ? 'זיתים ירוקים' : 'green olives' });
    if ((await olRow.count()) !== 1) bad(`greek salad: ${await olRow.count()} olive rows (want 1)`);
    else {
      await olRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`olives have ${n} brand tiles (want 3)`);
      if ((await p.locator('.pr-cur .hl-red').count()) !== 1) bad('Motola olives: want 1 red label (sodium)');
      if (await p.locator('.pr-better').count()) bad('Motola olives: a "healthier" card (want none)');
      const ml = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ml.includes('117') || !ml.includes('1200') && !ml.includes('1,200')) bad(`Motola label: ${ml.slice(0, 260)}`);
      if (!(he ? /מסונן|סינון/ : /drained/i).test(ml)) bad(`olive label should say drained: ${ml.slice(0, 200)}`);
      await shot('olives');
      await cut('olives');
      await reachable('olives');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'בית השיטה' : 'Beit HaShita' }).click();
      await settle();
      const bl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!bl.includes('174') || !bl.includes('17')) bad(`Beit HaShita label: ${bl.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Beit HaShita olives', (k) => k.brand?.olives === 'beithashita-olives');
      await p.waitForTimeout(200);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /מוטולה/ : /Motola/).test(bt) || !bt.includes('2.3') || !bt.includes('4')) bad(`Beit HaShita in use: healthier card should name Motola (sat fat 2.3 vs 4): ${bt.slice(0, 220)}`);
      await cut('olives-bh');
      await p.locator('.pr-better .btn').click();
      await saved('olives back to Motola = the default', (k) => !k.brand?.olives);
      await p.keyboard.press('Escape');
    }
    // ---- canola oil (3 brands, per 100 ml): Milomor = the default; all B, no red label, no pick.
    await openRecipe(he ? 'עוף ואורז בסיר אחד' : 'One-pot chicken & rice');
    const coRow = p.locator('.kt-ing2 > li', { hasText: he ? 'שמן קנולה' : 'canola oil' });
    if ((await coRow.count()) !== 1) bad(`chicken & rice: ${await coRow.count()} canola rows (want 1)`);
    else {
      await coRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`canola has ${n} brand tiles (want 3)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Milomor canola: no red label');
      if ((await p.locator('.pr-cur .pr-ns.g-b').count()) !== 1) bad('Milomor canola: want Nutri-Score B');
      if (await p.locator('.pr-better').count()) bad('Milomor canola: a "healthier" card (want none)');
      const cl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!cl.includes('828') || !cl.includes('92') || !cl.includes('—')) bad(`Milomor label: ${cl.slice(0, 260)}`);
      if (!(he ? /מ״ל|מ"ל/ : /100 ml/).test(cl)) bad(`canola label should be per 100 ml: ${cl.slice(0, 200)}`);
      await shot('canola');
      await cut('canola');
      await reachable('canola');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'ויליפוד' : 'Willi-Food' }).click();
      await settle();
      const wl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!wl.includes('824') || !wl.includes('91.6')) bad(`Willi-Food label: ${wl.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Willi-Food canola', (k) => k.brand?.['canola-oil'] === 'willifood-canola');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Willi-Food canola in use: a "healthier" card (want none)');
      await cut('canola-wf');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'מילומור' : 'Milomor' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('canola back to Milomor = the default', (k) => !k.brand?.['canola-oil']);
      await p.keyboard.press('Escape');
    }
    // ---- Dijon mustard (3 brands, red sodium label on each, all Nutri-Score E): Reine de Dijon = the
    //      default; no pick (Maille's 2000 vs 2400 mg sodium doesn't change the score).
    await openRecipe(he ? 'חזה הודו בחרדל וסילאן' : 'Turkey breast in mustard & silan');
    const muRow = p.locator('.kt-ing2 > li', { hasText: he ? 'חרדל' : 'Dijon mustard' });
    if ((await muRow.count()) !== 1) bad(`turkey: ${await muRow.count()} mustard rows (want 1)`);
    else {
      await muRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`mustard has ${n} brand tiles (want 3)`);
      if ((await p.locator('.pr-cur .hl-red').count()) !== 1) bad('Reine de Dijon: want 1 red label (sodium)');
      if ((await p.locator('.pr-cur .pr-ns.g-e').count()) !== 1) bad('Reine de Dijon: want Nutri-Score E');
      if (await p.locator('.pr-better').count()) bad('Reine de Dijon: a "healthier" card (want none)');
      const rl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!rl.includes('150') || !rl.includes('4.4') || !rl.includes('2400') && !rl.includes('2,400')) bad(`Reine label: ${rl.slice(0, 260)}`);
      await shot('mustard');
      await cut('mustard');
      await reachable('mustard');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'מאיי' : 'Maille' }).click();
      await settle();
      const ml = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ml.includes('143') || !ml.includes('3.8') || !ml.includes('2000') && !ml.includes('2,000')) bad(`Maille label: ${ml.slice(0, 260)}`);
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'הלמנס' : 'Hellmann' }).click();
      await settle();
      const hl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!hl.includes('140') || !hl.includes('10.2')) bad(`Hellmann's label: ${hl.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved("brand = Hellmann's mustard", (k) => k.brand?.mustard === 'hellmanns-mustard');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad("Hellmann's mustard in use: a \"healthier\" card (want none)");
      await cut('mustard-hl');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'רן דה' : 'Reine' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('mustard back to Reine de Dijon = the default', (k) => !k.brand?.mustard);
      await p.keyboard.press('Escape');
    }
    // ---- light mayonnaise (2 brands): Hellmann's = the default (the MoH entry), red sodium label;
    //      Master Chef = the pick (Nutri-Score C vs D: less salt + sat fat, but more sugar + kcal).
    await openRecipe(he ? 'סלט תפוחי אדמה' : 'Potato salad');
    const myRow = p.locator('.kt-ing2 > li', { hasText: he ? 'מיונז' : 'mayonnaise' });
    if ((await myRow.count()) !== 1) bad(`potato salad: ${await myRow.count()} mayo rows (want 1)`);
    else {
      await myRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`light mayo has ${n} brand tiles (want 2)`);
      if ((await p.locator('.pr-cur .hl-red').count()) !== 1) bad("Hellmann's light: want 1 red label (sodium)");
      const hl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!hl.includes('240') || !hl.includes('23') || !hl.includes('740')) bad(`Hellmann's light label: ${hl.slice(0, 260)}`);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /מאסטר שף/ : /Master Chef/).test(bt) || !bt.includes('391') || !bt.includes('740')) bad(`Hellmann's light: healthier card should name Master Chef (sodium 391 vs 740): ${bt.slice(0, 260)}`);
      await shot('mayo');
      await cut('mayo');
      await reachable('mayo');
      await p.locator('.pr-better .btn').click();
      await saved('brand = Master Chef light mayo', (k) => k.brand?.['mayo-light'] === 'masterchef-mayo-light');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Master Chef light in use: a "healthier" card (want none)');
      if (await p.locator('.pr-cur .hl-red').count()) bad('Master Chef light: no red label');
      await cut('mayo-mc');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'הלמנס' : 'Hellmann' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved("light mayo back to Hellmann's = the default", (k) => !k.brand?.['mayo-light']);
      await p.keyboard.press('Escape');
    }
    // ---- breadcrumbs (3 brands, no red labels): Osem = the default (the MoH entry) and the pick for
    //      Sugat + Master Chef (less salt, no added colour, more protein).
    await openRecipe(he ? 'שניצל בתנור' : 'Oven-baked schnitzel');
    const bcRow = p.locator('.kt-ing2 > li', { hasText: he ? 'פירורי לחם' : 'Breadcrumbs' });
    if ((await bcRow.count()) !== 1) bad(`schnitzel: ${await bcRow.count()} breadcrumb rows (want 1)`);
    else {
      await bcRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`breadcrumbs have ${n} brand tiles (want 3)`);
      if (await p.locator('.pr-cur .hl-red').count()) bad('Osem breadcrumbs: no red label');
      if (await p.locator('.pr-better').count()) bad('Osem breadcrumbs: a "healthier" card (want none)');
      const ol = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ol.includes('372') || !ol.includes('210') || !ol.includes('—')) bad(`Osem breadcrumbs label: ${ol.slice(0, 260)}`);
      await shot('breadcrumbs');
      await cut('breadcrumbs');
      await reachable('breadcrumbs');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'סוגת' : 'Sugat' }).click();
      await settle();
      const sl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sl.includes('384') || !sl.includes('390') || !sl.includes('3.7')) bad(`Sugat breadcrumbs label: ${sl.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Sugat breadcrumbs', (k) => k.brand?.breadcrumbs === 'sugat-breadcrumbs');
      await p.waitForTimeout(200);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /אסם/ : /Osem/).test(bt) || !bt.includes('210') || !bt.includes('390')) bad(`Sugat in use: healthier card should name Osem (sodium 210 vs 390): ${bt.slice(0, 220)}`);
      await cut('breadcrumbs-sugat');
      await p.locator('.pr-better .btn').click();
      await saved('breadcrumbs back to Osem = the default', (k) => !k.brand?.breadcrumbs);
      await p.keyboard.press('Escape');
    }
    // ---- butter (3 bricks): Tnuva = the default (red sat-fat label on its front), Valio = the
    //      healthier pick for Tnuva + Euro (less saturated fat; no red label on its pack).
    await openRecipe(he ? 'פנקייק' : 'Pancakes');
    const buRow = p.locator('.kt-ing2 > li', { hasText: he ? 'חמאה' : 'Butter' });
    if ((await buRow.count()) !== 1) bad(`pancakes: ${await buRow.count()} butter rows (want 1)`);
    else {
      await buRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`butter has ${n} brand tiles (want 3)`);
      if ((await p.locator('.pr-label .hl-red').count()) !== 1) bad('Tnuva butter: want 1 red label (sat fat)');
      const tl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!tl.includes('734') || !tl.includes('52.7')) bad(`Tnuva butter label: ${tl.slice(0, 260)}`);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /ואליו/ : /Valio/).test(bt) || !bt.includes('48') || !bt.includes('52.7')) bad(`Tnuva butter: healthier card should name Valio (sat fat 48 vs 52.7): ${bt.slice(0, 220)}`);
      await shot('butter');
      await cut('butter');
      await reachable('butter');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'ואליו' : 'Valio' }).click();
      await settle();
      const vl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!vl.includes('731') || !vl.includes('48') || !vl.includes('—')) bad(`Valio butter label: ${vl.slice(0, 260)}`);
      if (await p.locator('.pr-label .hl-red').count()) bad('Valio butter: no red label on its pack');
      await cut('butter-valio');
      await p.locator('.pr-better .btn').click();
      await saved('brand = Valio butter', (k) => k.brand?.butter === 'valio-butter');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Valio in use: a "healthier" card (want none)');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'תנובה' : 'Tnuva' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('butter back to Tnuva = the default', (k) => !k.brand?.butter);
      await p.keyboard.press('Escape');
    }
    // ---- quinoa (2 bags, no red labels, no pick: Sugat has fewer kcal + more fiber, HaNamal more protein)
    await openRecipe(he ? 'קערת קינואה ועוף' : 'Chicken quinoa bowl');
    const quRow = p.locator('.kt-ing2 > li', { hasText: he ? 'קינואה' : 'Quinoa' });
    if ((await quRow.count()) !== 1) bad(`quinoa bowl: ${await quRow.count()} quinoa rows (want 1)`);
    else {
      await quRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`quinoa has ${n} brand tiles (want 2)`);
      if (await p.locator('.pr-label .hl-red').count()) bad('HaNamal quinoa: no red label');
      if (await p.locator('.pr-better').count()) bad('HaNamal quinoa: a "healthier" card (want none)');
      const hl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!hl.includes('380') || !hl.includes('0.7') || !hl.includes('—')) bad(`HaNamal quinoa label: ${hl.slice(0, 260)}`);
      await shot('quinoa');
      await cut('quinoa');
      await reachable('quinoa');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'סוגת' : 'Sugat' }).click();
      await settle();
      const sl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sl.includes('352') || !sl.includes('8.3')) bad(`Sugat quinoa label: ${sl.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Sugat quinoa', (k) => k.brand?.quinoa === 'sugat-quinoa');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Sugat quinoa in use: a "healthier" card (want none)');
      await cut('quinoa-sugat');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'הנמל' : 'HaNamal' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('quinoa back to HaNamal = the default', (k) => !k.brand?.quinoa);
      await p.keyboard.press('Escape');
    }
    // ---- coconut cream (3 packs, red sat-fat label on each): Master Chef carton = the default
    //      (nothing added), the light can = the pick for both others (half the kcal + sat fat),
    //      and the card says its trade-offs (a preservative, more additives).
    await openRecipe(he ? 'מרק דלעת וג׳ינג׳ר' : 'Pumpkin & ginger soup');
    const cocoRow = p.locator('.kt-ing2 > li', { hasText: he ? 'קוקוס' : 'oconut' });
    if ((await cocoRow.count()) !== 1) bad(`pumpkin soup: ${await cocoRow.count()} coconut rows (want 1)`);
    else {
      await cocoRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`coconut cream has ${n} brand tiles (want 3)`);
      if ((await p.locator('.pr-label .hl-red').count()) !== 1) bad('Master Chef coconut: want 1 red label (sat fat)');
      const ml = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!ml.includes('177') || !ml.includes('15') || !ml.includes('GS1') || ml.includes('Open Food Facts')) bad(`Master Chef coconut label (source = GS1 photos): ${ml.slice(0, 260)}`);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /לייט/ : /Light/).test(bt) || !bt.includes('6.9') || !(he ? /משמר/ : /preservative/).test(bt)) bad(`coconut carton: healthier card should name the light can (6.9 vs 15, but a preservative): ${bt.slice(0, 260)}`);
      await shot('coconut');
      await cut('coconut');
      await reachable('coconut');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'טעמי אסיה' : 'Taste of Asia' }).click();
      await settle();
      const tl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!tl.includes('174') || !tl.includes('2.9')) bad(`Taste of Asia label: ${tl.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Taste of Asia', (k) => k.brand?.['coconut-milk'] === 'tasteofasia-coconut');
      await p.waitForTimeout(200);
      const bt2 = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /לייט/ : /Light/).test(bt2) || !(he ? /תוספים/ : /additives/).test(bt2) || (he ? /משמר/ : /preservative/).test(bt2)) bad(`Taste of Asia in use: card should name the light can, "more additives", no preservative note (both have one): ${bt2.slice(0, 260)}`);
      await cut('coconut-asia');
      await p.locator('.pr-win .pr-tile', { hasText: '17-18' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('coconut back to the carton = the default', (k) => !k.brand?.['coconut-milk']);
      await p.keyboard.press('Escape');
    }
    // ---- margarine (3 bricks): Blue Band "מחמאה" = the default (red sat-fat label), Mazola = the pick
    //      for both others (less saturated fat), Shimrit = no red label printed on its pack.
    await openRecipe(he ? 'עוגיות טחינה' : 'Tahini cookies');
    const mgRow = p.locator('.kt-ing2 > li', { hasText: he ? 'מרגרינה' : 'argarine' });
    if ((await mgRow.count()) !== 1) bad(`tahini cookies: ${await mgRow.count()} margarine rows (want 1)`);
    else {
      await mgRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`margarine has ${n} brand tiles (want 3)`);
      if ((await p.locator('.pr-label .hl-red').count()) !== 1) bad('Blue Band margarine: want 1 red label (sat fat)');
      const bl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!bl.includes('720') || !bl.includes('35.5') || !bl.includes('76')) bad(`Blue Band margarine label: ${bl.slice(0, 260)}`);
      const bt = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /מזולה/ : /Mazola/).test(bt) || !bt.includes('30.8') || !bt.includes('35.5')) bad(`Blue Band: healthier card should name Mazola (sat fat 30.8 vs 35.5): ${bt.slice(0, 220)}`);
      await shot('margarine');
      await cut('margarine');
      await reachable('margarine');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'שמרית' : 'Shimrit' }).click();
      await settle();
      const sl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sl.includes('720') || !sl.includes('36') || !sl.includes('—')) bad(`Shimrit label: ${sl.slice(0, 260)}`);
      if (await p.locator('.pr-label .hl-red').count()) bad('Shimrit: no red label printed on its pack');
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Shimrit', (k) => k.brand?.margarine === 'shimrit-margarine');
      await p.waitForTimeout(200);
      await cut('margarine-shimrit');
      await p.locator('.pr-better .btn').click();
      await saved('brand = Mazola (the pick)', (k) => k.brand?.margarine === 'mazola-margarine');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Mazola in use: a "healthier" card (want none)');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'מחמאה' : "Mahma'a" }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('margarine back to Blue Band = the default', (k) => !k.brand?.margarine);
      await p.keyboard.press('Escape');
    }

    // ---- soy drink (3 cartons, per 100 ml): Alternative Simple = the default and the pick for both others.
    await openRecipe(he ? 'פודינג צ׳יה (פרווה)' : 'Chia pudding (parve)');
    const sdRow = p.locator('.kt-ing2 > li', { hasText: he ? 'משקה סויה' : 'oy drink' });
    if ((await sdRow.count()) !== 1) bad(`chia pudding: ${await sdRow.count()} soy drink rows (want 1)`);
    else {
      await sdRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`soy drink has ${n} brand tiles (want 3)`);
      if (await p.locator('.pr-label .hl-red').count()) bad('soy drink: no red label on any carton');
      const sl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!sl.includes('32') || !sl.includes('1.7') || !sl.includes('30')) bad(`Alternative Simple label: ${sl.slice(0, 260)}`);
      if (await p.locator('.pr-better').count()) bad('Alternative Simple (the default) shows a "healthier" card (want none)');
      await shot('soy');
      await cut('soy');
      await reachable('soy');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'בריסטה' : 'Barista' }).click();
      await settle();
      const al = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!al.includes('46') || !al.includes('2.5') || !al.includes('43')) bad(`Alpro label: ${al.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Alpro', (k) => k.brand?.['soy-drink'] === 'alpro-barista-soy');
      await p.waitForTimeout(200);
      const ab = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /SIMPLE/ : /Simple/).test(ab)) bad(`Alpro in use: the healthier card should name Alternative Simple: ${ab.slice(0, 220)}`);
      await cut('soy-alpro');
      await p.locator('.pr-better .btn').click();
      await saved('soy drink back to Alternative Simple = the default', (k) => !k.brand?.['soy-drink']);
      await p.keyboard.press('Escape');
    }

    // ---- parmesan (3 packs, two red labels each): Euro Parmigiano Reggiano = the default (no pick);
    //      Zanelli (milk + vegetable fat, named so) = the pick for Tnuva's flakes (less salt, no preservatives).
    await openRecipe(he ? 'פסטה עגבניות ומוצרלה' : 'Tomato pasta with mozzarella');
    const pmRow = p.locator('.kt-ing2 > li', { hasText: he ? 'פרמג' : 'armigiano' });
    if ((await pmRow.count()) !== 1) bad(`tomato pasta: ${await pmRow.count()} parmesan rows (want 1)`);
    else {
      await pmRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 3) bad(`parmesan has ${n} brand tiles (want 3)`);
      if ((await p.locator('.pr-label .hl-red').count()) !== 2) bad('Euro parmesan: want 2 red labels (sat fat, sodium)');
      const el = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!el.includes('402') || !el.includes('650') || !el.includes('20')) bad(`Euro parmesan label: ${el.slice(0, 260)}`);
      if (await p.locator('.pr-better').count()) bad('Euro parmesan (the default): a "healthier" card (want none)');
      await shot('parmesan');
      await cut('parmesan');
      await reachable('parmesan');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'גבע' : 'Geva' }).click();
      await settle();
      const tl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!tl.includes('335') || !tl.includes('1,020')) bad(`Tnuva Geva label: ${tl.slice(0, 260)}`);
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('brand = Tnuva Geva', (k) => k.brand?.parmesan === 'tnuva-geva-parmesan');
      await p.waitForTimeout(200);
      const zb = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /שומן צמחי/ : /vegetable fat/).test(zb) || !zb.includes('1,020')) bad(`Tnuva flakes: the healthier card should name Zanelli (milk + vegetable fat) and 1020 mg salt: ${zb.slice(0, 260)}`);
      await cut('parmesan-tnuva');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'רג׳אנו' : 'Reggiano' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('parmesan back to Euro = the default', (k) => !k.brand?.parmesan);
      await p.keyboard.press('Escape');
    }

    // ---- puff pastry (2 packs, red sat-fat label): Yinon = the default, Maadanot = the pick.
    await openRecipe(he ? 'בורקס תפוחי אדמה' : 'Potato bourekas');
    const ppRow = p.locator('.kt-ing2 > li', { hasText: he ? 'בצק עלים' : 'uff pastry' });
    if ((await ppRow.count()) !== 1) bad(`potato bourekas: ${await ppRow.count()} puff pastry rows (want 1)`);
    else {
      await ppRow.locator('.kt-ing-btn').nth(0).click();
      await p.waitForSelector('.pr-win .pr-tile');
      await settle();
      const n = await p.locator('.pr-win .pr-tile').count();
      if (n !== 2) bad(`puff pastry has ${n} brand tiles (want 2)`);
      if ((await p.locator('.pr-label .hl-red').count()) !== 1) bad('Yinon puff pastry: want 1 red label (sat fat)');
      const yl = (await p.locator('.pr-label').textContent()).replace(/\s+/g, ' ');
      if (!yl.includes('392') || !yl.includes('11.9') || !yl.includes('379')) bad(`Yinon label: ${yl.slice(0, 260)}`);
      const mb = (await p.locator('.pr-better').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!(he ? /מעדנות/ : /Maadanot/).test(mb) || !mb.includes('10.8') || !mb.includes('11.9')) bad(`Yinon: the healthier card should name Maadanot (sat fat 10.8 vs 11.9): ${mb.slice(0, 220)}`);
      await shot('puff');
      await cut('puff');
      await reachable('puff');
      await p.locator('.pr-better .btn').click();
      await saved('brand = Maadanot (the pick)', (k) => k.brand?.['puff-pastry'] === 'maadanot-puff');
      await p.waitForTimeout(200);
      if (await p.locator('.pr-better').count()) bad('Maadanot in use: a "healthier" card (want none)');
      await p.locator('.pr-win .pr-tile', { hasText: he ? 'ינון' : 'Yinon' }).click();
      await settle();
      await p.locator('.pr-win .modal-foot .btn-primary').click();
      await saved('puff pastry back to Yinon = the default', (k) => !k.brand?.['puff-pastry']);
      await p.keyboard.press('Escape');
    }
    await ctx.close();
  }
  await b.close();
  if (problems.length) {
    console.log('brands: PROBLEMS\n' + problems.join('\n'));
    process.exitCode = 1;
  } else console.log('brands: all good (' + RUNS.length + ' runs)');
})();

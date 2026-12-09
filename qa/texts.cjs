// Phase-2 texts (Dec 2026): every place whose wording changed is opened on
// PC and phone, EN + HE, medium + large text, and checked for cut / hidden
// text. Shots: qa/shots/tx-*. Usage: qa/run.sh texts.cjs
const { chromium } = require('playwright');
const { data: SAMPLE } = require('./sample-data.cjs');

const detect = (root) => {
  const out = [];
  const vw = innerWidth;
  const scope = root ? document.querySelectorAll(root) : [document.body];
  for (const top of scope)
    for (const el of top.querySelectorAll('*')) {
      if (el.closest('.season-layer, .sticker-layer, .sr-only')) continue;
      if (el instanceof SVGElement) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('').trim();
      if (!txt) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const id = `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className ?? '').split(' ')[0]} "${txt.slice(0, 30)}"`;
      // (inside a strip that scrolls sideways, like the settings tabs, that's by design)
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

const RUNS = [];
for (const lang of ['en', 'he'])
  for (const size of ['medium', 'large']) {
    RUNS.push(['pc', lang, size, 1280, 720], ['pc', lang, size, 900, 650]);
    RUNS.push(['phone', lang, size, 320, 640], ['phone', lang, size, 412, 915]);
  }

(async () => {
  const b = await chromium.launch();
  const problems = [];
  const seen = new Set();
  for (const [dev, lang, size, w, h] of RUNS) {
    const phone = dev === 'phone';
    const tag = `${dev}-${lang}-${size}-${w}`;
    const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => problems.push(`${tag}: page error ${e.message}`));
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    const reset = async (tab, htab = 'today') => {
      await p.evaluate(
        ([d, lang, size, tab, htab]) => {
          const pad = (n) => String(n).padStart(2, '0');
          const n = new Date();
          const date = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
          const m = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
          d = JSON.parse(JSON.stringify(d));
          d.health = [
            // floor case: female 50, 155 cm, 50 kg, lose fast -> "safe minimum 1200"
            { ...m('pr'), kind: 'profile', age: 50, sex: 'female', heightCm: 155, weightKg: 50, activity: 'sedentary', exerciseMin: 0, hot: 'no', fluidLimit: false, fluidLimitMl: null, glassMl: 250, ibdType: null, ibdLocation: '', ibdMeds: '', ostomy: null, typicalStools: null, triggerFoods: '', done: true, completed: true, qVersion: 2, goal: 'lose', pace: 'fast' },
            { ...m('f1'), kind: 'food', date, time: '09:00', meal: 'breakfast', label: 'meal', text: lang === 'he' ? 'יוגורט' : 'Yogurt', tags: [], grams: 200, kcal: 140, protein: 20, fat: 3, carbs: 10, per100: { kcal: 70, protein: 10, fat: 1.5, carbs: 5 }, source: 'il', product: 'Yogurt 3%' },
          ];
          d.settings = { ...d.settings, language: lang, theme: 'light', fontSize: size, healthEnabled: true };
          localStorage.clear();
          localStorage.setItem('bloom-data-v1', JSON.stringify(d));
          localStorage.setItem('bloom-tab', tab);
          localStorage.setItem('bloom-view', 'month');
          localStorage.setItem('bloom-health-tab', htab);
        },
        [SAMPLE, lang, size, tab, htab],
      );
      await p.reload();
      await p.waitForTimeout(700);
    };
    const check = async (name, root, shot = true) => {
      await p.waitForTimeout(350);
      const cut = await p.evaluate(detect, root);
      for (const c of cut) {
        const k = `${tag} ${name}: ${c}`;
        if (!seen.has(k)) seen.add(k), problems.push(k);
      }
      if (shot) await p.screenshot({ path: `shots/tx-${name}-${tag}.png` });
    };
    const has = async (re) => (await p.getByText(re).count()) > 0;
    const step = async (name, fn) => {
      try {
        await fn();
      } catch (e) {
        problems.push(`${tag} ${name}: step failed ${e.message.split('\n')[0]}`);
      }
    };
    const need = (ok, what) => ok || problems.push(`${tag}: missing ${what}`);

    // Settings tabs (Health + Backup texts).
    await step('settings', async () => {
    await reset('calendar');
    await p.locator(phone ? '.phone-gear' : '.rail button').last().click();
    await p.waitForSelector('[role=dialog]');
    for (const [name, re] of [['health', /^Health$|^בריאות$/], ['backup', /^Backup$|^גיבוי$/]]) {
      const tabBtn = p.locator('.settings-tabs button').filter({ hasText: re });
      if (!(await tabBtn.count())) {
        problems.push(`${tag}: no settings tab ${name}`);
        continue;
      }
      await tabBtn.first().click();
      await check(`settings-${name}`, '[role=dialog]');
      if (name === 'health') {
        need(await has(/Only food values you fix|משותפים רק ערכי מזון/), 'new Health privacy line');
        need(!(await has(/this computer only|רק על המחשב הזה/)), 'old "this computer only" line gone');
      } else need(await has(/countdowns, Wallet and Health|ספירה לאחור, ארנק ובריאות/), 'new backup intro');
    }

    });
    // Wallet: payments card hint (no payments in the sample).
    await step('wallet', async () => {
    await reset('wallet');
    if (phone) {
      await p.locator('button, [role=tab]').filter({ hasText: /^Payments$|^תשלומים$/ }).first().click().catch(() => {});
      await p.waitForTimeout(300);
    }
    need(await has(/yearly ones in their month|שנתיים בחודש החיוב/), 'Wallet payments hint');
    await check('wallet', '.content, .page, main');

    });
    // Search placeholder fits its box.
    await step('search', async () => {
    await reset('calendar');
    await p.locator(phone ? '.phone-header .icon-btn[aria-label="Search"], .phone-header .icon-btn[aria-label="חיפוש"]' : '.header button[aria-label*="earch"], .header button[aria-label*="חיפוש"]').first().click();
    await p.waitForTimeout(300);
    const fits = await p.evaluate(() => {
      const i = document.querySelector('.search input');
      if (!i) return 'no input';
      const cs = getComputedStyle(i);
      const c = document.createElement('canvas').getContext('2d');
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const room = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return c.measureText(i.placeholder).width <= room ? 'ok' : `placeholder ${Math.round(c.measureText(i.placeholder).width)} > ${Math.round(room)}`;
    });
    if (fits !== 'ok') problems.push(`${tag} search: ${fits}`);
    await check('search', '.search');

    });
    // Food: healthy dot pop-up hint, History (calorie floor note), Fix values (label hint).
    await step('food', async () => {
    await reset('health', 'food');
    const dot = p.locator('.hl-dot-btn').first();
    if (await dot.count()) {
      await dot.click();
      await check('dot', '.hl-dot-pop');
      need(await has(/anonymous vote|קול אנונימי/), 'healthy mark hint');
    } else problems.push(`${tag}: no healthy dot`);
    await reset('health', 'food');
    const hist = p.locator('button, [role=button]').filter({ hasText: /History|היסטוריה/ }).first();
    if (await hist.count()) {
      await hist.click();
      await p.waitForTimeout(500);
      need(await has(/safe minimum \(1200 kcal a day\)|מינימום בטוח \(1200 קל׳ ביום\)/), 'floor note with 1200');
      await check('history', '[role=dialog]');
    } else problems.push(`${tag}: no History row`);
    await reset('health', 'food');
    await p.locator('.hl-food-search input').first().fill('qqzzxx');
    await p.waitForTimeout(600);
    const copy = p.getByRole('button', { name: /^Copy from the package$|^העתקה מהאריזה$/ }).first();
    if (await copy.count()) {
      await copy.click();
      await p.waitForTimeout(500);
      need(await has(/nothing about you|בלי שום פרט עליכם/), 'label editor sharing line');
      await check('label', '[role=dialog]');
    } else problems.push(`${tag}: no Copy from the package link`);
    });
    // Health questions: sex + weight hints (Settings > Health > Start again).
    await step('questions', async () => {
    await reset('calendar');
    await p.locator(phone ? '.phone-gear' : '.rail button').last().click();
    await p.waitForSelector('[role=dialog]');
    await p.locator('.settings-tabs button').filter({ hasText: /^Health$|^בריאות$/ }).first().click();
    await p.getByRole('button', { name: /Start again|להתחיל מחדש/ }).first().click();
    await p.waitForTimeout(700);
    let sexOk = false, weightOk = false;
    for (let i = 0; i < 6; i++) {
      if (await has(/water and calorie goals|יעדי המים והקלוריות/)) sexOk || (await check('q-sex', '[role=dialog], .hl-q')), (sexOk = true);
      if (await has(/calorie \+ protein goals|יעדי הקלוריות והחלבון/)) weightOk || (await check('q-weight', '[role=dialog], .hl-q')), (weightOk = true);
      const next = p.getByRole('button', { name: /^Skip$|^דילוג$/ }).first();
      if (!(await next.count())) break;
      await next.click().catch(() => {});
      await p.waitForTimeout(300);
    }
    need(sexOk, 'sex question hint');
    need(weightOk, 'weight question hint');
    });
    await ctx.close();
    console.log('done', tag);
  }
  await b.close();
  console.log(problems.length ? problems.join('\n') : 'ALL OK');
  process.exit(problems.length ? 1 : 0);
})();

// Phase 4 (Dec 2026) in the browser, PC + phone, EN/HE, light/dark (+ large
// text on the phone): drinks from Food fill the water total, food pills are
// only Meal / Snack / Drink (an old "Treat" line shows Snack + an orange dot),
// Kitchen > Taste has the meat / dairy waiting times (saved), Wallet shows
// "Spent so far · Still to pay" and a goal whose date passed. Checks cut /
// hidden text. Shots: qa/shots/p4-*. Usage: qa/run.sh phase4.cjs
const { chromium } = require('playwright');
const { data: SAMPLE } = require('./sample-data.cjs');

// Same cut / hidden text finder as texts.cjs.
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

const W = {
  en: { pills: ['Meal', 'Snack', 'Drink'], old: ['Healthy', 'Treat', 'Fast food'], soFar: 'Spent so far', toPay: 'Still to pay', passed: 'Date passed', taste: 'Taste', meat3: '3 hours', wait: 'Waiting between meat and dairy', rinse: 'Rinse only', month: 'This month', savings: 'Savings' },
  he: { pills: ['ארוחה', 'נשנוש', 'משקה'], old: ['בריא', 'פינוק', 'מזון מהיר'], soFar: 'הוצאתי עד עכשיו', toPay: 'נשאר לשלם', passed: 'התאריך עבר', taste: 'טעם', meat3: '3 שעות', wait: 'המתנה בין בשר לחלב', rinse: 'רק שטיפת פה', month: 'החודש', savings: 'חיסכון' },
};

const RUNS = [];
for (const lang of ['en', 'he'])
  for (const theme of ['light', 'dark']) {
    RUNS.push(['pc', lang, theme, 'medium', 1280, 720]);
    RUNS.push(['phone', lang, theme, 'medium', 360, 740]);
  }
RUNS.push(['phone', 'en', 'light', 'large', 320, 640], ['phone', 'he', 'light', 'large', 320, 640], ['pc', 'he', 'light', 'large', 900, 650]);

(async () => {
  const b = await chromium.launch();
  const problems = [];
  const seen = new Set();
  for (const [dev, lang, theme, size, w, h] of RUNS) {
    const L = W[lang];
    const phone = dev === 'phone';
    const tag = `${dev}-${lang}-${theme}-${size}-${w}`;
    const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => problems.push(`${tag}: page error ${e.message}`));
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    const reset = async (tab, htab = 'today', wtab = 'month') => {
      await p.evaluate(
        ([d, lang, theme, size, tab, htab, wtab]) => {
          const pad = (n) => String(n).padStart(2, '0');
          const n = new Date();
          const ym = (x) => `${x.getFullYear()}-${pad(x.getMonth() + 1)}`;
          const date = `${ym(n)}-${pad(n.getDate())}`;
          const last = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
          const later = Math.min(last, n.getDate() + 10);
          const prev = ym(new Date(n.getFullYear(), n.getMonth() - 1, 1));
          const m = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
          d = JSON.parse(JSON.stringify(d));
          d.health = [
            { ...m('pr'), kind: 'profile', age: 30, sex: 'female', heightCm: 165, weightKg: 60, activity: 'light', exerciseMin: 0, hot: 'no', fluidLimit: false, fluidLimitMl: null, glassMl: 250, ibdType: null, ibdLocation: '', ibdMeds: '', ostomy: null, typicalStools: null, triggerFoods: '', done: true, completed: true, qVersion: 2, goal: 'keep', pace: null },
            { ...m('c1'), kind: 'checkin', date, waterMl: 500, mood: null, sleepH: null, energy: null, stress: null, note: '' },
            { ...m('f1'), kind: 'food', date, time: '09:00', meal: 'breakfast', label: 'drink', text: lang === 'he' ? 'תה' : 'Tea', tags: [], grams: 300, ml: 300, kcal: 3, protein: 0, fat: 0, carbs: 1, per100: { kcal: 1, protein: 0, fat: 0, carbs: 0.3 }, source: 'il' },
            { ...m('f2'), kind: 'food', date, time: '16:00', meal: 'lunch', snack: true, label: 'treat', text: lang === 'he' ? 'עוגייה' : 'Cookie', tags: [], grams: 30, kcal: 150, protein: 2, fat: 7, carbs: 20, per100: { kcal: 500, protein: 6, fat: 23, carbs: 66 }, source: 'il' },
          ];
          d.money = [
            { ...m('l1'), kind: 'limit', amount: 2000 },
            { ...m('s1'), kind: 'spend', title: 'Coffee', amount: 18, date, note: '' },
            ...(later > n.getDate() ? [{ ...m('r1'), kind: 'recurring', title: 'Netflix', amount: 50, cycle: 'monthly', startDate: `${prev}-${pad(later)}`, endDate: null, subscription: true, note: '' }] : []),
            { ...m('g1'), kind: 'goal', name: lang === 'he' ? 'טיול' : 'Trip', emoji: '✈️', target: 3000, targetDate: '2026-11-01' },
            { ...m('dp1'), kind: 'deposit', goalId: 'g1', amount: 500, date: '2026-10-01', by: 'Me', byUid: null },
          ];
          d.settings = { ...d.settings, language: lang, theme, fontSize: size, healthEnabled: true, currency: 'ILS' };
          localStorage.clear();
          localStorage.setItem('bloom-data-v1', JSON.stringify(d));
          localStorage.setItem('bloom-tab', tab);
          localStorage.setItem('bloom-view', 'month');
          localStorage.setItem('bloom-health-tab', htab);
          localStorage.setItem('bloom-wallet-tab', wtab);
        },
        [SAMPLE, lang, theme, size, tab, htab, wtab],
      );
      await p.reload();
      await p.waitForTimeout(800);
    };
    const check = async (name, root, shot = true) => {
      await p.waitForTimeout(350);
      const cut = await p.evaluate(detect, root);
      for (const c of cut) {
        const k = `${tag} ${name}: ${c}`;
        if (!seen.has(k)) seen.add(k), problems.push(k);
      }
      if (shot) await p.screenshot({ path: `shots/p4-${name}-${tag}.png` });
    };
    const step = async (name, fn) => {
      try {
        await fn();
      } catch (e) {
        problems.push(`${tag} ${name}: step failed ${e.message.split('\n')[0]}`);
      }
    };
    const text = async (sel) => (await p.locator(sel).allInnerTexts()).join(' | ');

    // 1) Today: water 500 + tea 300 from Food = 800; the note says so.
    await step('today', async () => {
      await reset('health', 'today');
      const total = await text('.cl-water-total');
      if (!/800/.test(total)) problems.push(`${tag} today: water total "${total}" (want 800 = 500 + 300 tea)`);
      await check('today', '.cl-card');
      await p.locator('.cl-split-more').first().click();
      await p.waitForTimeout(300);
      const note = await text('.cl-water-note');
      if (!/500/.test(note) || !/300/.test(note)) problems.push(`${tag} today: water note "${note}"`);
      await check('today-water', '.cl-water-pop');
      await p.keyboard.press('Escape');
    });

    // 2) Food: old "Treat" line = Snack pill + orange dot; Add food has exactly 3 pills.
    await step('food', async () => {
      await reset('health', 'food');
      const list = await text('.hl-day-list');
      for (const old of L.old) if (new RegExp(`(^|\\s|\\|)${old}($|\\s|\\|)`).test(list)) problems.push(`${tag} food: old pill "${old}" still shown`);
      const cookie = p.locator('.hl-day-list .hl-ft-row, .hl-day-list li, .hl-day-list [role=row]').filter({ hasText: lang === 'he' ? 'עוגייה' : 'Cookie' }).first();
      const ctext = await cookie.innerText().catch(() => '');
      if (!ctext.includes(L.pills[1])) problems.push(`${tag} food: old Treat line doesn't show "${L.pills[1]}" (${ctext.replace(/\n/g, ' ')})`);
      if (!(await cookie.locator('.hl-dot.less').count())) problems.push(`${tag} food: old Treat line has no orange dot`);
      await check('food', '.hl-food-calm');
      await p.locator('.hl-food-search input').first().fill(lang === 'he' ? 'תפוח' : 'apple');
      await p.waitForTimeout(500);
      const pills = (await p.locator('.hl-pill-picks [role=radio], .hl-pill-picks button').allInnerTexts()).map((s) => s.trim());
      if (JSON.stringify(pills) !== JSON.stringify(L.pills)) problems.push(`${tag} food: add pills ${JSON.stringify(pills)}`);
      await check('food-add', '.hl-food-addbox');
    });

    // 3) Kitchen > Taste: waiting times; 3 hours after meat is saved.
    await step('taste', async () => {
      await reset('health', 'kitchen');
      await p.locator('.kt-tools button', { hasText: L.taste }).click();
      await p.waitForSelector('.kt-taste');
      const wait = p.locator('.kt-wait');
      await wait.scrollIntoViewIfNeeded();
      if (!(await p.getByText(L.wait).count())) problems.push(`${tag} taste: no "${L.wait}"`);
      if (!(await wait.getByText(L.rinse).count())) problems.push(`${tag} taste: no "${L.rinse}"`);
      await wait.locator('button', { hasText: L.meat3 }).first().click();
      await p.waitForTimeout(600);
      const k = await p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).health.find((x) => x.kind === 'kitchen' && !x.deletedAt));
      if (k?.taste?.meatWaitH !== 3 && k?.meatWaitH !== 3) problems.push(`${tag} taste: 3 hours not saved (${JSON.stringify(k?.taste ?? k)?.slice(0, 120)})`);
      await check('taste', '.kt-taste');
    });

    // 4) Wallet: "Spent so far · Still to pay", and a goal whose date passed.
    await step('wallet', async () => {
      await reset('wallet', 'today', 'month');
      const body = await p.locator('body').innerText();
      if (!body.includes(L.soFar)) problems.push(`${tag} wallet: no "${L.soFar}"`);
      if (new Date().getDate() < new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() && !body.includes(L.toPay)) problems.push(`${tag} wallet: no "${L.toPay}"`);
      await check('wallet', phone ? '.phone' : '.wallet-body, .wallet');
      if (phone) {
        await reset('wallet', 'today', 'savings');
      }
      const body2 = await p.locator('body').innerText();
      if (!body2.includes(L.passed)) problems.push(`${tag} wallet: no "${L.passed}" on the past-date goal`);
      await check('wallet-goal', phone ? '.phone' : '.wallet-body, .wallet');
    });
    await ctx.close();
  }
  await b.close();
  console.log(problems.length ? `PROBLEMS (${problems.length}):\n${problems.join('\n')}` : 'phase4: no problems');
  process.exit(problems.length ? 1 : 0);
})();

// Wallet month from the 10th (owner, Dec 2026): PC + phone, EN/HE, light/dark,
// medium/large text. Checks the numbers (10 Dec - 9 Jan: rent on 1 Jan and
// Netflix on 5 Jan still to pay, 5 Dec belongs to the month before), the name +
// days under it, previous / Today, the year's range, a new purchase's date in a
// past Wallet month, and switching back to "From the 1st" in Settings.
// Fails on cut or off-screen text. Today is fixed to 11 Dec 2026.
// Usage: qa/run.sh wallet-month.cjs  (shots: qa/shots/wm-*)
const { chromium } = require('playwright');
const { data: SAMPLE } = require('./sample-data.cjs');

(async () => {
  const b = await chromium.launch();
  let bad = 0;
  const fail = (...a) => {
    bad++;
    console.log('FAIL', ...a);
  };
  const runs = [];
  for (const lang of ['en', 'he'])
    for (const theme of ['light', 'dark'])
      for (const [kind, w, size] of [['pc', 1280, 'medium'], ['pc', 900, 'large'], ['phone', 320, 'large'], ['phone', 412, 'medium']])
        runs.push({ lang, theme, kind, w, size });
  for (const { lang, theme, kind, w, size } of runs) {
    const he = lang === 'he';
    const phone = kind === 'phone';
    const tag = `${kind}-${lang}-${theme}-${size}-${w}`;
    const ctx = await b.newContext({ viewport: { width: w, height: phone ? 760 : 800 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date(2026, 11, 11, 12, 0)); // 11 Dec 2026
    p.on('pageerror', (e) => fail(tag, 'page error', e.message));
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    await p.evaluate(([d, lang, theme, size]) => {
      localStorage.clear();
      d = JSON.parse(JSON.stringify(d));
      Object.assign(d.settings, { language: lang, theme, fontSize: size, walletMonthStart: 10 });
      const he = lang === 'he';
      const m = (id, x) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private', ...x });
      d.money = [
        m('l1', { kind: 'limit', amount: 6000 }),
        m('s1', { kind: 'spend', title: he ? 'סופר' : 'Groceries', amount: 412.5, date: '2026-12-10', note: '' }),
        m('s2', { kind: 'spend', title: he ? 'קפה' : 'Coffee', amount: 14, date: '2026-12-11', note: '' }),
        m('s3', { kind: 'spend', title: 'Zara', amount: 389.9, date: '2026-12-05', note: '' }),
        m('r1', { kind: 'recurring', title: he ? 'שכר דירה' : 'Rent', amount: 3500, cycle: 'monthly', startDate: '2026-01-01', endDate: null, subscription: false, note: '' }),
        m('r2', { kind: 'recurring', title: 'Netflix', amount: 54.9, cycle: 'monthly', startDate: '2026-01-05', endDate: null, subscription: true, note: '' }),
        m('r3', { kind: 'recurring', title: he ? 'דמי כרטיס אשראי' : 'Credit card fee', amount: 15, cycle: 'monthly', startDate: '2025-06-10', endDate: null, subscription: false, note: '' }),
      ];
      localStorage.setItem('bloom-data-v1', JSON.stringify(d));
      localStorage.setItem('bloom-tab', 'wallet');
      localStorage.setItem('bloom-wallet-tab', 'month');
      localStorage.setItem('bloom-wallet-side', 'private');
    }, [SAMPLE, lang, theme, size]);
    await p.reload();
    await p.waitForTimeout(900);

    // `field` = only that Settings row + its hint (the Settings tab strip scrolls sideways on purpose).
    const check = async (name, field) => {
      const issues = await p.evaluate((field) => {
        const out = [];
        const vw = innerWidth;
        let els = [...document.querySelectorAll('.wallet *, .modal *')];
        if (field) {
          const f = [...document.querySelectorAll('.field')].find((x) => x.querySelector('.field-label')?.textContent === field);
          els = [f, ...f.querySelectorAll('*'), f.nextElementSibling];
        }
        for (const el of els) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden') continue;
          if (r.right > vw + 1 || r.left < -1) out.push('off screen: ' + (el.className || el.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
          if (el.children.length === 0 && el.textContent.trim() && cs.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2 && cs.overflow !== 'visible')
            out.push('cut: ' + el.textContent.trim().slice(0, 30));
        }
        return [...new Set(out)].slice(0, 6);
      }, field ?? null);
      if (issues.length) fail(tag, name, issues);
      if (!field) {
        // ‹ month › always on one line (only "Today" may go under it).
        const ys = await p.locator('.wl-nav-arrows button').evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top)));
        if (ys.length !== 2 || Math.abs(ys[0] - ys[1]) > 2) fail(tag, name, 'arrows not on one line', ys);
      }
      await p.screenshot({ path: `shots/wm-${tag}-${name}.png` });
    };
    const text = (sel) => p.locator(sel).first().innerText();
    const num = (s) => Number(String(s).replace(/[^\d.]/g, ''));
    const rows = async () => (await p.locator('.wl-row-title').allInnerTexts()).map((x) => x.trim());

    // --- this Wallet month: 10 Dec - 9 Jan
    const label = await text('.wl-month-label');
    const wantName = he ? 'דצמבר 2026' : 'December 2026';
    if (!label.includes(wantName)) fail(tag, 'month name', JSON.stringify(label));
    const range = await text('.wl-month-label small');
    if (he ? !(range.includes('10 בדצמ') && range.includes('9 בינו')) : range !== '10 Dec – 9 Jan') fail(tag, 'range', JSON.stringify(range));
    if (num(await text('.wl-limit-spent')) !== 441.5) fail(tag, 'spent so far', await text('.wl-limit-spent'));
    if (num(await text('.wl-limit-topay')) !== 3554.9) fail(tag, 'still to pay', await text('.wl-limit-topay'));
    const foot = await text('.wl-limit-foot');
    if (!foot.includes(he ? 'עוד 29 ימים' : '29 days to go')) fail(tag, 'days to go', JSON.stringify(foot));
    const now = await rows();
    const want = he ? ['Netflix', 'שכר דירה', 'קפה', 'סופר', 'דמי כרטיס אשראי'] : ['Netflix', 'Rent', 'Coffee', 'Groceries', 'Credit card fee'];
    if (JSON.stringify(now) !== JSON.stringify(want)) fail(tag, 'rows', JSON.stringify(now));
    if (await p.locator('.today-btn').count()) fail(tag, 'Today button shown in this month');
    await check('month');

    // --- the month before: 10 Nov - 9 Dec (Zara on 5 Dec is there)
    await p.locator('.wallet-month button').first().click();
    await p.waitForTimeout(250);
    const prev = await text('.wl-month-label');
    if (!prev.includes(he ? 'נובמבר 2026' : 'November 2026')) fail(tag, 'previous name', JSON.stringify(prev));
    const prevRows = await rows();
    if (!prevRows.includes('Zara') || prevRows.includes(he ? 'קפה' : 'Coffee')) fail(tag, 'previous rows', JSON.stringify(prevRows));
    if (!(await text('.wl-limit-label')).includes(he ? 'הוצאתי החודש' : 'Spent this month')) fail(tag, 'past month label', await text('.wl-limit-label'));
    if (!phone) {
      // A purchase typed in a past Wallet month starts on its first day.
      const d = await p.locator('.wl-quick input[type=date]').inputValue();
      if (d !== '2026-11-10') fail(tag, 'quick add date', d);
    } else {
      await p.locator('.wl-add-btn').click();
      await p.waitForTimeout(350);
      const d = await p.locator('.modal input[type=date]').first().inputValue();
      if (d !== '2026-11-10') fail(tag, 'new purchase date', d);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
    await check('prev');
    await p.locator('.today-btn').click();
    await p.waitForTimeout(250);
    if (!(await text('.wl-month-label')).includes(wantName)) fail(tag, 'Today button');

    // --- the year = its 12 Wallet months
    if (phone) {
      await p.locator('.wl-tabs .segmented button').nth(1).click();
      await p.waitForTimeout(250);
    }
    const yr = await text('.wl-year-range');
    if (he ? !(yr.includes('2026') && yr.includes('2027') && yr.includes('10 בינו') && yr.includes('9 בינו')) : yr !== '10 Jan 2026 – 9 Jan 2027') fail(tag, 'year range', JSON.stringify(yr));
    const dec = await p.locator('.wl-ybar').nth(11).getAttribute('title');
    if (!dec || !dec.includes(he ? '10 בדצמ' : '10 Dec')) fail(tag, 'December bar title', dec);
    await check('year');
    if (phone) {
      await p.locator('.wl-tabs .segmented button').nth(0).click();
      await p.waitForTimeout(250);
    }

    // --- back to "From the 1st" in Settings: calendar months again
    await (phone ? p.locator('.phone-gear') : p.locator('.rail button, .rail a').filter({ hasText: he ? 'הגדרות' : 'Settings' }).first()).click();
    await p.waitForTimeout(500);
    const seg = p.locator('.field', { hasText: he ? 'חודש בארנק' : 'Wallet month' }).locator('button');
    await seg.first().scrollIntoViewIfNeeded();
    await check('settings', he ? 'חודש בארנק' : 'Wallet month');
    await seg.first().click();
    await p.waitForTimeout(250);
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')).settings.walletMonthStart);
    if (saved !== 1) fail(tag, 'setting saved', saved);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    if (await p.locator('.wl-month-label small').count()) fail(tag, 'range shown for the 1st');
    if (!(await text('.wl-month-label')).includes(wantName)) fail(tag, 'month after switch', await text('.wl-month-label'));
    // December = 1-31 Dec: Zara (5 Dec) is back, rent is the one on 1 Dec.
    const cal = await rows();
    const wantCal = he ? ['קפה', 'סופר', 'דמי כרטיס אשראי', 'Zara', 'Netflix', 'שכר דירה'] : ['Coffee', 'Groceries', 'Credit card fee', 'Zara', 'Netflix', 'Rent'];
    if (JSON.stringify(cal) !== JSON.stringify(wantCal)) fail(tag, 'calendar month rows', JSON.stringify(cal));
    const rentDay = await p.locator('.wl-row', { hasText: he ? 'שכר דירה' : 'Rent' }).locator('.wl-row-date').innerText();
    if (he ? !rentDay.includes('1 בדצמ') : rentDay !== '1 Dec') fail(tag, 'rent date', rentDay);
    if (!(await text('.wl-limit-foot')).includes(he ? 'עוד 20 ימים' : '20 days to go')) fail(tag, 'days to go (1st)', await text('.wl-limit-foot'));
    await check('first');
    await ctx.close();
  }
  console.log(bad ? `wallet-month: ${bad} problem(s)` : `wallet-month: all good (${runs.length} runs)`);
  await b.close();
  process.exit(bad ? 1 : 0);
})();

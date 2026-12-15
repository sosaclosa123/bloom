// Week view (agenda list, Dec 2026) check: PC 1093/1280/1536 + phone
// 320/360/412, EN/HE, light/dark, small/medium/large text, Hebrew dates on,
// a busy week (overlaps, all-day, a 3-day trip, reminders, to-dos, holiday).
// Fails on cut / hidden text, a page wider than the screen, page errors,
// wrong order or missing rows. Shots: qa/shots/week-*.png.
// Usage: qa/run.sh week.cjs   (QUICK=1: medium text only)
const { chromium } = require('playwright');
const { data: S } = require('./sample-data.cjs');
const D = JSON.parse(JSON.stringify(S));
const base = D.events[0];
const mk = (id, title, s, e, color, extra = {}) => ({ ...base, id, title, start: s, end: e, color, allDay: false, repeat: 'none', ...extra });
D.events.push(
  mk('x1', 'Morning run', '2026-11-16T07:00', '2026-11-16T07:45', 'mint'),
  mk('x2', 'Team meeting', '2026-11-16T10:00', '2026-11-16T11:00', 'sky'),
  mk('x3', 'Lunch with Noa and the whole team from work', '2026-11-16T10:30', '2026-11-16T12:00', 'peach'),
  mk('x4', 'Doctor', '2026-11-17T16:00', '2026-11-17T16:30', 'rose', { visibility: 'private' }),
  mk('x5', 'Pilates', '2026-11-18T18:00', '2026-11-18T19:00', 'lilac'),
  mk('x6', 'Call mom', '2026-11-19T10:00', '2026-11-19T10:20', 'peach'),
  mk('x7', 'Movie night', '2026-11-21T20:30', '2026-11-21T23:00', 'lilac'),
  mk('x8', 'Shopping', '2026-11-20T11:00', '2026-11-20T12:30', 'sand'),
  mk('x9', 'Grandma birthday', '2026-11-18T00:00', '2026-11-18T23:59', 'rose', { allDay: true, remindBefore: [] }),
  mk('x10', 'Conference', '2026-11-16T00:00', '2026-11-17T23:59', 'sky', { allDay: true, remindBefore: [] }),
  mk('x11', 'Hotel', '2026-11-19T22:00', '2026-11-21T10:00', 'mint'),
  mk('x12', 'אימון כושר', '2026-11-17T19:00', '2026-11-17T20:00', 'butter'),
);
const detect = () => {
  const out = [];
  const vw = innerWidth;
  for (const el of document.querySelectorAll('.week *')) {
    if (el instanceof SVGElement) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('').trim();
    if (!txt) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const id = el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' "' + txt.slice(0, 20) + '"';
    if (r.right > vw + 1 || r.left < -1) out.push('OFFSCREEN ' + id);
    if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible') out.push('CLIPPED ' + id);
    for (let a = el.parentElement; a && !a.classList.contains('week'); a = a.parentElement) {
      const acs = getComputedStyle(a);
      if (['auto', 'scroll'].includes(acs.overflowY)) break;
      if (acs.overflowX === 'visible' && acs.overflowY === 'visible') continue;
      const ar = a.getBoundingClientRect();
      if (r.right > ar.right + 1.5 || r.left < ar.left - 1.5 || (acs.overflowY !== 'visible' && (r.bottom > ar.bottom + 1.5 || r.top < ar.top - 1.5))) { out.push('CUT-BY ' + String(a.className).split(' ')[0] + ' ' + id); break; }
    }
  }
  if (document.documentElement.scrollWidth > vw + 1) out.push('PAGE WIDER than the screen');
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch();
  const problems = [];
  const runs = [['pc', 1093, 580], ['pc', 1280, 680], ['pc', 1536, 816], ['phone', 320, 640], ['phone', 360, 740], ['phone', 412, 915]];
  const sizes = process.env.QUICK ? ['medium'] : ['small', 'medium', 'large'];
  let n = 0;
  for (const [kind, w, h] of runs) for (const lang of ['en', 'he']) for (const theme of ['light', 'dark']) for (const size of sizes) {
    const ph = kind === 'phone';
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: ph, hasTouch: ph });
    const p = await ctx.newPage();
    const key = `${kind} ${w} ${lang} ${theme} ${size}`;
    p.on('pageerror', (e) => problems.push(`${key}: page error ${e.message}`));
    await p.clock.install({ time: new Date(2026, 10, 19, 11, 40) });
    await p.goto('http://localhost:4173/' + (ph ? '?phone' : ''));
    await p.evaluate(([d, lang, theme, size]) => { localStorage.clear(); const x = JSON.parse(JSON.stringify(d)); x.settings = { ...x.settings, language: lang, theme, fontSize: size, showHebrewDate: true }; localStorage.setItem('bloom-data-v1', JSON.stringify(x)); localStorage.setItem('bloom-tab', 'calendar'); localStorage.setItem('bloom-view', 'week'); }, [D, lang, theme, size]);
    await p.reload();
    await p.waitForSelector('.wk-day');
    await p.waitForTimeout(700);
    n++;
    for (const x of await p.evaluate(detect)) problems.push(`${key}: ${x}`);
    // Rows: Mon = all-day Conference first, then 07:00 run, 10:00 meeting, 10:30 lunch.
    const mon = await p.$$eval('.wk-day[data-date="2026-11-16"] .wk-ev .wk-title', (e) => e.map((x) => x.textContent.trim()));
    const want = ['Conference', 'Morning run', 'Team meeting', 'Lunch with Noa and the whole team from work'];
    if (mon.join('|') !== want.join('|')) problems.push(`${key}: Monday rows ${JSON.stringify(mon)}`);
    // The hotel: Thu "from 22:00", Fri all day, Sat "until 10:00".
    const hotel = await p.$$eval('.wk-ev', (e) => e.filter((x) => x.textContent.includes('Hotel')).map((x) => x.closest('.wk-day').dataset.date + ' ' + x.querySelector('.wk-time').textContent));
    const fromTxt = lang === 'he' ? 'מ-22:00' : 'from 22:00';
    const untilTxt = lang === 'he' ? 'עד 10:00' : 'until 10:00';
    const allTxt = lang === 'he' ? 'כל היום' : 'All day';
    const hw = [`2026-11-19 ${fromTxt}`, `2026-11-20 ${allTxt}`, `2026-11-21 ${untilTxt}`];
    if (hotel.join('|') !== hw.join('|')) problems.push(`${key}: hotel rows ${JSON.stringify(hotel)}`);
    // Reminders show (daily vitamins at 21:00 from Thu 19).
    const rems = await p.$$eval('.wk-rem', (e) => e.map((x) => x.closest('.wk-day').dataset.date).join(' '));
    if (rems !== '2026-11-19 2026-11-20 2026-11-21') problems.push(`${key}: reminder rows on ${rems}`);
    // Sunday has nothing.
    if (!(await p.$('.wk-day[data-date="2026-11-15"] .wk-free'))) problems.push(`${key}: Sunday "nothing planned" missing`);
    // Phone opens at today.
    if (ph) {
      // (or as high as it goes when the rest of the week is short)
      const [top, atEnd] = await p.evaluate(() => { const box = document.querySelector('.wk-agenda'); const t = document.querySelector('.wk-day.today'); return [Math.round(t.getBoundingClientRect().top - box.getBoundingClientRect().top), box.scrollTop + box.clientHeight >= box.scrollHeight - 2]; });
      if (top < 0 || (top > 20 && !atEnd)) problems.push(`${key}: today is ${top}px from the top`);
    }
    if (size !== 'small') await p.screenshot({ path: `shots/week-${kind}-${w}-${lang}-${theme}-${size}.png` });
    await ctx.close();
  }
  // Tap an event = its window; tap a day = the day (PC drawer).
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date(2026, 10, 19, 11, 40) });
  await p.goto('http://localhost:4173/');
  await p.evaluate((d) => { localStorage.clear(); localStorage.setItem('bloom-data-v1', JSON.stringify(d)); localStorage.setItem('bloom-tab', 'calendar'); localStorage.setItem('bloom-view', 'week'); }, D);
  await p.reload();
  await p.waitForSelector('.wk-day');
  await p.locator('.wk-ev', { hasText: 'Dentist' }).click();
  if (!(await p.locator('[role=dialog]').count())) problems.push('click event: no window');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  await p.locator('.wk-day[data-date="2026-11-18"]').click({ position: { x: 20, y: 300 } });
  await p.waitForTimeout(400);
  if (!(await p.locator('.drawer').count())) problems.push('click day: no day drawer');
  await p.locator('.wk-day[data-date="2026-11-21"]').hover();
  await p.locator('.wk-day[data-date="2026-11-21"] .wk-add').click();
  await p.waitForTimeout(300);
  const dlg = await p.locator('[role=dialog]').count();
  if (!dlg) problems.push('+ : no new-event window');
  await ctx.close();
  await b.close();
  console.log(problems.length ? problems.join('\n') : `week: all good (${n} runs)`);
  process.exit(problems.length ? 1 : 0);
})();

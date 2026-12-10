// Phase 3 calendar (owner, Dec 2026): "Repeat until", "Only this day / All
// days" on save + delete, "When it starts", all-day reminders (a day + a
// time), "Not done yet" to-dos on Scheduled, folded "Past" countdowns and the
// all-day reminder text in the pop-up; bell reminders with the same tools
// (every N, until, only this day / all days). PC + phone, EN + HE, medium (light) +
// large (dark). Checks the saved data and looks for cut / off-screen text.
// Shots: qa/shots/c3-*. Usage: qa/run.sh calendar3.cjs
const { chromium } = require('playwright');
const { data: SAMPLE } = require('./sample-data.cjs');

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = (n) => {
  const d = new Date();
  return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};

// Cut / hidden text inside `root` (same rules as texts.cjs).
const detect = (root) => {
  const out = [];
  const vw = innerWidth;
  for (const top of document.querySelectorAll(root))
    for (const el of top.querySelectorAll('*')) {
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
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible' && !['auto', 'scroll'].includes(cs.overflowX) && el.tagName !== 'SELECT') out.push('ELLIPSIS ' + id);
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

// A window must be fully on screen and not covered (as in phone-menus.cjs).
const onScreen = (sel) => {
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (r.width < 2) continue;
    if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`off screen ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    for (const [fx, fy] of [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) {
      const hit = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width * fx), Math.min(innerHeight - 1, r.top + r.height * fy));
      if (hit && !el.contains(hit) && !hit.contains(el)) {
        out.push(`covered at ${fx},${fy}`);
        break;
      }
    }
  }
  return out;
};

const W = {
  en: { only: 'Only this day', all: 'All days', save: 'Save', del: 'Delete', undo: 'Undo', start: 'When it starts', notDone: 'Not done yet', ago5: '5 days ago', ago2m: '2 months ago', chips: ['On the day, 09:00', '1 day before, 09:00'], added: '1 day before, 18:00', more: '+2 more', tomorrow: 'Tomorrow', in5: 'In 5 days', noEnd: 'No end', aDate: 'A date', askRem: 'This reminder repeats', min90: '90 min before', days3: '3 days before, 09:00' },
  he: { only: 'רק ביום הזה', all: 'בכל הימים', save: 'שמירה', del: 'מחיקה', undo: 'ביטול', start: 'כשזה מתחיל', notDone: 'עוד לא בוצעו', ago5: 'לפני 5 ימים', ago2m: 'לפני חודשיים', chips: ['ביום עצמו, 09:00', 'יום לפני, 09:00'], added: 'יום לפני, 18:00', more: 'ועוד 2', tomorrow: 'מחר', in5: 'בעוד 5 ימים', noEnd: 'בלי סוף', aDate: 'תאריך', askRem: 'התזכורת הזאת חוזרת', min90: '90 דק׳ לפני', days3: '3 ימים לפני, 09:00' },
};

// Narrow with env: DEVS=pc LANGS=he SIZES=medium ALERT=0
const env = (k, d) => (process.env[k] ? process.env[k].split(',') : d);
const RUNS = [];
for (const lang of env('LANGS', ['en', 'he']))
  for (const size of env('SIZES', ['medium', 'large'])) {
    if (env('DEVS', ['pc']).includes('pc')) RUNS.push(['pc', lang, size, 1280, 800], ['pc', lang, size, 900, 650]);
    if (env('DEVS', ['phone']).includes('phone')) RUNS.push(['phone', lang, size, 320, 640], ['phone', lang, size, 412, 915]);
  }

function seedData(lang, size, extra = {}) {
  const d = JSON.parse(JSON.stringify(SAMPLE));
  const m = (id, vis = 'private') => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: vis });
  const ev = (id, title, start, end, color, x = {}) => ({ ...m(id), title, allDay: false, start, end, color, notes: '', location: '', repeat: 'none', remindBefore: [15], sound: 'builtin:chime', ...x });
  const list = (id, items) => ({ id, kind: 'checklist', text: '', emoji: '', items: items.map(([text, done], i) => ({ id: `${id}-${i}`, text, done })) });
  d.events = [
    ev('y1', 'Yoga', `${day(-14)}T18:00`, `${day(-14)}T19:00`, 'mint', { repeat: 'weekly' }),
    ev('t1', 'Trip', `${day(5)}T00:00`, `${day(6)}T23:59`, 'lilac', { allDay: true, remindBefore: [-540, 900] }),
    ev('w1', 'Work', `${day(1)}T09:00`, `${day(1)}T13:00`, 'butter'),
  ];
  d.days = [
    { ...m('d1'), date: day(-3), status: null, headline: '', cards: [list('c1', [['Call the bank', false], ['Buy a gift for Noa', false], ['Milk', true]])] },
    { ...m('d2'), date: day(-10), status: null, headline: '', cards: [list('c2', [1, 2, 3, 4, 5].map((n) => [`Old to-do ${n}`, false]))] },
    { ...m('d3'), date: day(0), status: null, headline: '', cards: [list('c3', [['Pick up the dry cleaning', false]])] },
  ];
  d.countdowns = [
    { ...m('k1'), title: 'Exam', date: day(-5), emoji: '📚', yearly: false },
    { ...m('k2'), title: 'Concert', date: iso(new Date(new Date().getFullYear(), new Date().getMonth() - 2, new Date().getDate() - 3)), emoji: '🎵', yearly: false },
    { ...m('k3'), title: 'Anniversary', date: day(20), emoji: '💗', yearly: true },
  ];
  d.reminders = [{ ...m('r1'), title: 'Pills', at: `${day(-14)}T08:30`, repeat: 'weekly', sound: 'builtin:chime', note: '' }];
  d.journal = [];
  d.settings = { ...d.settings, language: lang, theme: size === 'large' ? 'dark' : 'light', fontSize: size, ...extra };
  return d;
}

(async () => {
  const b = await chromium.launch();
  const problems = [];
  const seen = new Set();
  const report = (tag, what) => {
    const key = `${tag.split('-').slice(0, 2).join('-')}: ${what}`;
    if (!seen.has(key)) {
      seen.add(key);
      problems.push(`${tag}: ${what}`);
    }
  };
  for (const [dev, lang, size, w, h] of RUNS) {
    const phone = dev === 'phone';
    const tag = `${dev}-${lang}-${size}-${w}`;
    const L = W[lang];
    const ctx = await b.newContext(phone ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => report(tag, `page error ${e.message}`));
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    const reset = async (tab, view = 'month') => {
      await p.evaluate(
        ([d, tab, view]) => {
          localStorage.clear();
          localStorage.setItem('bloom-data-v1', JSON.stringify(d));
          localStorage.setItem('bloom-tab', tab);
          localStorage.setItem('bloom-view', view);
        },
        [seedData(lang, size), tab, view],
      );
      await p.reload();
      await p.waitForTimeout(600);
    };
    const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('bloom-data-v1')));
    const cut = async (root, what) => {
      for (const f of await p.evaluate(detect, root)) report(tag, `${what}: ${f}`);
    };
    const step = async (name, fn) => {
      try {
        await fn();
      } catch (e) {
        report(tag, `${name} failed: ${e.message.split('\n')[0]}`);
      }
    };
    const shot = (name) => p.screenshot({ path: `shots/c3-${name}-${tag}.png` }).catch(() => {});
    const clickText = (sel, text) => p.locator(sel).filter({ hasText: text }).first().click();

    // ---------------------------------------------------------- Scheduled: Not done yet
    await step('not done yet', async () => {
      await reset('upcoming');
      const title = (await p.locator('.up-late-title').textContent()).trim();
      if (title !== L.notDone) report(tag, `late title "${title}"`);
      let rows = await p.locator('.up-row.late').count();
      if (rows !== 5) report(tag, `late rows ${rows} (want 5)`);
      const first = (await p.locator('.up-row.late .up-title').first().textContent()).trim();
      if (first !== 'Call the bank') report(tag, `newest first? got "${first}"`);
      const more = (await p.locator('.up-late-more').textContent()).trim();
      if (more !== L.more) report(tag, `more button "${more}"`);
      await cut('.up-col', 'scheduled');
      await shot('sched');
      await p.locator('.up-late-more').click();
      rows = await p.locator('.up-row.late').count();
      if (rows !== 7) report(tag, `late rows after more ${rows} (want 7)`);
      await p.locator('.up-row.late .check').first().click();
      await p.waitForTimeout(300);
      rows = await p.locator('.up-row.late').count();
      if (rows !== 6) report(tag, `late rows after tick ${rows} (want 6)`);
      const d = await data();
      const item = d.days.find((x) => x.date === day(-3) && x.visibility === 'private')?.cards[0].items[0];
      if (!item?.done) report(tag, 'tick not saved');
      // today's to-do is still in the normal list, not in "Not done yet"
      if ((await p.locator('.up-row.late', { hasText: 'Pick up the dry cleaning' }).count()) !== 0) report(tag, "today's to-do shown as late");
      // the date opens that day (PC: the day panel over the page, like the day titles; phone: the calendar)
      await p.locator('.up-late-date').first().click();
      await p.waitForTimeout(500);
      if (phone) {
        const tab = await p.evaluate(() => localStorage.getItem('bloom-tab'));
        if (tab !== 'calendar') report(tag, `date tap opened tab "${tab}"`);
      } else if (!(await p.locator('aside.drawer').count())) report(tag, 'date tap did not open the day');
    });

    // ---------------------------------------------------------- Countdowns: Past
    await step('past countdowns', async () => {
      await reset('countdowns');
      const t = (await p.locator('.cd-past-toggle').textContent()).trim();
      if (!t.includes('2')) report(tag, `past toggle "${t}"`);
      if ((await p.locator('.cd-past-card').count()) !== 0) report(tag, 'past not folded');
      await p.locator('.cd-past-toggle').click();
      await p.waitForTimeout(300);
      const units = await p.locator('.cd-past-card .cd-unit').allTextContents();
      if (units[0]?.trim() !== L.ago5 || units[1]?.trim() !== L.ago2m) report(tag, `past units ${JSON.stringify(units)}`);
      const live = await p.locator('.cd-card:not(.cd-past-card):not(.cd-new) .cd-title').allTextContents();
      if (live.join() !== 'Anniversary') report(tag, `live countdowns ${JSON.stringify(live)}`);
      await p.locator('.cd-past-card').last().scrollIntoViewIfNeeded();
      await cut('.page', 'countdowns');
      await shot('past');
      await p.locator('.cd-past-card').first().click();
      await p.waitForTimeout(400);
      if (!(await p.locator('.modal').count())) report(tag, 'past card does not open the editor');
    });

    // The next Yoga (weekly from 2 weeks ago, 18:00-19:00): today if it hasn't ended, else in a week.
    const nextYoga = new Date().getHours() < 19 ? day(0) : day(7);
    const openYoga = async () => {
      await reset('upcoming');
      await p.locator('.up-repeating button.up-row', { hasText: 'Yoga' }).click();
      await p.waitForTimeout(500);
    };

    // ---------------------------------------------------------- Only this day (save)
    await step('only this day save', async () => {
      await openYoga();
      const shown = await p.locator('.modal input[type="date"]').first().inputValue();
      if (shown !== nextYoga) report(tag, `opened ${shown}, want the clicked day ${nextYoga}`);
      await p.locator('.modal .title-input').fill('Yoga (late)');
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(400);
      if (!(await p.locator('.repeat-ask').count())) return report(tag, 'no "this event repeats" question');
      for (const f of await p.evaluate(onScreen, '.repeat-ask')) report(tag, `ask window ${f}`);
      await cut('.repeat-ask', 'ask');
      await shot('ask');
      await clickText('.repeat-ask button', L.only);
      await p.waitForTimeout(400);
      const d = await data();
      const y = d.events.find((e) => e.id === 'y1');
      const single = d.events.find((e) => e.title === 'Yoga (late)');
      if (JSON.stringify(y.skipDates) !== JSON.stringify([nextYoga])) report(tag, `skipDates ${JSON.stringify(y.skipDates)}`);
      if (y.title !== 'Yoga' || y.start !== `${day(-14)}T18:00`) report(tag, `series changed: ${y.title} ${y.start}`);
      if (!single || single.repeat !== 'none' || single.start !== `${nextYoga}T18:00`) report(tag, `single wrong ${JSON.stringify(single && [single.repeat, single.start])}`);
    });

    // ---------------------------------------------------------- All days (save)
    await step('all days save', async () => {
      await openYoga();
      await p.locator('.modal .title-input').fill('Pilates');
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(400);
      await clickText('.repeat-ask button', L.all);
      await p.waitForTimeout(400);
      const y = (await data()).events.find((e) => e.id === 'y1');
      if (y.title !== 'Pilates' || y.start !== `${day(-14)}T18:00`) report(tag, `all days: ${y.title} ${y.start}`);
      if ((await data()).events.length !== 3) report(tag, 'all days made a new event');
    });

    // ---------------------------------------------------------- Repeat until (never asks)
    await step('repeat until', async () => {
      await openYoga();
      const seg = p.locator('.repeat-until .segmented button');
      await seg.first().scrollIntoViewIfNeeded();
      const labels = (await seg.allTextContents()).map((s) => s.trim());
      if (labels.join('|') !== `${L.noEnd}|${L.aDate}`) report(tag, `until pills ${JSON.stringify(labels)}`);
      if ((await seg.first().getAttribute('aria-checked')) !== 'true') report(tag, '"No end" not picked for an old event');
      await seg.nth(1).click();
      await p.waitForTimeout(200);
      const until = p.locator('.repeat-until input[type="date"]');
      if (!(await until.count())) return report(tag, 'no until date box');
      await until.scrollIntoViewIfNeeded();
      await cut('.modal', 'event window (until)');
      await shot('until');
      await until.fill(day(8));
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(400);
      if (await p.locator('.repeat-ask').count()) report(tag, 'asked for a repeat-rule change');
      const y = (await data()).events.find((e) => e.id === 'y1');
      if (y.repeatUntil !== day(8)) report(tag, `repeatUntil ${y.repeatUntil}`);
      // Scheduled shows "until …" on the repeating row
      await reset('upcoming');
    });

    // ---------------------------------------------------------- Only this day (delete) + Undo
    await step('only this day delete', async () => {
      await openYoga();
      await clickText('.modal-foot button', L.del);
      await p.waitForTimeout(300);
      await clickText('.repeat-ask button', L.only);
      await p.waitForTimeout(400);
      let y = (await data()).events.find((e) => e.id === 'y1');
      if (JSON.stringify(y.skipDates) !== JSON.stringify([nextYoga]) || y.deletedAt) report(tag, `delete one: ${JSON.stringify(y.skipDates)} ${y.deletedAt}`);
      await cut('.toasts', 'toast');
      await clickText('.toast button', L.undo);
      await p.waitForTimeout(400);
      y = (await data()).events.find((e) => e.id === 'y1');
      if (y.skipDates?.length) report(tag, `undo left ${JSON.stringify(y.skipDates)}`);
      // All days = the whole event goes
      await openYoga();
      await clickText('.modal-foot button', L.del);
      await p.waitForTimeout(300);
      await clickText('.repeat-ask button', L.all);
      await p.waitForTimeout(400);
      y = (await data()).events.find((e) => e.id === 'y1');
      if (!y?.deletedAt) report(tag, 'delete all days did not delete');
    });

    // ---------------------------------------------------------- All-day reminders
    await step('all-day reminders', async () => {
      await reset('upcoming');
      await p.locator('.up-col button.up-row', { hasText: 'Trip' }).first().click();
      await p.waitForTimeout(500);
      const chips = (await p.locator('.modal .remind-picker .chip').allTextContents()).map((s) => s.trim());
      if (chips.join('|') !== L.chips.join('|')) report(tag, `all-day chips ${JSON.stringify(chips)}`);
      if (await p.locator('.notify-add input[type="number"]').count()) report(tag, 'number shown for "On the day"');
      const at = await p.locator('.notify-add input.notify-at').inputValue();
      if (at !== '09:00') report(tag, `default time ${at}`);
      await p.locator('.notify-add select').selectOption('1');
      await p.waitForTimeout(150);
      if (!(await p.locator('.notify-add input[type="number"]').count())) report(tag, 'no number for "days before"');
      await p.locator('.notify-add input.notify-at').fill('18:00');
      await p.locator('.notify-plus').click();
      await p.waitForTimeout(150);
      const after = (await p.locator('.modal .remind-picker .chip').allTextContents()).map((s) => s.trim());
      if (!after.includes(L.added)) report(tag, `added chip missing: ${JSON.stringify(after)}`);
      await p.locator('.notify-add').scrollIntoViewIfNeeded();
      await cut('.modal', 'all-day event window');
      for (const f of await p.evaluate(onScreen, '.modal')) report(tag, `all-day window ${f}`);
      await shot('allday');
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(400);
      const t1 = (await data()).events.find((e) => e.id === 't1');
      if (JSON.stringify(t1.remindBefore) !== JSON.stringify([-540, 360, 900])) report(tag, `all-day saved ${JSON.stringify(t1.remindBefore)}`);
    });

    // ---------------------------------------------------------- "When it starts"
    await step('when it starts', async () => {
      await reset('upcoming');
      await p.locator('.up-col button.up-row', { hasText: 'Work' }).first().click();
      await p.waitForTimeout(500);
      const first = (await p.locator('.notify-add select option').first().textContent()).trim();
      if (first !== L.start) report(tag, `first unit "${first}"`);
      await p.locator('.notify-add select').selectOption('0');
      await p.waitForTimeout(150);
      if (await p.locator('.notify-add input[type="number"]').count()) report(tag, 'number shown for "When it starts"');
      await p.locator('.notify-plus').click();
      const chips = (await p.locator('.modal .remind-picker .chip').allTextContents()).map((s) => s.trim());
      if (chips[0] !== L.start) report(tag, `start chip ${JSON.stringify(chips)}`);
      await cut('.modal', 'event window (start)');
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(300);
      if (await p.locator('.repeat-ask').count()) report(tag, 'asked for a one-time event');
      const w1 = (await data()).events.find((e) => e.id === 'w1');
      if (JSON.stringify(w1.remindBefore) !== '[0,15]') report(tag, `start saved ${JSON.stringify(w1.remindBefore)}`);
    });

    // ---------------------------------------------------------- The number box (owner's bug, Dec 2026)
    // Typed key by key like a person on the phone: clearing the box used to
    // put "1" back at once, so no other number could be typed.
    await step('reminder number box', async () => {
      await reset('upcoming');
      await p.locator('.up-col button.up-row', { hasText: 'Work' }).first().click();
      await p.waitForTimeout(500);
      const box = p.locator('.notify-add input[type="number"]');
      const plus = p.locator('.notify-plus');
      const typeIn = async (keys) => {
        await box.click();
        await box.press('End');
        for (const k of keys) await box.press(k);
        await p.waitForTimeout(100);
      };
      if ((await box.inputValue()) !== '15') report(tag, `number box starts at "${await box.inputValue()}"`);
      await typeIn(['Backspace', 'Backspace']);
      if ((await box.inputValue()) !== '') report(tag, `cleared box shows "${await box.inputValue()}"`);
      if (!(await plus.isDisabled())) report(tag, '+ works with an empty box');
      await typeIn(['9', '0', '5']);
      if ((await box.inputValue()) !== '90') report(tag, `typed 905, box shows "${await box.inputValue()}" (want 90)`);
      await plus.click();
      await p.waitForTimeout(150);
      let chips = (await p.locator('.modal .remind-picker .chip').allTextContents()).map((s) => s.trim());
      if (!chips.includes(L.min90)) report(tag, `90 min chip missing: ${JSON.stringify(chips)}`);
      await typeIn(['Backspace', 'Backspace', '0']);
      if (!(await plus.isDisabled())) report(tag, '+ works with 0');
      await p.locator('.modal-head h2, .modal h2').first().click(); // leave the box
      await p.waitForTimeout(150);
      if ((await box.inputValue()) !== '90') report(tag, `left with 0, box shows "${await box.inputValue()}" (want the last good 90)`);
      await cut('.modal', 'event window (number box)');
      await shot('number');
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(300);
      const w1 = (await data()).events.find((e) => e.id === 'w1');
      if (JSON.stringify(w1.remindBefore) !== '[15,90]') report(tag, `number box saved ${JSON.stringify(w1.remindBefore)}`);
      // All-day: "1 days before" -> clear -> 3
      await p.locator('.up-col button.up-row', { hasText: 'Trip' }).first().click();
      await p.waitForTimeout(500);
      await p.locator('.notify-add select').selectOption('1');
      await p.waitForTimeout(150);
      if ((await box.inputValue()) !== '1') report(tag, `all-day box starts at "${await box.inputValue()}"`);
      await typeIn(['Backspace']);
      if ((await box.inputValue()) !== '') report(tag, `all-day cleared box shows "${await box.inputValue()}"`);
      await typeIn(['3']);
      await plus.click();
      await p.waitForTimeout(150);
      chips = (await p.locator('.modal .remind-picker .chip').allTextContents()).map((s) => s.trim());
      if (!chips.includes(L.days3)) report(tag, `3 days chip missing: ${JSON.stringify(chips)}`);
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(300);
      const t1 = (await data()).events.find((e) => e.id === 't1');
      if (JSON.stringify(t1.remindBefore) !== '[-540,900,3780]') report(tag, `all-day number saved ${JSON.stringify(t1.remindBefore)}`);
    });

    // ---------------------------------------------------------- Reminders work like events (owner, Dec 2026)
    // "Pills" rings weekly from 2 weeks ago at 08:30, so today is one of its days.
    const openPills = async () => {
      await reset('calendar');
      // (the day number: the middle of the square may be an event pill, which opens that event)
      await p.locator(`[data-date="${day(0)}"] .daynum`).first().click();
      await p.waitForTimeout(500);
      await p.locator('.item-row.reminder', { hasText: 'Pills' }).first().click();
      await p.waitForTimeout(500);
    };
    const pills = async () => (await data()).reminders.filter((r) => !r.deletedAt);
    await step('reminder only this day', async () => {
      await openPills();
      const shown = await p.locator('.modal input[type="date"]').first().inputValue();
      if (shown !== day(0)) report(tag, `reminder opened ${shown}, want the clicked day ${day(0)}`);
      const every = p.locator('.modal .repeat-every input');
      if (!(await every.count())) report(tag, 'reminder has no "every N"');
      if (!(await p.locator('.modal .repeat-until').count())) report(tag, 'reminder has no "until"');
      await p.locator('.modal .repeat-until').scrollIntoViewIfNeeded();
      await cut('.modal', 'reminder window');
      for (const f of await p.evaluate(onScreen, '.modal')) report(tag, `reminder window ${f}`);
      await shot('rem');
      await p.locator('.modal .title-input').fill('Pills (late)');
      await p.locator('.modal input[type="time"]').first().fill('10:00');
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(400);
      if (!(await p.locator('.repeat-ask').count())) return report(tag, 'no "this reminder repeats" question');
      const title = (await p.locator('.repeat-ask .modal-head h2, .repeat-ask h2').first().textContent()).trim();
      if (title !== L.askRem) report(tag, `reminder ask title "${title}"`);
      await cut('.repeat-ask', 'reminder ask');
      await clickText('.repeat-ask button', L.only);
      await p.waitForTimeout(400);
      const rs = await pills();
      const r1 = rs.find((r) => r.id === 'r1');
      const single = rs.find((r) => r.title === 'Pills (late)');
      if (JSON.stringify(r1.skipDates) !== JSON.stringify([day(0)]) || r1.title !== 'Pills' || r1.at !== `${day(-14)}T08:30`) report(tag, `reminder series ${JSON.stringify([r1.skipDates, r1.title, r1.at])}`);
      if (!single || single.repeat !== 'none' || single.at !== `${day(0)}T10:00` || 'skipDates' in single) report(tag, `reminder single ${JSON.stringify(single)}`);
    });
    await step('reminder all days', async () => {
      await openPills();
      await p.locator('.modal .title-input').fill('Vitamins');
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(400);
      await clickText('.repeat-ask button', L.all);
      await p.waitForTimeout(400);
      const rs = await pills();
      if (rs.length !== 1 || rs[0].title !== 'Vitamins' || rs[0].at !== `${day(-14)}T08:30`) report(tag, `reminder all days ${JSON.stringify(rs.map((r) => [r.title, r.at]))}`);
    });
    await step('reminder every N + until (no question)', async () => {
      await openPills();
      await p.locator('.modal .repeat-every input').fill('2');
      await p.locator('.repeat-until .segmented button').nth(1).click();
      await p.waitForTimeout(150);
      await p.locator('.repeat-until input[type="date"]').fill(day(30));
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(400);
      if (await p.locator('.repeat-ask').count()) report(tag, 'reminder asked for a repeat-rule change');
      const r1 = (await pills()).find((r) => r.id === 'r1');
      if (r1.repeatEvery !== 2 || r1.repeatUntil !== day(30) || r1.at !== `${day(-14)}T08:30`) report(tag, `reminder rules ${JSON.stringify([r1.repeatEvery, r1.repeatUntil, r1.at])}`);
    });
    await step('reminder delete one / all', async () => {
      await openPills();
      await clickText('.modal-foot button', L.del);
      await p.waitForTimeout(300);
      await clickText('.repeat-ask button', L.only);
      await p.waitForTimeout(400);
      let r1 = (await data()).reminders.find((r) => r.id === 'r1');
      if (JSON.stringify(r1.skipDates) !== JSON.stringify([day(0)]) || r1.deletedAt) report(tag, `reminder delete one ${JSON.stringify(r1.skipDates)}`);
      if ((await p.locator('.item-row.reminder', { hasText: 'Pills' }).count()) !== 0) report(tag, 'deleted day still shows the reminder');
      await clickText('.toast button', L.undo);
      await p.waitForTimeout(400);
      r1 = (await data()).reminders.find((r) => r.id === 'r1');
      if (r1.skipDates?.length) report(tag, `reminder undo left ${JSON.stringify(r1.skipDates)}`);
      await openPills();
      await clickText('.modal-foot button', L.del);
      await p.waitForTimeout(300);
      await clickText('.repeat-ask button', L.all);
      await p.waitForTimeout(400);
      r1 = (await data()).reminders.find((r) => r.id === 'r1');
      if (!r1?.deletedAt) report(tag, 'reminder delete all days did not delete');
    });
    await step('reminder stops repeating from a day', async () => {
      await openPills();
      await p.locator('.modal select').first().selectOption('none');
      await clickText('.modal-foot button', L.save);
      await p.waitForTimeout(400);
      if (await p.locator('.repeat-ask').count()) report(tag, 'asked when the reminder stopped repeating');
      const rs = await pills();
      const r1 = rs.find((r) => r.id === 'r1');
      const one = rs.find((r) => r.id !== 'r1');
      if (r1.repeat !== 'weekly' || r1.repeatUntil !== day(-1)) report(tag, `stop: series ${JSON.stringify([r1.repeat, r1.repeatUntil])}`);
      if (!one || one.repeat !== 'none' || one.at !== `${day(0)}T08:30`) report(tag, `stop: one-time ${JSON.stringify(one)}`);
    });
    await ctx.close();
  }

  // ---------------------------------------------------------- the reminder pop-up for all-day events
  for (const lang of process.env.ALERT === '0' ? [] : env('LANGS', ['en', 'he'])) {
    const tag = `alert-${lang}`;
    const L = W[lang];
    const ctx = await b.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    const now = new Date();
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 59, 50);
    await p.clock.install({ time: at });
    p.on('pageerror', (e) => problems.push(`${tag}: page error ${e.message}`));
    await p.goto('http://localhost:4173/');
    const d = seedData(lang, 'medium');
    const m = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
    const ad = (id, title, n, mins) => ({ ...m(id), title, allDay: true, start: `${day(n)}T00:00`, end: `${day(n)}T23:59`, color: 'lilac', notes: '', location: '', repeat: 'none', remindBefore: [mins], sound: 'builtin:chime' });
    d.events = [ad('a1', 'Trip', 1, 900), ad('a2', 'Party', 5, 5 * 1440 - 540), ad('a3', 'Birthday', 0, -540)];
    d.days = [];
    await p.evaluate((x) => {
      localStorage.clear();
      localStorage.setItem('bloom-data-v1', JSON.stringify(x));
    }, d);
    await p.reload();
    await p.waitForTimeout(500);
    await p.clock.fastForward(20000);
    await p.waitForTimeout(800);
    const cards = await p.locator('.alert-card').evaluateAll((els) => els.map((e) => [e.querySelector('.alert-title')?.textContent.trim(), e.querySelector('.alert-meta')?.textContent.trim()]));
    const by = Object.fromEntries(cards);
    if (!by.Trip?.startsWith(L.tomorrow)) problems.push(`${tag}: Trip says "${by.Trip}" (want ${L.tomorrow})`);
    if (!by.Party?.includes(L.in5)) problems.push(`${tag}: Party says "${by.Party}" (want ${L.in5})`);
    if (by.Birthday === undefined || /\d\d:\d\d/.test(by.Birthday)) problems.push(`${tag}: Birthday says "${by.Birthday}" (want Today, no clock time)`);
    if (/00:00/.test(cards.map((c) => c[1]).join())) problems.push(`${tag}: an all-day alert shows 00:00`);
    await p.screenshot({ path: `shots/c3-alert-${lang}.png` });
    await ctx.close();
  }

  await b.close();
  console.log(problems.length ? `PROBLEMS (${problems.length}):\n` + problems.join('\n') : 'calendar3: no problems found');
})();

// Phase 3 in the real desktop app (Electron): an all-day reminder pop-up says
// "Tomorrow" (no 00:00), "Only this day" on a repeating event is saved to
// the data file, and repeating bell reminders ring only on their real days
// (every N, a day taken out, until a date). EN + HE. Usage: npm run build && xvfb-run -a node qa/calendar3-electron.cjs
const { _electron } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');

const pad = (n) => String(n).padStart(2, '0');
const isoD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = (n) => {
  const d = new Date();
  return isoD(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
const W = { en: { tomorrow: 'Tomorrow', save: 'Save', only: 'Only this day' }, he: { tomorrow: 'מחר', save: 'שמירה', only: 'רק ביום הזה' } };

async function run(lang, problems) {
  const L = W[lang];
  const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'c3e-'));
  // The reminder rings at the start of the next minute (+1 if that is too close).
  const now = new Date();
  const ring = new Date(now.getTime() + (now.getSeconds() > 40 ? 120000 : 60000));
  ring.setSeconds(0, 0);
  const minuteOfDay = ring.getHours() * 60 + ring.getMinutes();
  // All-day "Trip" tomorrow, reminded "1 day before" at that minute: stored as 1440 - minute.
  const meta = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
  const ev = (id, title, start, end, x) => ({ ...meta(id), title, start, end, color: 'mint', notes: '', location: '', sound: 'builtin:chime', ...x });
  const tomorrowIsToday = ring.getDate() !== now.getDate(); // (just after midnight edge: skip)
  const hhmm = `${pad(ring.getHours())}:${pad(ring.getMinutes())}`;
  const rem = (id, title, from, x) => ({ ...meta(id), title, at: `${day(from)}T${hhmm}`, repeat: 'daily', sound: 'builtin:chime', note: '', ...x });
  fs.writeFileSync(
    path.join(ud, 'bloom-data.json'),
    JSON.stringify({
      schemaVersion: 3,
      deviceId: 'x',
      settings: { language: lang, startupGlance: false },
      events: [
        ev('t1', 'Trip', `${day(1)}T00:00`, `${day(1)}T23:59`, { allDay: true, repeat: 'none', remindBefore: [1440 - minuteOfDay] }),
        ev('y1', 'Yoga', `${day(-14)}T18:00`, `${day(-14)}T19:00`, { allDay: false, repeat: 'weekly', remindBefore: [] }),
      ],
      days: [],
      reminders: [
        rem('r1', 'Stretch', -2, { repeatEvery: 2 }), // every 2 days: rings today
        rem('r2', 'Water plants', -1, { skipDates: [day(0)] }), // today taken out
        rem('r3', 'Old one', -5, { repeatUntil: day(-1) }), // ended yesterday
        rem('r4', 'Every 3', -1, { repeatEvery: 3 }), // yesterday, then in 2 days
      ],
      countdowns: [],
      sounds: [],
      journal: [],
      money: [],
    }),
  );
  const app = await _electron.launch({
    executablePath: path.join(__dirname, '../node_modules/electron/dist/electron'),
    args: [path.join(__dirname, '..'), '--no-sandbox'],
    env: { ...process.env, BLOOM_USER_DATA: ud },
  });
  let p;
  for (let i = 0; i < 100 && !p; i++) {
    p = app.windows().find((w) => w.url().endsWith('index.html'));
    await new Promise((r) => setTimeout(r, 200));
  }
  await p.waitForSelector('.header, .rail');

  // 1) "Only this day" on the repeating event (Scheduled -> Repeating -> Yoga).
  const nextYoga = new Date().getHours() < 19 ? day(0) : day(7);
  await p.locator('.rail-tab').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('.up-repeating button.up-row', { hasText: 'Yoga' }).click();
  await p.waitForTimeout(400);
  const shown = await p.locator('.modal input[type="date"]').first().inputValue();
  if (shown !== nextYoga) problems.push(`${lang}: window opened ${shown}, want ${nextYoga}`);
  await p.locator('.modal .title-input').fill('Yoga (moved)');
  await p.locator('.modal-foot button', { hasText: L.save }).click();
  await p.waitForTimeout(300);
  await p.locator('.repeat-ask button', { hasText: L.only }).click();
  await p.waitForTimeout(1500);
  const file = JSON.parse(fs.readFileSync(path.join(ud, 'bloom-data.json'), 'utf8'));
  const y = file.events.find((e) => e.id === 'y1');
  const single = file.events.find((e) => e.title === 'Yoga (moved)');
  if (JSON.stringify(y?.skipDates) !== JSON.stringify([nextYoga])) problems.push(`${lang}: file skipDates ${JSON.stringify(y?.skipDates)}`);
  if (!single || single.repeat !== 'none' || single.start !== `${nextYoga}T18:00`) problems.push(`${lang}: file single ${JSON.stringify(single && [single.repeat, single.start])}`);
  await p.screenshot({ path: path.join(__dirname, 'shots', `c3e-main-${lang}.png`) });

  // 1b) The reminder number box (owner's bug, Dec 2026): empty it key by key, type 45.
  await p.locator('.up-row', { hasText: 'Yoga (moved)' }).first().click();
  await p.waitForTimeout(400);
  const box = p.locator('.notify-add input[type="number"]');
  await box.click();
  await box.press('End');
  await box.press('Backspace');
  await box.press('Backspace');
  if ((await box.inputValue()) !== '') problems.push(`${lang}: emptied number box shows "${await box.inputValue()}"`);
  await box.press('4');
  await box.press('5');
  await p.locator('.notify-plus').click();
  await p.waitForTimeout(200);
  await p.locator('.modal-foot button', { hasText: L.save }).click();
  await p.waitForTimeout(1500);
  const moved = JSON.parse(fs.readFileSync(path.join(ud, 'bloom-data.json'), 'utf8')).events.find((e) => e.title === 'Yoga (moved)');
  if (JSON.stringify(moved?.remindBefore) !== '[45]') problems.push(`${lang}: number box saved ${JSON.stringify(moved?.remindBefore)} (want [45])`);

  // 2) The all-day reminder pop-up.
  if (!tomorrowIsToday) {
    const deadline = ring.getTime() + 20000;
    let pop;
    while (Date.now() < deadline && !pop) {
      await new Promise((r) => setTimeout(r, 1000));
      pop = app.windows().find((w) => w.url().includes('popup'));
      if (pop && !(await pop.locator('.alert-card').count().catch(() => 0))) pop = undefined;
    }
    if (!pop) problems.push(`${lang}: no reminder pop-up`);
    else {
      await new Promise((r) => setTimeout(r, 1500));
      const cards = await pop.locator('.alert-card').evaluateAll((els) => els.map((e) => [e.querySelector('.alert-title')?.textContent.trim(), e.querySelector('.alert-meta')?.textContent.trim()]));
      const by = Object.fromEntries(cards);
      const meta = by.Trip ?? '';
      if (!meta.startsWith(L.tomorrow) || /\d\d:\d\d/.test(meta)) problems.push(`${lang}: pop-up says "${meta}" (want ${L.tomorrow}, no clock time)`);
      const titles = cards.map((c) => c[0]).sort().join(', ');
      if (titles !== 'Stretch, Trip') problems.push(`${lang}: pop-up shows ${titles} (want Stretch, Trip)`);
      await pop.screenshot({ path: path.join(__dirname, 'shots', `c3e-popup-${lang}.png`) });
    }
  }
  await app.evaluate(({ app }) => app.quit());
}

(async () => {
  const problems = [];
  for (const lang of ['en', 'he']) await run(lang, problems).catch((e) => problems.push(`${lang}: ${e.message.split('\n')[0]}`));
  console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'calendar3-electron: no problems found');
})();

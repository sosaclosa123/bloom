// Stickers (owner, Dec 2026): no badge on locked / repeating stickers; tap a
// locked sticker = "Unlock" bubble; unlock = tools (lock, rotate, delete).
// PC + phone, EN/HE. Usage: qa/run.sh sticker-lock.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const problems = [];
  for (const [phone, lang] of [[false, 'en'], [false, 'he'], [true, 'en'], [true, 'he']]) {
    const ctx = await b.newContext(phone ? { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(`${lang} ${phone}: ${e.message}`));
    await p.goto('http://localhost:4173/' + (phone ? '?phone' : ''));
    const n = new Date();
    const date = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-15`;
    await p.evaluate(([lang, date]) => {
      const m = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
      const ev = { ...m('e1'), title: 'Gym', allDay: false, start: `${date.slice(0, 8)}01T08:00`, end: `${date.slice(0, 8)}01T09:00`, color: 'mint', notes: '', location: '', repeat: 'daily', remindBefore: [], sound: 'builtin:chime', stickers: [{ id: 's2', kind: 'gym', x: 0.3, y: 0.6, size: 40, rot: 0, locked: true, from: `${date.slice(0, 8)}01` }] };
      const day = { ...m('d1'), date, status: '', headline: '', cards: [], stickers: [{ id: 's1', kind: 'flowers', x: 0.7, y: 0.6, size: 44, rot: 0, locked: true }] };
      localStorage.setItem('bloom-data-v1', JSON.stringify({ schemaVersion: 4, deviceId: 'x', settings: { language: lang }, events: [ev], days: [day], reminders: [], countdowns: [], sounds: [], journal: [], money: [], health: [] }));
      localStorage.setItem('bloom-tab', 'calendar');
    }, [lang, date]);
    await p.reload();
    await p.waitForTimeout(900);
    const tag = `${phone ? 'phone' : 'pc'}-${lang}`;
    if (await p.locator('.sticker-repeat-badge, .sticker-unlock').count()) problems.push(`${tag}: a badge still covers stickers`);
    const st = p.locator(`.cell[data-date="${date}"] .placed-sticker.locked`).first();
    if (!(await st.count())) { problems.push(`${tag}: no locked sticker on the day`); await ctx.close(); continue; }
    await st.click();
    await p.waitForTimeout(250);
    if (!(await p.locator('.sticker-unlock-btn').count())) problems.push(`${tag}: tapping a locked sticker shows no Unlock`);
    await p.screenshot({ path: `shots/sticker-unlock-${tag}.png` });
    await p.locator('.sticker-unlock-btn').click();
    await p.waitForTimeout(250);
    if (!(await p.locator('.sticker-tools button').count())) problems.push(`${tag}: no tools after unlocking`);
    await p.screenshot({ path: `shots/sticker-tools-${tag}.png` });
    // The tools must really be clickable (not under event pills): lock it again.
    await p.locator('.sticker-tools button').first().click({ timeout: 3000 }).catch(() => problems.push(`${tag}: tools covered`));
    await p.waitForTimeout(250);
    if (await p.locator('.sticker-tools button').count()) problems.push(`${tag}: lock did not close the tools`);
    // Tapping elsewhere closes an open bubble.
    await st.click();
    await p.waitForTimeout(200);
    await p.mouse.click(5, 300);
    await p.waitForTimeout(200);
    if (await p.locator('.sticker-unlock-btn').count()) problems.push(`${tag}: bubble did not close on outside tap`);
    await ctx.close();
  }
  await b.close();
  console.log(problems.length ? problems.join('\n') : 'sticker-lock: all good');
})();

// Backups in the browser / phone layout (the same restore code as the Android
// app): "Save backup" carries the visit's document; "Restore backup" brings back
// an event and a visit deleted after the backup (and the document), keeps a
// newer edit, and gives brought-back items a new save time. EN + HE, phone.
// Usage: qa/run.sh backup-web.cjs (needs the preview on :4173)
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');

const pad = (n) => String(n).padStart(2, '0');
const isoD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = isoD(new Date());
const W = {
  en: { backup: 'Backup', save: 'Save backup…', restore: 'Restore backup…', restored: 'Backup restored' },
  he: { backup: 'גיבוי', save: 'שמירת גיבוי…', restore: 'שחזור גיבוי…', restored: 'הגיבוי שוחזר' },
};

(async () => {
  const problems = [];
  const browser = await chromium.launch();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bkw-'));
  for (const lang of ['en', 'he']) {
    const L = W[lang];
    const tag = `${lang} phone`;
    const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, acceptDownloads: true });
    const p = await ctx.newPage();
    const meta = (id, t = 1, del = null) => ({ id, createdAt: 1, updatedAt: t, deletedAt: del, ownerId: 'local', visibility: 'private' });
    const ev = (id, title, t, del) => ({ ...meta(id, t, del), title, start: `${today}T10:00`, end: `${today}T11:00`, allDay: false, repeat: 'none', color: 'mint', notes: '', location: '', sound: 'builtin:chime', remindBefore: [] });
    const base = { schemaVersion: 3, deviceId: 'x', settings: { language: lang, healthEnabled: true, weekStart: 0 }, days: [], reminders: [], countdowns: [], sounds: [], journal: [], money: [] };
    const pdfB64 = Buffer.from(`%PDF-1.4\n% Bloom web test ${lang}\n`).toString('base64');
    const visit = (t, del) => ({ ...meta('v1', t, del), kind: 'visit', date: today, doctor: 'Dr. Levi', notes: '', eventId: null, docs: [{ id: 'd1', fileName: 'doc1.pdf', name: 'Blood test.pdf' }] });
    // The backup (made earlier): Dentist, Gym (old name), the visit + its document.
    const backupFile = path.join(out, `backup-${lang}.json`);
    fs.writeFileSync(backupFile, JSON.stringify({ ...base, settings: { language: lang === 'en' ? 'he' : 'en' }, events: [ev('e1', 'Dentist', 100), ev('e2', 'Gym', 100)], health: [visit(100)], photoFiles: { 'doc1.pdf': pdfB64 } }));
    // This device now: Dentist + the visit deleted since, Gym renamed, Swim added, no document file.
    const now = { ...base, events: [ev('e1', 'Dentist', 5000, 5000), ev('e2', 'Gym (new time)', 4000), ev('e3', 'Swim', 4000)], health: [visit(5000, 5000)] };
    await p.addInitScript((d) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.clear();
        localStorage.setItem('bloom-data-v1', JSON.stringify(d));
        sessionStorage.setItem('seeded', '1');
      }
    }, now);
    await p.goto('http://localhost:4173/?phone');
    await p.waitForSelector('.phone');
    await p.waitForTimeout(800);
    const openBackup = async () => {
      await p.locator('.phone-gear').click();
      await p.waitForSelector('[role=dialog]');
      await p.locator('.settings-tabs button').filter({ hasText: new RegExp(`^${L.backup}$`) }).first().click();
      await p.waitForTimeout(300);
    };
    await openBackup();
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[role=dialog] button', { hasText: L.restore }).click()]);
    await chooser.setFiles(backupFile);
    await p.waitForTimeout(800);
    const toast = await p.locator('.toast').allTextContents();
    if (!toast.some((t) => t.includes(L.restored))) problems.push(`${tag}: no "${L.restored}" toast (${toast.join(' | ')})`);
    await p.screenshot({ path: path.join(__dirname, 'shots', `backup-web-${lang}.png`) });
    const st = await p.evaluate(() => ({ data: JSON.parse(localStorage.getItem('bloom-data-v1')), photos: JSON.parse(localStorage.getItem('bloom-photos-v1') || '{}') }));
    const by = Object.fromEntries(st.data.events.map((e) => [e.id, e]));
    if (!by.e1 || by.e1.deletedAt) problems.push(`${tag}: Dentist didn't come back`);
    else if (!(by.e1.updatedAt > 5000)) problems.push(`${tag}: Dentist kept an old save time`);
    if (by.e2?.title !== 'Gym (new time)') problems.push(`${tag}: newer edit lost (${by.e2?.title})`);
    if (!by.e3 || by.e3.deletedAt) problems.push(`${tag}: Swim (added after) is gone`);
    const v = st.data.health.find((h) => h.id === 'v1');
    if (!v || v.deletedAt) problems.push(`${tag}: the visit didn't come back`);
    if (st.photos['doc1.pdf'] !== `data:application/pdf;base64,${pdfB64}`) problems.push(`${tag}: document not restored (${String(st.photos['doc1.pdf']).slice(0, 40)})`);
    if (st.data.settings.language !== lang || st.data.settings.weekStart !== 0) problems.push(`${tag}: settings replaced by the backup's`);
    // Save backup: the file has the document again (same format as the PC).
    const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('[role=dialog] button', { hasText: L.save }).click()]);
    const savedPath = path.join(out, `saved-${lang}.json`);
    await dl.saveAs(savedPath);
    const saved = JSON.parse(fs.readFileSync(savedPath, 'utf8'));
    if (saved.photoFiles?.['doc1.pdf'] !== pdfB64) problems.push(`${tag}: saved backup lacks the document`);
    // On screen after closing settings: Dentist is back in the calendar.
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    if (!(await p.locator('body').innerText()).includes('Dentist')) problems.push(`${tag}: Dentist not on screen`);
    await ctx.close();
  }
  await browser.close();
  console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'backup-web: no problems');
  process.exit(problems.length ? 1 : 0);
})();

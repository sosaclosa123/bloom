// Backups in the real desktop app (Electron), through the Settings > Backup
// buttons: "Save backup" and the weekly copy both carry the document of a
// doctor visit; "Restore backup" brings back an event and a visit deleted
// after the backup (and the document file), keeps a newer edit and anything
// added later, never deletes, and keeps this computer's settings. Brought-back
// items get a new save time (so they sync to the account too). EN + HE.
// Usage: npm run build && xvfb-run -a node qa/backup-electron.cjs
const { _electron } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');

const pad = (n) => String(n).padStart(2, '0');
const isoD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = isoD(new Date());
const W = {
  en: { backup: 'Backup', save: 'Save backup…', restore: 'Restore backup…', choose: 'Choose a folder', restored: 'Backup restored' },
  he: { backup: 'גיבוי', save: 'שמירת גיבוי…', restore: 'שחזור גיבוי…', choose: 'בחירת תיקייה', restored: 'הגיבוי שוחזר' },
};

async function run(lang, problems) {
  const L = W[lang];
  const tag = lang;
  const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'bke-'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bke-out-'));
  const saved = path.join(out, 'my-backup.json');
  const weekly = path.join(out, 'weekly');
  fs.mkdirSync(weekly);
  fs.writeFileSync(path.join(weekly, 'notes.txt'), 'not ours'); // never touched
  const pdf = Buffer.from(`%PDF-1.4\n% Bloom test document ${lang}\n${'x'.repeat(4000)}`);
  fs.mkdirSync(path.join(ud, 'photos'), { recursive: true });
  fs.writeFileSync(path.join(ud, 'photos', 'doc1.pdf'), pdf);
  const meta = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
  const ev = (id, title) => ({ ...meta(id), title, start: `${today}T10:00`, end: `${today}T11:00`, allDay: false, repeat: 'none', color: 'mint', notes: '', location: '', sound: 'builtin:chime', remindBefore: [] });
  fs.writeFileSync(
    path.join(ud, 'bloom-data.json'),
    JSON.stringify({
      schemaVersion: 3,
      deviceId: 'x',
      settings: { language: lang, startupGlance: false, healthEnabled: true },
      events: [ev('e1', 'Dentist'), ev('e2', 'Gym')],
      days: [],
      reminders: [],
      countdowns: [],
      sounds: [],
      journal: [],
      money: [],
      health: [{ ...meta('v1'), kind: 'visit', date: today, doctor: 'Dr. Levi', notes: '', eventId: null, docs: [{ id: 'd1', fileName: 'doc1.pdf', name: 'Blood test.pdf' }] }],
    }),
  );
  const app = await _electron.launch({
    executablePath: path.join(__dirname, '../node_modules/electron/dist/electron'),
    args: [path.join(__dirname, '..'), '--no-sandbox'],
    env: { ...process.env, BLOOM_USER_DATA: ud },
  });
  // The Save / Open windows answer by themselves: the backup file, or the weekly folder.
  await app.evaluate(({ dialog }, f) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: f.saved });
    dialog.showOpenDialog = async (_w, o) => ({ canceled: false, filePaths: [o && o.properties && o.properties.includes('openDirectory') ? f.weekly : f.saved] });
  }, { saved, weekly });
  let p;
  for (let i = 0; i < 100 && !p; i++) {
    p = app.windows().find((w) => w.url().endsWith('index.html'));
    await new Promise((r) => setTimeout(r, 200));
  }
  await p.waitForSelector('.header, .rail');
  const dataFile = () => JSON.parse(fs.readFileSync(path.join(ud, 'bloom-data.json'), 'utf8'));
  const openBackup = async () => {
    await p.locator('.rail button').last().click();
    await p.waitForSelector('[role=dialog]');
    await p.locator('.settings-tabs button').filter({ hasText: new RegExp(`^${L.backup}$`) }).first().click();
    await p.waitForTimeout(300);
  };
  const closeSettings = async () => {
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  };

  // 1) Save backup: the file holds the data + the visit's document.
  await openBackup();
  await p.locator('[role=dialog] button', { hasText: L.save }).click();
  await p.waitForTimeout(800);
  const b = fs.existsSync(saved) ? JSON.parse(fs.readFileSync(saved, 'utf8')) : null;
  if (!b) problems.push(`${tag}: no saved backup`);
  else {
    if (b.photoFiles?.['doc1.pdf'] !== pdf.toString('base64')) problems.push(`${tag}: saved backup lacks the document`);
    if (!b.events?.some((e) => e.id === 'e1')) problems.push(`${tag}: saved backup lacks events`);
  }

  // 2) Weekly backup: choose a folder -> a dated file with the document, nothing half-written.
  await p.locator('[role=dialog] button', { hasText: L.choose }).click();
  await p.waitForTimeout(800);
  const names = fs.readdirSync(weekly);
  const wk = names.find((n) => /^bloom-backup-\d{4}-\d{2}-\d{2}\.json$/.test(n));
  if (!wk) problems.push(`${tag}: no weekly file (${names.join(', ')})`);
  else {
    const w = JSON.parse(fs.readFileSync(path.join(weekly, wk), 'utf8'));
    if (w.photoFiles?.['doc1.pdf'] !== pdf.toString('base64')) problems.push(`${tag}: weekly backup lacks the document`);
    if (!w.health?.some((h) => h.id === 'v1')) problems.push(`${tag}: weekly backup lacks Health`);
  }
  if (names.some((n) => n.endsWith('.tmp'))) problems.push(`${tag}: half-written file left: ${names.join(', ')}`);
  if (!names.includes('notes.txt')) problems.push(`${tag}: other files in the folder were touched`);
  await closeSettings();

  // 3) After the backup: delete Dentist + the visit (and its file), rename Gym, add Swim.
  await p.evaluate(async () => {
    const api = window.bloomDesktop;
    const snap = await api.load();
    const gym = snap.events.find((e) => e.id === 'e2');
    await api.remove('events', 'e1');
    await api.remove('health', 'v1');
    await api.upsert('events', { ...gym, title: 'Gym (new time)', updatedAt: Date.now() });
    await api.upsert('events', { ...gym, id: 'e3', title: 'Swim', createdAt: Date.now(), updatedAt: Date.now() });
  });
  fs.unlinkSync(path.join(ud, 'photos', 'doc1.pdf'));
  await p.evaluate(() => window.bloomDesktop.updateSettings({ weekStart: 0 }));
  await p.waitForTimeout(1500);
  const before = dataFile();
  const delAt = before.events.find((e) => e.id === 'e1')?.deletedAt;
  if (!delAt) problems.push(`${tag}: setup: Dentist wasn't deleted`);

  // 4) Restore the saved backup.
  await openBackup();
  await p.locator('[role=dialog] button', { hasText: L.restore }).click();
  await p.waitForTimeout(500);
  const toast = await p.locator('.toast').allTextContents();
  if (!toast.some((t) => t.includes(L.restored))) problems.push(`${tag}: no "${L.restored}" toast (${toast.join(' | ')})`);
  await p.screenshot({ path: path.join(__dirname, 'shots', `backup-settings-${lang}.png`) });
  await closeSettings();
  await p.waitForTimeout(1500);
  const after = dataFile();
  const by = Object.fromEntries(after.events.map((e) => [e.id, e]));
  if (!by.e1 || by.e1.deletedAt) problems.push(`${tag}: Dentist didn't come back`);
  else if (!(by.e1.updatedAt > delAt)) problems.push(`${tag}: Dentist has an old save time (won't sync): ${by.e1.updatedAt} <= ${delAt}`);
  if (by.e2?.title !== 'Gym (new time)') problems.push(`${tag}: newer edit lost: ${by.e2?.title}`);
  if (!by.e3 || by.e3.deletedAt) problems.push(`${tag}: item added after the backup is gone`);
  const v = after.health.find((h) => h.id === 'v1');
  if (!v || v.deletedAt) problems.push(`${tag}: the visit didn't come back`);
  const back = path.join(ud, 'photos', 'doc1.pdf');
  if (!fs.existsSync(back) || !fs.readFileSync(back).equals(pdf)) problems.push(`${tag}: the document file didn't come back`);
  if (after.settings.weekStart !== 0) problems.push(`${tag}: this computer's settings were replaced`);
  // On screen: Dentist is in the calendar again.
  const onScreen = await p.locator('body').innerText();
  if (!onScreen.includes('Dentist')) problems.push(`${tag}: Dentist not on screen after restore`);
  await p.screenshot({ path: path.join(__dirname, 'shots', `backup-after-${lang}.png`) });
  await app.evaluate(({ app }) => app.quit());
}

(async () => {
  const problems = [];
  fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
  for (const lang of ['en', 'he']) {
    try {
      await run(lang, problems);
    } catch (e) {
      problems.push(`${lang}: failed ${e.message.split('\n')[0]}`);
    }
  }
  console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'backup-electron: no problems');
  process.exit(problems.length ? 1 : 0);
})();

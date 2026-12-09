// Desktop (Electron): Health > Kitchen in the real app (EN + HE), cook a dish
// to the end and log it; the food line must be saved to the data file.
// Usage: npm run build && xvfb-run -a node qa/kitchen-electron.cjs
const { _electron } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const problems = [];
  for (const lang of ['en', 'he']) {
    const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'kt-'));
    const meta = (id) => ({ id, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' });
    const data = {
      schemaVersion: 4, deviceId: 'x', settings: { language: lang, healthEnabled: true, startupGlance: false },
      events: [], days: [], reminders: [], countdowns: [], sounds: [], journal: [], money: [],
      health: [{ ...meta('pr'), kind: 'profile', age: 30, sex: 'male', heightCm: 178, weightKg: 80, activity: 'light', exerciseMin: 20, hot: 'no', fluidLimit: false, fluidLimitMl: null, glassMl: 250, ibdType: null, ibdLocation: '', ibdMeds: '', ostomy: null, typicalStools: null, triggerFoods: '', done: true, completed: true, qVersion: 2, goal: 'gain', pace: 'normal' }],
    };
    fs.writeFileSync(path.join(ud, 'bloom-data.json'), JSON.stringify(data));
    const app = await _electron.launch({ executablePath: path.join(__dirname, '../node_modules/electron/dist/electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, BLOOM_USER_DATA: ud } });
    // The main window (the reminder pop-up window may open first).
    await app.firstWindow();
    let w = null;
    for (let i = 0; i < 50 && !w; i++) {
      w = app.windows().find((x) => x.url().endsWith('index.html')) ?? null;
      if (!w) await new Promise((r) => setTimeout(r, 200));
    }
    w.on('pageerror', (e) => problems.push(`${lang}: page error ${e.message}`));
    await w.waitForTimeout(2500);
    await w.evaluate(() => {
      localStorage.setItem('bloom-tab', 'health');
      localStorage.setItem('bloom-health-tab', 'kitchen');
    });
    await w.reload();
    await w.waitForSelector('.kt-idea', { timeout: 10000 }).catch(() => problems.push(`${lang}: kitchen did not load`));
    await w.waitForTimeout(500);
    await w.screenshot({ path: path.join(__dirname, 'shots', `kt-electron-${lang}.png`), timeout: 8000 }).catch(() => console.log(lang, '(screenshot skipped: no frame from the virtual screen)'));
    await w.locator('.kt-actions .btn-primary').click();
    await w.locator('.kt-view .modal-foot .btn-primary').click();
    const steps = await w.locator('.kt-cook-dots i').count();
    for (let i = 0; i < steps; i++) {
      await w.locator('.kt-cook-nav .btn-primary').click();
      await w.waitForTimeout(100);
    }
    await w.locator('.kt-cook-end .btn-primary').click();
    await w.waitForTimeout(2500); // file save
    const saved = JSON.parse(fs.readFileSync(path.join(ud, 'bloom-data.json'), 'utf8'));
    const f = (saved.health || []).filter((x) => x.kind === 'food' && String(x.productId).startsWith('kitchen:'));
    console.log(lang, 'logged:', f.map((x) => `${x.text} ${x.kcal} kcal ${x.protein} g protein (${x.kosher})`).join(', ') || 'NOTHING');
    if (f.length !== 1) problems.push(`${lang}: dish not saved to the file`);
    await app.evaluate(({ app }) => app.quit());
  }
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'kitchen-electron: all good');
})();

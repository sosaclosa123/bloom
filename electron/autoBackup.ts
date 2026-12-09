// Weekly copy of all Bloom data (Health included, with the documents of
// doctor visits) to a folder the person chose (e.g. OneDrive). Keeps the last
// 8 copies there. Checked at start-up and every few hours while Bloom runs.
import { existsSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { autoBackupDue, autoBackupName, backupFileNames, backupsToDelete, SAFE_FILE, type AutoBackupState } from '../src/shared/backup';
import { StateFile, type FileStore } from './store';

/**
 * One backup file, the same for "Save backup" and the weekly copy: all the
 * data plus the files it uses (doctor-visit documents, journal photos, custom
 * reminder sounds), so restoring it anywhere brings everything back.
 */
export function backupJson(store: FileStore): string {
  const snap = store.get();
  const soundFiles: Record<string, string> = {};
  for (const s of snap.sounds) {
    const f = join(store.soundsDir, s.fileName);
    if (!s.deletedAt && SAFE_FILE.test(s.fileName) && existsSync(f)) soundFiles[s.fileName] = readFileSync(f).toString('base64');
  }
  const photoFiles: Record<string, string> = {};
  for (const name of backupFileNames(snap)) {
    const f = join(store.photosDir, name);
    if (existsSync(f)) photoFiles[name] = readFileSync(f).toString('base64');
  }
  return JSON.stringify({ ...snap, soundFiles, photoFiles });
}

const CHECK_MS = 3 * 3600 * 1000;

export class AutoBackup {
  private state = new StateFile<{ last: number | null; error: string | null }>('auto-backup.json', { last: null, error: null });
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private store: FileStore,
    private onChange: (s: AutoBackupState) => void,
  ) {}

  private folder(): string | null {
    return this.store.get().settings.backupFolder ?? null;
  }

  get(): AutoBackupState {
    const s = this.state.read();
    return { folder: this.folder(), last: s.last, error: s.error };
  }

  start() {
    this.check();
    this.timer = setInterval(() => this.check(), CHECK_MS);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
  }

  /** Runs the weekly backup if it's due. */
  check() {
    if (this.folder() && autoBackupDue(this.state.read().last, Date.now())) this.run();
  }

  /** Back up now: everything (as "Save backup") goes into the folder. */
  run(): AutoBackupState {
    const folder = this.folder();
    if (!folder) return this.get();
    try {
      if (!existsSync(folder) || !statSync(folder).isDirectory()) throw new Error('folder-missing');
      // Written next to it first, so a half-written file never looks like a backup.
      const target = join(folder, autoBackupName(new Date()));
      writeFileSync(`${target}.tmp`, backupJson(this.store), 'utf8');
      renameSync(`${target}.tmp`, target);
      for (const f of backupsToDelete(readdirSync(folder))) {
        try {
          unlinkSync(join(folder, f));
        } catch {
          /* keep going */
        }
      }
      this.state.write({ last: Date.now(), error: null });
    } catch (e) {
      const prev = this.state.read();
      this.state.write({ last: prev.last, error: e instanceof Error && e.message === 'folder-missing' ? 'folder-missing' : 'write-failed' });
    }
    const s = this.get();
    this.onChange(s);
    return s;
  }
}

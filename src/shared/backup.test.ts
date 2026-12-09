import { describe, expect, it } from 'vitest';
import { autoBackupDue, autoBackupName, backupFileNames, backupFilesIn, backupPieces, backupsToDelete, base64DataUrl, dataUrlBase64, fileMime } from './backup';
import { emptySnapshot, restoreBackup } from './db';
import type { CalendarEvent, HealthItem, Snapshot } from './types';

describe('automatic backups', () => {
  it('names files by date and keeps the newest 8 of our own files', () => {
    expect(autoBackupName(new Date(2026, 10, 3))).toBe('bloom-backup-2026-11-03.json');
    const names = Array.from({ length: 10 }, (_, i) => autoBackupName(new Date(2026, 0, 1 + i * 7)));
    expect(backupsToDelete([...names, 'notes.txt', 'bloom-backup-old.json'])).toEqual([names[0], names[1]]);
    expect(backupsToDelete(names.slice(0, 3))).toEqual([]);
    // A backup that was cut off half-way is cleaned up next time.
    expect(backupsToDelete([names[0], 'bloom-backup-2026-01-08.json.tmp', 'my.json.tmp'])).toEqual(['bloom-backup-2026-01-08.json.tmp']);
  });
  it('is due weekly', () => {
    const now = Date.now();
    expect(autoBackupDue(null, now)).toBe(true);
    expect(autoBackupDue(now - 6 * 86400000, now)).toBe(false);
    expect(autoBackupDue(now - 7 * 86400000, now)).toBe(true);
  });
});

const meta = (id: string, updatedAt: number, deletedAt: number | null = null) => ({ id, createdAt: 1, updatedAt, deletedAt, ownerId: 'local', visibility: 'private' as const });
const ev = (id: string, title: string, updatedAt: number, deletedAt: number | null = null) =>
  ({ ...meta(id, updatedAt, deletedAt), title, start: '2026-12-01T10:00', end: '2026-12-01T11:00', allDay: false, repeat: 'none', reminders: [] }) as unknown as CalendarEvent;
const snap = (events: CalendarEvent[], health: HealthItem[] = []): Snapshot => ({ ...emptySnapshot('dev'), events, health });

describe('restoring a backup', () => {
  const NOW = 5000;
  it('brings back what was deleted after the backup, with a new save time so it syncs', () => {
    const backup = snap([ev('a', 'Dentist', 100)]);
    const local = snap([ev('a', 'Dentist', 300, 300)]);
    const out = restoreBackup(local, backup, NOW);
    expect(out.events).toHaveLength(1);
    expect(out.events[0]).toMatchObject({ id: 'a', title: 'Dentist', deletedAt: null, updatedAt: NOW });
  });
  it('keeps newer changes made here and things added after the backup', () => {
    const backup = snap([ev('a', 'Old name', 100), ev('b', 'Gym', 100)]);
    const local = snap([ev('a', 'New name', 200), ev('c', 'Added later', 250)]);
    const out = restoreBackup(local, backup, NOW);
    const by = Object.fromEntries(out.events.map((e) => [e.id, e]));
    expect(by.a.title).toBe('New name');
    expect(by.a.updatedAt).toBe(200);
    expect(by.b).toMatchObject({ title: 'Gym', updatedAt: 100 }); // missing here: comes back as it was
    expect(by.c.title).toBe('Added later');
  });
  it('takes a newer version from the backup and never deletes anything', () => {
    const backup = snap([ev('a', 'Edited on the phone', 400), ev('d', 'Deleted there', 500, 500)]);
    const local = snap([ev('a', 'Older', 200), ev('d', 'Still here', 100)]);
    const out = restoreBackup(local, backup, NOW);
    const by = Object.fromEntries(out.events.map((e) => [e.id, e]));
    expect(by.a.title).toBe('Edited on the phone');
    expect(by.d).toMatchObject({ title: 'Still here', deletedAt: null });
  });
  it('a save time never goes back (clock behind the deletion)', () => {
    const out = restoreBackup(snap([ev('a', 'X', 100, 9000)]), snap([ev('a', 'X', 50)]), NOW);
    expect(out.events[0].updatedAt).toBe(9001);
  });
  it("keeps this device's settings and Health stays private", () => {
    const local = snap([]);
    local.settings = { ...local.settings, language: 'he' };
    const backup = snap([], [{ ...meta('h', 100), visibility: 'shared', kind: 'water', date: '2026-12-01', ml: 250 } as unknown as HealthItem]);
    backup.settings = { ...backup.settings, language: 'en' };
    const out = restoreBackup(local, backup, NOW);
    expect(out.settings.language).toBe('he');
    expect(out.health[0].visibility).toBe('private');
  });
});

describe('files inside a backup', () => {
  it('lists documents of visits and journal photos (not deleted ones, only safe names)', () => {
    const s = snap([], [
      { ...meta('v1', 1), kind: 'visit', docs: [{ id: 'x', fileName: 'x1.pdf', name: 'Blood test.pdf' }] },
      { ...meta('v2', 1, 5), kind: 'visit', docs: [{ id: 'y', fileName: 'y1.pdf', name: 'Old.pdf' }] },
      { ...meta('v3', 1), kind: 'visit', docs: [{ id: 'z', fileName: '../evil.pdf', name: 'Evil' }] },
    ] as unknown as HealthItem[]);
    s.journal = [{ ...meta('j', 1), date: '2026-12-01', text: '', photos: [{ id: 'p', fileName: 'p1.jpg', name: 'p' }] }] as unknown as Snapshot['journal'];
    expect(backupFileNames(s).sort()).toEqual(['p1.jpg', 'x1.pdf']);
  });
  it('keeps files the same way on PC and phone (base64 without the data: part)', () => {
    expect(fileMime('a.PDF')).toBe('application/pdf');
    expect(fileMime('a.png')).toBe('image/png');
    expect(fileMime('a.jpg')).toBe('image/jpeg');
    expect(dataUrlBase64('data:application/pdf;base64,QUJD')).toBe('QUJD');
    expect(dataUrlBase64('hello')).toBeNull();
    expect(base64DataUrl('d.pdf', 'QUJD')).toBe('data:application/pdf;base64,QUJD');
    expect(backupFilesIn({ photoFiles: { 'a.pdf': 'QUJD', '../x.pdf': 'QUJD', 'b.jpg': 5 } }, 'photoFiles')).toEqual({ 'a.pdf': 'QUJD' });
    expect(backupFilesIn(null, 'photoFiles')).toEqual({});
  });
});

describe('phone backup written in pieces', () => {
  it('joins into the same backup (with and without files)', () => {
    const s = snap([ev('a', 'Dentist', 100)]);
    const data = JSON.stringify(s);
    const one = JSON.parse(backupPieces.head(data) + backupPieces.file('x1.pdf', 'QUJD', true) + backupPieces.file('p1.jpg', 'REVG', false) + backupPieces.tail);
    expect(one).toEqual({ ...s, photoFiles: { 'x1.pdf': 'QUJD', 'p1.jpg': 'REVG' } });
    expect(JSON.parse(backupPieces.head(data) + backupPieces.tail)).toEqual({ ...s, photoFiles: {} });
    // A restore reads it back the same way as a PC backup.
    expect(backupFilesIn(one, 'photoFiles')).toEqual({ 'x1.pdf': 'QUJD', 'p1.jpg': 'REVG' });
  });
});

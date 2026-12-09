// Backups: pure rules. Weekly copies go to a folder the person chooses (PC,
// e.g. OneDrive) or the phone's Documents/Bloom; the apps do the file work
// (electron/autoBackup.ts, src/platform/android.ts).
import type { Snapshot } from './types';

export const AUTO_BACKUP_KEEP = 8;
export const AUTO_BACKUP_EVERY_MS = 7 * 24 * 3600 * 1000; // weekly

/** File name for a backup made on `d` (local date). */
export function autoBackupName(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `bloom-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

const OURS = /^bloom-backup-\d{4}-\d{2}-\d{2}\.json$/;
const HALF_WRITTEN = /^bloom-backup-\d{4}-\d{2}-\d{2}\.json\.tmp$/;

/**
 * Our own backup files beyond the newest `keep`, plus half-written ones left
 * by a backup that was cut off (other files are never touched).
 */
export function backupsToDelete(names: string[], keep = AUTO_BACKUP_KEEP): string[] {
  const ours = names.filter((n) => OURS.test(n)).sort();
  return [...ours.slice(0, Math.max(0, ours.length - keep)), ...names.filter((n) => HALF_WRITTEN.test(n))];
}

/** A weekly backup is due (or none was made yet). */
export function autoBackupDue(last: number | null, now: number): boolean {
  return last == null || now - last >= AUTO_BACKUP_EVERY_MS;
}

export interface AutoBackupState {
  folder: string | null;
  last: number | null;
  error: string | null;
}

// ------------------------------------------------------------ files inside a backup
// A backup file is the data plus `photoFiles` (doctor-visit documents and
// journal photos) and, from the PC, `soundFiles` (custom reminder sounds):
// file name -> the file itself in base64 (no "data:" prefix), the same on PC
// and phone so a backup restores anywhere.

/** Names Bloom gives its own files ("<id>.pdf"): nothing else is read or written. */
export const SAFE_FILE = /^[\w-]+\.\w+$/;

/** Documents of doctor visits and journal photos that a backup carries. */
export function backupFileNames(s: Pick<Snapshot, 'journal' | 'health'>): string[] {
  const names = new Set<string>();
  for (const j of s.journal) if (!j.deletedAt) for (const p of j.photos ?? []) names.add(p.fileName);
  for (const h of s.health) if (h.kind === 'visit' && !h.deletedAt) for (const p of h.docs ?? []) names.add(p.fileName);
  return [...names].filter((n) => SAFE_FILE.test(n));
}

const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', pdf: 'application/pdf' };

/** Type of one of Bloom's files from its name (photos are JPEG by default). */
export function fileMime(name: string): string {
  return MIME[name.slice(name.lastIndexOf('.') + 1).toLowerCase()] ?? 'image/jpeg';
}

/** "data:…;base64,XXXX" -> "XXXX" (null if it isn't one). */
export function dataUrlBase64(url: string): string | null {
  const m = /^data:[\w/+.-]+;base64,([\s\S]*)$/.exec(url);
  return m ? m[1] : null;
}

/** A file from a backup as a data URL (how the phone and browser keep files). */
export function base64DataUrl(name: string, b64: string): string {
  return `data:${fileMime(name)};base64,${b64}`;
}

/** The files of a backup that are safe to write back (Bloom's own names, text only). */
export function backupFilesIn(raw: unknown, key: 'photoFiles' | 'soundFiles'): Record<string, string> {
  const files = (raw as Record<string, unknown> | null)?.[key];
  if (!files || typeof files !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [name, b64] of Object.entries(files as Record<string, unknown>)) {
    if (SAFE_FILE.test(name) && typeof b64 === 'string' && b64) out[name] = b64;
  }
  return out;
}

/**
 * A backup file in pieces, for writing it one file at a time (phone): the
 * data, then each file, then the end. Joined, the pieces are the same JSON as
 * a backup written in one go.
 */
export const backupPieces = {
  head: (dataJson: string) => `${dataJson.slice(0, -1)},"photoFiles":{`,
  file: (name: string, b64: string, first: boolean) => `${first ? '' : ','}${JSON.stringify(name)}:${JSON.stringify(b64)}`,
  tail: '}}',
};

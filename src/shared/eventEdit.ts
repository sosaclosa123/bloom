// Editing one day of a repeating event (owner, Dec 2026): "Only this day" or
// "All days". Pure helpers, used by the event window; tested in eventEdit.test.ts.
// Days move on the calendar (date + clock time), never by a number of
// milliseconds, so a daylight-saving change can't shift anything by an hour.
import { addDays, dateOf, dayDiff, parseISODate, parseLocal, timeOf, toISODate, toLocalDateTime } from './dates';
import type { CalendarEvent, ISODate, LocalDateTime } from './types';

const shiftDate = (d: ISODate, days: number): ISODate => (days ? toISODate(addDays(parseISODate(d), days)) : d);
const daysBetween = (a: ISODate, b: ISODate) => dayDiff(parseISODate(a), parseISODate(b));

/** Same length as `ev`, starting at `start` (all-day: whole days; timed: same minutes). */
function withStart(ev: CalendarEvent, start: LocalDateTime): Pick<CalendarEvent, 'start' | 'end'> {
  if (ev.allDay) return { start: `${dateOf(start)}T00:00`, end: `${shiftDate(dateOf(start), daysBetween(dateOf(ev.start), dateOf(ev.end)))}T23:59` };
  const len = parseLocal(ev.end).getTime() - parseLocal(ev.start).getTime();
  return { start, end: toLocalDateTime(new Date(parseLocal(start).getTime() + Math.max(0, len))) };
}

/** The parts that only make sense for the whole series (changing them never asks). */
export function seriesChanged(before: CalendarEvent, after: CalendarEvent): boolean {
  return (
    before.repeat !== after.repeat ||
    (before.repeatEvery ?? 1) !== (after.repeatEvery ?? 1) ||
    (before.repeatUntil ?? '') !== (after.repeatUntil ?? '')
  );
}

/** Anything a person would call "a change" (not the bookkeeping fields). */
export function eventChanged(before: CalendarEvent, after: CalendarEvent): boolean {
  const keys: (keyof CalendarEvent)[] = ['title', 'allDay', 'start', 'end', 'color', 'notes', 'location', 'repeat', 'repeatEvery', 'repeatUntil', 'sound', 'visibility'];
  if (keys.some((k) => (before[k] ?? '') !== (after[k] ?? ''))) return true;
  return before.remindBefore.join(',') !== after.remindBefore.join(',');
}

/** The window shows the day that was opened: the series as it is on that occurrence. */
export function atOccurrence(series: CalendarEvent, occStart: LocalDateTime): CalendarEvent {
  return occStart === series.start ? series : { ...series, ...withStart(series, occStart) };
}

/** Remove one day ("Only this day" → Delete). */
export function skipDay(series: CalendarEvent, date: ISODate): CalendarEvent {
  return { ...series, skipDates: [...new Set([...(series.skipDates ?? []), date])].sort() };
}

/**
 * "Only this day" → Save: the series loses that day and a one-time event takes
 * its place with the changes. Stickers that showed on that day come along.
 */
export function detachDay(series: CalendarEvent, occStart: LocalDateTime, edited: CalendarEvent, newId: string): { series: CalendarEvent; single: CalendarEvent } {
  const day = dateOf(occStart);
  const stickers = (series.stickers ?? [])
    .filter((s) => (!s.from || s.from <= day) && !s.skip?.includes(day))
    .map(({ from: _from, skip: _skip, ...s }) => ({ ...s, id: `${s.id}-${day}` }));
  const { repeatEvery: _e, repeatUntil: _u, skipDates: _s, stickers: _st, ...rest } = edited;
  const single: CalendarEvent = { ...rest, id: newId, repeat: 'none', ...(stickers.length ? { stickers } : {}) };
  return { series: skipDay(series, day), single };
}

/**
 * "All days" → Save from a day that was opened: every day moves by as much as
 * that day was moved (by days, and to the new clock time); everything else
 * that changed applies to all days. Days taken out move along with the rest.
 */
export function applyToAll(series: CalendarEvent, occStart: LocalDateTime, edited: CalendarEvent): CalendarEvent {
  const dayShift = daysBetween(dateOf(occStart), dateOf(edited.start));
  const start = `${shiftDate(dateOf(series.start), dayShift)}T${edited.allDay ? '00:00' : timeOf(edited.start)}`;
  const { stickers: _st, skipDates: _sk, ...rest } = edited;
  const out: CalendarEvent = { ...rest, id: series.id, ...withStart(edited, start) };
  if (series.stickers) out.stickers = series.stickers;
  const skip = series.skipDates?.map((d) => shiftDate(d, dayShift));
  if (skip?.length) out.skipDates = skip;
  return out;
}

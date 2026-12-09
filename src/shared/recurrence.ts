// Expands repeating items into concrete occurrences in a time range.
// Shared by the UI (to draw the calendar) and the reminder scheduler.
import { HDate, months } from '@hebcal/core';
import { addDays, addMonths, dateOf, daysInMonth, parseISODate, parseLocal, toISODate, toLocalDateTime } from './dates';
import type { CalendarEvent, LocalDateTime, Reminder, Repeat } from './types';

/** A safe "every N" value: a whole number from 1 to 99 (anything else = 1). */
export const everyOf = (every: number | undefined) => (Number.isInteger(every) && every! >= 1 && every! <= 99 ? every! : 1);

/** Occurrence n of a repeating start time (n = 0 is the original), repeating every `every` units. */
export function nthOccurrence(start: Date, repeat: Repeat, n0: number, every = 1): Date {
  const n = n0 * everyOf(every);
  switch (repeat) {
    case 'none':
      return start;
    case 'daily':
      return addDays(start, n);
    case 'weekly':
      return addDays(start, 7 * n);
    case 'monthly': {
      // Keep the original day of month; clamp for short months (31st -> 30th/28th).
      const d = new Date(start.getFullYear(), start.getMonth() + n, 1, start.getHours(), start.getMinutes());
      d.setDate(Math.min(start.getDate(), daysInMonth(d.getFullYear(), d.getMonth())));
      return d;
    }
    case 'yearly':
      return addMonths(start, 12 * n);
    case 'hebrewYearly':
      return sameHebrewDate(start, n);
  }
}

/**
 * The same Hebrew date n years later. Handles the calendar's quirks:
 * Adar in leap years (Adar I/II) and the 30th of months that sometimes have 29 days.
 */
export function sameHebrewDate(start: Date, n: number): Date {
  const hd = new HDate(start);
  const year = hd.getFullYear() + n;
  let month = hd.getMonth();
  const leapNow = HDate.isLeapYear(hd.getFullYear());
  const leapThen = HDate.isLeapYear(year);
  if (month === months.ADAR_II && !leapThen) month = months.ADAR_I; // Adar II -> plain Adar
  else if (month === months.ADAR_I && !leapNow && leapThen) month = months.ADAR_II; // plain Adar -> Adar II (common custom)
  const day = Math.min(hd.getDate(), HDate.daysInMonth(month, year));
  const g = new HDate(day, month, year).greg();
  return new Date(g.getFullYear(), g.getMonth(), g.getDate(), start.getHours(), start.getMinutes());
}

/**
 * Occurrence start times of a (possibly repeating) item whose span
 * [occStart, occStart + durationMs] overlaps [from, to).
 */
export function occurrencesBetween(
  start: LocalDateTime,
  repeat: Repeat,
  from: Date,
  to: Date,
  durationMs = 0,
  every = 1,
): Date[] {
  const s = parseLocal(start);
  const k = everyOf(every);
  const out: Date[] = [];
  if (repeat === 'none') {
    if (s.getTime() + durationMs >= from.getTime() && s < to) out.push(s);
    return out;
  }
  // Skip ahead cheaply for daily/weekly rather than iterating from the beginning.
  let n = 0;
  const lead = from.getTime() - durationMs - s.getTime();
  if (lead > 0) {
    if (repeat === 'daily') n = Math.max(0, Math.floor(lead / (k * 86400000)) - 1);
    else if (repeat === 'weekly') n = Math.max(0, Math.floor(lead / (k * 7 * 86400000)) - 1);
    else if (repeat === 'monthly') n = Math.max(0, Math.floor(lead / (k * 31 * 86400000)) - 1);
    else if (repeat === 'yearly' || repeat === 'hebrewYearly') n = Math.max(0, Math.floor(lead / (k * 390 * 86400000)) - 1);
  }
  for (let guard = 0; guard < 5000; guard++, n++) {
    const occ = nthOccurrence(s, repeat, n, k);
    if (occ >= to) break;
    if (occ.getTime() + durationMs >= from.getTime()) out.push(occ);
  }
  return out;
}

/**
 * The times an event really happens in [from, to): like `occurrencesBetween`,
 * but a repeating event stops after its "repeat until" day and skips the days
 * taken out with "Only this day". The first time always counts as a start, so
 * an "until" before it still leaves that one day.
 */
export function eventOccurrencesBetween(
  ev: Pick<CalendarEvent, 'start' | 'repeat' | 'repeatEvery' | 'repeatUntil' | 'skipDates'>,
  from: Date,
  to: Date,
  durationMs = 0,
): Date[] {
  let end = to;
  if (ev.repeat !== 'none' && ev.repeatUntil) {
    const first = dateOf(ev.start);
    const last = ev.repeatUntil > first ? ev.repeatUntil : first;
    const after = addDays(parseISODate(last), 1);
    if (after < end) end = after;
  }
  if (end <= from) return [];
  const out = occurrencesBetween(ev.start, ev.repeat, from, end, durationMs, ev.repeatEvery);
  const skip = ev.repeat !== 'none' ? ev.skipDates : undefined;
  return skip?.length ? out.filter((d) => !skip.includes(toISODate(d))) : out;
}

/** A repeating reminder (the bell items) happens the same way as an event: every N, until, days taken out. */
export function reminderOccurrencesBetween(r: Pick<Reminder, 'at' | 'repeat' | 'repeatEvery' | 'repeatUntil' | 'skipDates'>, from: Date, to: Date): Date[] {
  return eventOccurrencesBetween({ start: r.at, repeat: r.repeat, repeatEvery: r.repeatEvery, repeatUntil: r.repeatUntil, skipDates: r.skipDates }, from, to);
}

export interface EventOccurrence {
  event: CalendarEvent;
  start: Date;
  end: Date;
  /** Stable key for this occurrence, e.g. for reminder bookkeeping. */
  key: string;
}

export function eventDuration(ev: CalendarEvent): number {
  return Math.max(0, parseLocal(ev.end).getTime() - parseLocal(ev.start).getTime());
}

export function expandEvents(events: CalendarEvent[], from: Date, to: Date): EventOccurrence[] {
  const out: EventOccurrence[] = [];
  for (const ev of events) {
    if (ev.deletedAt) continue;
    const dur = eventDuration(ev);
    for (const start of eventOccurrencesBetween(ev, from, to, dur)) {
      // An event ending exactly at midnight shouldn't spill into the next day.
      const end = new Date(start.getTime() + dur);
      if (end.getTime() === from.getTime() && dur > 0) continue;
      out.push({ event: ev, start, end, key: `${ev.id}@${toLocalDateTime(start)}` });
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime() || Number(b.event.allDay) - Number(a.event.allDay));
}

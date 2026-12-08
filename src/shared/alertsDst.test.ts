// All-day reminders are "a day + a clock time": a daylight-saving change in
// between must not move them by an hour (Israel time, where both users live).
process.env.TZ = 'Asia/Jerusalem';
import { describe, expect, it } from 'vitest';
import { allDayDue, allDayRemind, alertsDueBetween } from './alerts';
import { newMeta } from './db';
import type { CalendarEvent } from './types';

const allDay = (date: string, remindBefore: number[], p: Partial<CalendarEvent> = {}): CalendarEvent => ({
  ...newMeta(),
  title: 'Birthday',
  allDay: true,
  start: `${date}T00:00`,
  end: `${date}T23:59`,
  color: 'rose',
  notes: '',
  location: '',
  repeat: 'none',
  remindBefore,
  sound: 'builtin:chime',
  ...p,
});
const local = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const fired = (e: CalendarEvent, from: string, to: string) =>
  alertsDueBetween({ events: [e], reminders: [] }, new Date(from).getTime(), new Date(to).getTime()).map((a) => local(a.dueAt));

describe('all-day reminders on the wall clock', () => {
  it('reads the stored minutes as a day + a time (old values keep their meaning)', () => {
    expect(allDayRemind(-540)).toEqual({ days: 0, minute: 540 }); // on the day, 09:00
    expect(allDayRemind(900)).toEqual({ days: 1, minute: 540 }); // 1 day before, 09:00
    expect(allDayRemind(2 * 1440 - 540)).toEqual({ days: 2, minute: 540 });
    expect(allDayRemind(15)).toEqual({ days: 1, minute: 1425 }); // old "15 min before" = 23:45 the night before
    expect(allDayRemind(1440)).toEqual({ days: 1, minute: 0 }); // old "1 day before" = 00:00 the day before
    expect(allDayRemind(0)).toEqual({ days: 0, minute: 0 });
  });
  it('fires at 09:00 even across the spring clock change (26 Mar 2027)', () => {
    const occ = new Date(2027, 2, 28); // Sunday
    expect(local(allDayDue(occ, 3 * 1440 - 540))).toBe('2027-03-25 09:00');
    // "On the day, 09:00" on the day the clocks change
    expect(fired(allDay('2027-03-26', [-540]), '2027-03-26T00:00', '2027-03-26T23:00')).toEqual(['2027-03-26 09:00']);
    expect(fired(allDay('2027-03-28', [3 * 1440 - 540]), '2027-03-24T00:00', '2027-03-28T00:00')).toEqual(['2027-03-25 09:00']);
  });
  it('and across the autumn clock change (31 Oct 2027)', () => {
    expect(fired(allDay('2027-11-01', [2 * 1440 - 540]), '2027-10-29T00:00', '2027-11-01T00:00')).toEqual(['2027-10-30 09:00']);
    expect(fired(allDay('2027-10-31', [-540]), '2027-10-31T00:00', '2027-10-31T23:00')).toEqual(['2027-10-31 09:00']);
  });
  it('a yearly all-day event reminds every year at the same clock time, once', () => {
    const e = allDay('2026-12-10', [900], { repeat: 'yearly' });
    expect(fired(e, '2027-12-08T00:00', '2027-12-11T00:00')).toEqual(['2027-12-09 09:00']);
  });
});

describe('timed events: whole days before keep the clock time', () => {
  const timed = (start: string, remindBefore: number[]): CalendarEvent => ({ ...allDay('2027-01-01', remindBefore), allDay: false, start, end: start });
  it('"3 days before" a 14:00 event = 14:00, across the spring change', () => {
    expect(fired(timed('2027-03-28T14:00', [3 * 1440]), '2027-03-24T00:00', '2027-03-28T00:00')).toEqual(['2027-03-25 14:00']);
  });
  it('"1 week before" across the autumn change', () => {
    expect(fired(timed('2027-11-03T10:30', [10080]), '2027-10-25T00:00', '2027-10-29T00:00')).toEqual(['2027-10-27 10:30']);
  });
  it('minutes / hours before stay real durations', () => {
    expect(fired(timed('2027-03-26T04:00', [180]), '2027-03-25T23:00', '2027-03-26T04:00')).toEqual(['2027-03-26 00:00']);
  });
});

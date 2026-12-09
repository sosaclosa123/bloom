import { describe, expect, it } from 'vitest';
import { newMeta } from './db';
import { alertsDueBetween } from './alerts';
import {
  applyToAll,
  atOccurrence,
  detachDay,
  detachReminderDay,
  eventChanged,
  firstOccurrence,
  firstReminderOccurrence,
  reminderAt,
  reminderChanged,
  reminderSeriesChanged,
  reminderToAll,
  seriesChanged,
  skipDay,
  skipReminderDay,
  stopReminderRepeat,
  stopRepeat,
} from './eventEdit';
import { expandEvents, reminderOccurrencesBetween } from './recurrence';
import type { CalendarEvent, Reminder } from './types';

const yoga = (p: Partial<CalendarEvent> = {}): CalendarEvent => ({
  ...newMeta(),
  title: 'Yoga',
  allDay: false,
  start: '2026-11-02T18:00',
  end: '2026-11-02T19:00',
  color: 'mint',
  notes: '',
  location: '',
  repeat: 'weekly',
  remindBefore: [15],
  sound: 'builtin:chime',
  ...p,
});
const days = (evs: CalendarEvent[]) =>
  expandEvents(evs, new Date(2026, 10, 1), new Date(2026, 11, 1)).map((o) => `${o.start.getDate()}/${o.start.getMonth() + 1} ${o.start.getHours()}:${String(o.start.getMinutes()).padStart(2, '0')} ${o.event.title}`);

describe('opening one day of a repeating event', () => {
  it('shows that day (same length)', () => {
    const e = atOccurrence(yoga(), '2026-11-16T18:00');
    expect([e.start, e.end]).toEqual(['2026-11-16T18:00', '2026-11-16T19:00']);
    const trip = atOccurrence(yoga({ allDay: true, start: '2026-11-02T00:00', end: '2026-11-04T23:59', repeat: 'yearly' }), '2027-11-02T00:00');
    expect([trip.start, trip.end]).toEqual(['2027-11-02T00:00', '2027-11-04T23:59']);
  });
});

describe('only this day', () => {
  it('delete takes just that day out', () => {
    expect(days([skipDay(yoga(), '2026-11-16')])).toEqual(['2/11 18:00 Yoga', '9/11 18:00 Yoga', '23/11 18:00 Yoga', '30/11 18:00 Yoga']);
  });
  it('save moves just that day (the rest stays)', () => {
    const s = yoga();
    const edited = { ...atOccurrence(s, '2026-11-16T18:00'), title: 'Yoga (late)', start: '2026-11-16T20:00', end: '2026-11-16T21:00' };
    const r = detachDay(s, '2026-11-16T18:00', edited, 'new-id');
    expect(r.single.repeat).toBe('none');
    expect(r.single.id).toBe('new-id');
    expect(days([r.series, r.single])).toEqual(['2/11 18:00 Yoga', '9/11 18:00 Yoga', '16/11 20:00 Yoga (late)', '23/11 18:00 Yoga', '30/11 18:00 Yoga']);
  });
  it('stickers shown on that day come with it', () => {
    const st = { id: 's1', kind: 'heart', x: 0.5, y: 0.5, size: 30, rot: 0, locked: true, from: '2026-11-09', skip: ['2026-11-23'] };
    const s = yoga({ stickers: [st] });
    expect(detachDay(s, '2026-11-16T18:00', atOccurrence(s, '2026-11-16T18:00'), 'n').single.stickers?.map((x) => x.kind)).toEqual(['heart']);
    expect(detachDay(s, '2026-11-02T18:00', atOccurrence(s, '2026-11-02T18:00'), 'n').single.stickers).toBeUndefined(); // before it was added
    expect(detachDay(s, '2026-11-23T18:00', atOccurrence(s, '2026-11-23T18:00'), 'n').single.stickers).toBeUndefined(); // removed that day
  });
});

describe('all days', () => {
  it('a new title / time from any day changes every day, dates stay', () => {
    const s = yoga();
    const edited = { ...atOccurrence(s, '2026-11-16T18:00'), title: 'Pilates', start: '2026-11-16T19:30', end: '2026-11-16T20:30' };
    const all = applyToAll(s, '2026-11-16T18:00', edited);
    expect([all.start, all.end, all.id]).toEqual(['2026-11-02T19:30', '2026-11-02T20:30', s.id]);
    expect(days([all])[0]).toBe('2/11 19:30 Pilates');
  });
  it('moving the opened day by one day moves every day (taken-out days move too)', () => {
    const s = skipDay(yoga(), '2026-11-23');
    const edited = { ...atOccurrence(s, '2026-11-16T18:00'), start: '2026-11-17T18:00', end: '2026-11-17T19:00' };
    const all = applyToAll(s, '2026-11-16T18:00', edited);
    expect(all.start).toBe('2026-11-03T18:00');
    expect(all.skipDates).toEqual(['2026-11-24']);
    expect(days([all])).toEqual(['3/11 18:00 Yoga', '10/11 18:00 Yoga', '17/11 18:00 Yoga']);
  });
  it('nothing moved = the series keeps its first day', () => {
    const s = yoga();
    expect(applyToAll(s, '2026-11-30T18:00', { ...atOccurrence(s, '2026-11-30T18:00'), color: 'rose' }).start).toBe('2026-11-02T18:00');
  });
});

describe('when to ask', () => {
  it('asks only for real changes; repeat rules always apply to all days', () => {
    const s = yoga();
    expect(eventChanged(s, { ...s })).toBe(false);
    expect(eventChanged(s, { ...s, title: 'Y' })).toBe(true);
    expect(eventChanged(s, { ...s, remindBefore: [15, 0] })).toBe(true);
    expect(seriesChanged(s, { ...s, repeatUntil: '2027-01-01' })).toBe(true);
    expect(seriesChanged(s, { ...s, title: 'Y' })).toBe(false);
  });
});

describe('moving every day keeps the stickers on the same days', () => {
  it('a sticker from a day on (and its removed days) moves along', () => {
    const st = { id: 's1', kind: 'heart', x: 0.5, y: 0.5, size: 30, rot: 0, locked: true, from: '2026-11-09', skip: ['2026-11-23'] };
    const s = yoga({ stickers: [st] });
    const edited = { ...atOccurrence(s, '2026-11-16T18:00'), start: '2026-11-15T18:00', end: '2026-11-15T19:00' };
    const all = applyToAll(s, '2026-11-16T18:00', edited);
    expect(all.stickers?.[0].from).toBe('2026-11-08');
    expect(all.stickers?.[0].skip).toEqual(['2026-11-22']);
    expect(applyToAll(s, '2026-11-16T18:00', { ...atOccurrence(s, '2026-11-16T18:00'), title: 'Y' }).stickers).toBe(s.stickers);
  });
});

describe('"Does not repeat" on one day', () => {
  it('days before it stay; the opened day becomes a one-time event', () => {
    const s = yoga();
    const edited = { ...atOccurrence(s, '2026-11-16T18:00'), repeat: 'none' as const };
    const out = stopRepeat(s, '2026-11-16T18:00', edited, 'new-id');
    expect(out.map((e) => [e.id, e.repeat, e.repeatUntil ?? ''])).toEqual([
      [s.id, 'weekly', '2026-11-15'],
      ['new-id', 'none', ''],
    ]);
    expect(days(out)).toEqual(['2/11 18:00 Yoga', '9/11 18:00 Yoga', '16/11 18:00 Yoga']);
  });
  it('on the first day the whole event just stops repeating', () => {
    const s = yoga();
    const out = stopRepeat(s, s.start, { ...s, repeat: 'none' }, 'new-id');
    expect(out.map((e) => [e.id, e.repeat])).toEqual([[s.id, 'none']]);
    expect(days(out)).toEqual(['2/11 18:00 Yoga']);
  });
  it('an earlier "until" is kept', () => {
    const s = yoga({ repeatUntil: '2026-11-10' });
    expect(stopRepeat(s, '2026-11-16T18:00', { ...atOccurrence(s, '2026-11-16T18:00'), repeat: 'none' }, 'n')[0].repeatUntil).toBe('2026-11-10');
  });
});

describe('first real day', () => {
  it('skips a first day that was taken out', () => {
    expect(firstOccurrence(yoga())).toBe('2026-11-02T18:00');
    expect(firstOccurrence(skipDay(yoga(), '2026-11-02'))).toBe('2026-11-09T18:00');
  });
});

// ------------------------------------------------------------------ reminders (owner, Dec 2026: same tools as events)
const pills = (p: Partial<Reminder> = {}): Reminder => ({
  ...newMeta(),
  title: 'Pills',
  at: '2026-11-02T08:30',
  repeat: 'weekly',
  sound: 'builtin:chime',
  note: '',
  ...p,
});
const ring = (rs: Reminder[]) =>
  rs
    .flatMap((r) => reminderOccurrencesBetween(r, new Date(2026, 10, 1), new Date(2026, 11, 1)).map((d) => ({ d, r })))
    .sort((a, b) => a.d.getTime() - b.d.getTime())
    .map(({ d, r }) => `${d.getDate()}/${d.getMonth() + 1} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')} ${r.title}`);

describe('repeating reminders', () => {
  it('every 2 weeks, until a day (that day still counts), days taken out', () => {
    expect(ring([pills({ repeatEvery: 2 })])).toEqual(['2/11 8:30 Pills', '16/11 8:30 Pills', '30/11 8:30 Pills']);
    expect(ring([pills({ repeatUntil: '2026-11-16' })])).toEqual(['2/11 8:30 Pills', '9/11 8:30 Pills', '16/11 8:30 Pills']);
    expect(ring([skipReminderDay(pills(), '2026-11-09')])).toEqual(['2/11 8:30 Pills', '16/11 8:30 Pills', '23/11 8:30 Pills', '30/11 8:30 Pills']);
  });
  it('only this day: save moves just that day, the rest stays', () => {
    const s = pills();
    const edited = { ...reminderAt(s, '2026-11-16T08:30'), at: '2026-11-16T10:00', title: 'Pills (late)' };
    const { series, single } = detachReminderDay(s, '2026-11-16T08:30', edited, 'new');
    expect(single).toMatchObject({ id: 'new', repeat: 'none', at: '2026-11-16T10:00' });
    expect('skipDates' in single).toBe(false);
    expect(ring([series, single])).toEqual(['2/11 8:30 Pills', '9/11 8:30 Pills', '16/11 10:00 Pills (late)', '23/11 8:30 Pills', '30/11 8:30 Pills']);
  });
  it('all days: a new time / day from any day moves every day; days taken out move too', () => {
    const s = skipReminderDay(pills(), '2026-11-23');
    const out = reminderToAll(s, '2026-11-16T08:30', { ...reminderAt(s, '2026-11-16T08:30'), at: '2026-11-17T09:00' });
    expect(out).toMatchObject({ id: s.id, at: '2026-11-03T09:00', skipDates: ['2026-11-24'] });
    expect(ring([out])).toEqual(['3/11 9:00 Pills', '10/11 9:00 Pills', '17/11 9:00 Pills']);
  });
  it('asks only for real changes; repeat rules apply to all days', () => {
    const s = pills();
    const shown = reminderAt(s, '2026-11-16T08:30');
    expect(reminderChanged(shown, { ...shown })).toBe(false);
    expect(reminderChanged(shown, { ...shown, repeatEvery: 1 })).toBe(false);
    expect(reminderChanged(shown, { ...shown, note: 'with food' })).toBe(true);
    expect(reminderSeriesChanged(s, { ...shown, note: 'with food' })).toBe(false);
    expect(reminderSeriesChanged(s, { ...shown, repeatEvery: 3 })).toBe(true);
    expect(reminderSeriesChanged(s, { ...shown, repeatUntil: '2026-12-31' })).toBe(true);
  });
  it('"Does not repeat" on a later day: the days before stay, that day becomes one-time', () => {
    const s = pills();
    const out = stopReminderRepeat(s, '2026-11-16T08:30', { ...reminderAt(s, '2026-11-16T08:30'), repeat: 'none' }, 'one');
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ id: s.id, repeat: 'weekly', repeatUntil: '2026-11-15' });
    expect(out[1]).toMatchObject({ id: 'one', repeat: 'none', at: '2026-11-16T08:30' });
    expect(ring(out)).toEqual(['2/11 8:30 Pills', '9/11 8:30 Pills', '16/11 8:30 Pills']);
    // On the first day it simply stops repeating (no copy).
    const first = stopReminderRepeat(s, s.at, { ...s, repeat: 'none' }, 'x');
    expect(first).toEqual([expect.objectContaining({ id: s.id, repeat: 'none' })]);
  });
  it('first real day skips a first day that was taken out', () => {
    expect(firstReminderOccurrence(skipReminderDay(pills(), '2026-11-02'))).toBe('2026-11-09T08:30');
    expect(firstReminderOccurrence(pills())).toBe('2026-11-02T08:30');
  });
  it('rings only on real days (skip / until / every N)', () => {
    const reminders = [pills({ repeatEvery: 2, repeatUntil: '2026-11-20', skipDates: ['2026-11-02'] })];
    const due = alertsDueBetween({ events: [], reminders }, new Date(2026, 10, 1).getTime(), new Date(2026, 11, 31).getTime());
    expect(due.map((a) => a.when)).toEqual(['2026-11-16T08:30']);
  });
});

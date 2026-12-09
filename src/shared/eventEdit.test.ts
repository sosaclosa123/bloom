import { describe, expect, it } from 'vitest';
import { newMeta } from './db';
import { applyToAll, atOccurrence, detachDay, eventChanged, firstOccurrence, seriesChanged, skipDay, stopRepeat } from './eventEdit';
import { expandEvents } from './recurrence';
import type { CalendarEvent } from './types';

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

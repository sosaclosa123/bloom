import { describe, expect, it } from 'vitest';
import { monthsBetween } from '../shared/dates';
import { formatAgo, formatAllDayRemind, formatInDays, formatRemindBefore } from './strings';

describe('reminder words', () => {
  it('timed events: "When it starts" and Hebrew words for two', () => {
    expect(formatRemindBefore('en', 0)).toBe('When it starts');
    expect(formatRemindBefore('en', 15)).toBe('15 min before');
    expect(formatRemindBefore('en', 2880)).toBe('2 days before');
    expect(formatRemindBefore('he', 2880)).toBe('יומיים לפני');
    expect(formatRemindBefore('he', 20160)).toBe('שבועיים לפני');
    expect(formatRemindBefore('he', 120)).toBe('שעתיים לפני');
    expect(formatRemindBefore('he', 4320)).toBe('3 ימים לפני');
    expect(formatRemindBefore('he', 60)).toBe('שעה לפני');
    expect(formatRemindBefore('he', 2)).toBe('2 דק׳ לפני');
  });
  it('all-day events: a day + a time', () => {
    expect(formatAllDayRemind('en', -540)).toBe('On the day, 09:00');
    expect(formatAllDayRemind('en', 900)).toBe('1 day before, 09:00');
    expect(formatAllDayRemind('en', 2 * 1440 - 1080)).toBe('2 days before, 18:00');
    expect(formatAllDayRemind('en', 7 * 1440 - 540)).toBe('1 week before, 09:00');
    expect(formatAllDayRemind('en', 30 * 1440 - 540)).toBe('30 days before, 09:00');
    expect(formatAllDayRemind('he', 14 * 1440 - 540)).toBe('שבועיים לפני, 09:00');
    expect(formatAllDayRemind('he', -540)).toBe('ביום עצמו, 09:00');
    // Old values keep showing when they really ring:
    expect(formatAllDayRemind('en', 15)).toBe('1 day before, 23:45');
    expect(formatAllDayRemind('en', 0)).toBe('On the day, 00:00');
  });
});

describe('days from today', () => {
  it('Today / Tomorrow / In N days', () => {
    expect([0, 1, 2, 5, -1].map((n) => formatInDays('en', n))).toEqual(['Today', 'Tomorrow', 'In 2 days', 'In 5 days', 'Yesterday']);
    expect(formatInDays('he', 2)).toBe('בעוד יומיים');
  });
  it('how long ago, by calendar months', () => {
    expect(monthsBetween(new Date(2026, 0, 15), new Date(2026, 2, 14))).toBe(1);
    expect(monthsBetween(new Date(2026, 0, 15), new Date(2026, 2, 15))).toBe(2);
    expect(monthsBetween(new Date(2026, 0, 31), new Date(2026, 1, 28))).toBe(1);
    expect(formatAgo('en', 1, 0)).toBe('Yesterday');
    expect(formatAgo('en', 5, 0)).toBe('5 days ago');
    expect(formatAgo('he', 2, 0)).toBe('לפני יומיים');
    expect(formatAgo('en', 40, 1)).toBe('A month ago');
    expect(formatAgo('he', 70, 2)).toBe('לפני חודשיים');
    expect(formatAgo('en', 400, 13)).toBe('A year ago');
    expect(formatAgo('he', 800, 26)).toBe('לפני שנתיים');
  });
});

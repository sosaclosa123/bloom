import { describe, expect, it } from 'vitest';
import { newMeta, normalizeSnapshot } from './db';
import {
  chargeDateIn,
  goalDatePassed,
  goalMonthly,
  goalSaved,
  limitOf,
  limitStatus,
  migrateMoneyToV4,
  monthSpending,
  nextCharge,
  recurringTotals,
  chargeDates,
  splitFromNow,
  yearlyStartFor,
  cancelledIn,
  paymentHistory,
  latestPart,
  isActive,
  yearSpending,
  savedByPerson,
  chargesIn,
  monthStartDay,
  periodKeyFor,
  periodOf,
  shiftMonthKey,
} from './money';
import type { MoneyDeposit, MoneyGoal, MoneyItem, MoneyRecurring, MoneySpend } from './types';

const spend = (p: Partial<MoneySpend>): MoneySpend => ({ ...newMeta(), kind: 'spend', title: 'x', amount: 0, date: '2026-11-10', note: '', ...p });
const rec = (p: Partial<MoneyRecurring>): MoneyRecurring => ({
  ...newMeta(),
  kind: 'recurring',
  title: 'Netflix',
  amount: 50,
  cycle: 'monthly',
  startDate: '2026-01-31',
  endDate: null,
  subscription: true,
  note: '',
  ...p,
});
const dep = (goalId: string, amount: number, by: string, vis: 'private' | 'shared' = 'shared'): MoneyDeposit => ({
  ...newMeta(),
  visibility: vis,
  kind: 'deposit',
  goalId,
  amount,
  date: '2026-11-10',
  by,
  byUid: null,
});

describe('wallet: spending vs. the monthly limit', () => {
  const items: MoneyItem[] = [
    { ...newMeta(), kind: 'limit', amount: 1000 },
    // Same day: newest first (fixed times so the order never depends on the clock).
    spend({ amount: 120.5, createdAt: 2 }),
    spend({ amount: 300, createdAt: 1 }),
    spend({ amount: 99, date: '2026-10-30' }), // other month
    spend({ amount: 999, visibility: 'shared' }), // shared: not on my page
    spend({ amount: 40, deletedAt: 5 }), // deleted
    rec({ amount: 50 }), // monthly on the 31st -> 30 Nov
    rec({ title: 'Domain', amount: 60, cycle: 'yearly', startDate: '2025-11-02' }), // yearly, November
    rec({ title: 'Gym', amount: 150, cycle: 'monthly', startDate: '2026-12-01' }), // starts later
    rec({ title: 'Old', amount: 30, startDate: '2026-01-05', endDate: '2026-10-31' }), // cancelled
  ];

  it('adds purchases and the month’s repeating payments, private only', () => {
    const m = monthSpending(items, 'private', '2026-11');
    expect(m.spends.map((s) => s.amount)).toEqual([120.5, 300]);
    expect(m.charges.map((c) => [c.rec.title, c.date])).toEqual([
      ['Domain', '2026-11-02'],
      ['Netflix', '2026-11-30'],
    ]);
    expect(m.total).toBe(120.5 + 300 + 50 + 60);
    expect(monthSpending(items, 'shared', '2026-11').total).toBe(999);
  });

  it('spent so far vs. still to pay this month; the limit counts both (owner, Dec 2026)', () => {
    // On 19 Nov: Netflix (30 Nov) is still to pay; the domain (2 Nov) and both purchases are spent.
    const m = monthSpending(items, 'private', '2026-11', '2026-11-19');
    expect([m.soFar, m.toPay, m.total]).toEqual([120.5 + 300 + 60, 50, 120.5 + 300 + 50 + 60]);
    expect([m.spendSoFar, m.chargeSoFar]).toEqual([420.5, 60]);
    // On its day it counts as spent; a past month is all spent.
    expect(monthSpending(items, 'private', '2026-11', '2026-11-30').toPay).toBe(0);
    expect(monthSpending(items, 'private', '2026-10', '2026-11-19').toPay).toBe(0);
    // The year "so far" uses the same numbers: this month only up to today.
    const y = yearSpending(items, 'private', 2026, '2026-11-19');
    expect(y.byMonth[10]).toBe(m.soFar);
  });

  it('compares with the limit', () => {
    const lim = limitOf(items, 'private')!.amount;
    expect(limitStatus(lim, 530.5)).toMatchObject({ left: 469.5, state: 'ok' });
    expect(limitStatus(lim, 850).state).toBe('close');
    expect(limitStatus(lim, 1200)).toMatchObject({ left: -200, state: 'over' });
    expect(limitOf(items, 'shared')).toBeUndefined();
  });

  it('charges on the right day, also in short months', () => {
    const r = rec({});
    expect(chargeDateIn(r, '2026-02')).toBe('2026-02-28');
    expect(chargeDateIn(r, '2025-12')).toBeNull(); // before it started
    expect(nextCharge(r, '2026-11-19')).toBe('2026-11-30');
    expect(nextCharge(rec({ endDate: '2026-11-10' }), '2026-11-19')).toBeNull();
  });
});

describe('wallet: yearly payments', () => {
  // A yearly payment renewed every December, plus a monthly one.
  const items: MoneyItem[] = [
    rec({ title: 'Antivirus', amount: 240, cycle: 'yearly', startDate: '2025-12-10' }),
    rec({ title: 'Spotify', amount: 20, cycle: 'monthly', startDate: '2026-01-15' }),
    spend({ amount: 100, date: '2026-03-02' }),
  ];

  it('counts only in its own month, never spread over the others', () => {
    expect(monthSpending(items, 'private', '2026-11').total).toBe(20); // just Spotify
    expect(monthSpending(items, 'private', '2026-12').total).toBe(260); // + Antivirus, in December only
    expect(monthSpending(items, 'private', '2026-12').charges.map((c) => c.date)).toEqual(['2026-12-10', '2026-12-15']);
  });

  it('shows what the running payments cost a month and a whole year', () => {
    const list = items.filter((x): x is MoneyRecurring => x.kind === 'recurring');
    expect(recurringTotals(list)).toEqual({ monthly: 20, yearly: 20 * 12 + 240 });
  });

  it('adds up a year from its months (so far, for the current year)', () => {
    const y = yearSpending(items, 'private', 2026, '2026-11-20');
    expect(y.byMonth).toEqual([20, 20, 120, 20, 20, 20, 20, 20, 20, 20, 20, 0]); // December not reached yet
    expect(y.total).toBe(y.byMonth.reduce((a, b) => a + b, 0));
    expect(y).toMatchObject({ spendTotal: 100, chargeTotal: 220 });
    const full = yearSpending(items, 'private', 2026, '2027-01-05'); // a past year: all 12 months
    expect(full.byMonth[11]).toBe(260);
    expect(full.total).toBe(100 + 20 * 12 + 240);
  });
});

describe('wallet: a month that starts on the 10th (owner, Dec 2026)', () => {
  it('runs from the 10th to the 9th of the next month, named by the month it starts in', () => {
    expect(periodOf('2026-12', 10)).toEqual({ key: '2026-12', from: '2026-12-10', to: '2027-01-09' });
    expect(periodOf('2026-01', 10)).toEqual({ key: '2026-01', from: '2026-01-10', to: '2026-02-09' });
    expect(periodOf('2028-02', 1)).toEqual({ key: '2028-02', from: '2028-02-01', to: '2028-02-29' });
    expect(periodKeyFor('2026-12-11', 10)).toBe('2026-12');
    expect(periodKeyFor('2026-12-10', 10)).toBe('2026-12');
    expect(periodKeyFor('2026-12-09', 10)).toBe('2026-11');
    expect(periodKeyFor('2026-01-05', 10)).toBe('2025-12');
    expect(periodKeyFor('2026-12-01', 1)).toBe('2026-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    // Only days every month has.
    expect([monthStartDay(31), monthStartDay(0), monthStartDay(undefined), monthStartDay(10)]).toEqual([28, 1, 1, 10]);
  });

  it('counts every monthly payment exactly once in every Wallet month, whatever its day', () => {
    for (let day = 1; day <= 31; day++) {
      const r = rec({ title: `day ${day}`, startDate: `2025-01-${String(day).padStart(2, '0')}` });
      for (let i = 0; i < 24; i++) {
        const key = shiftMonthKey('2025-02', i);
        const got = chargesIn([r], 'private', periodOf(key, 10));
        expect(got.length, `${key} day ${day}`).toBe(1);
        // Charged on its own day: in the start month from the 10th on, else in the next month.
        expect(got[0].date.slice(0, 7)).toBe(day >= 10 ? key : shiftMonthKey(key, 1));
      }
    }
  });

  it('counts a yearly payment once a year, in the Wallet month of its charge day', () => {
    const r = rec({ title: 'Insurance', amount: 3200, cycle: 'yearly', startDate: '2026-01-05' });
    const months = Array.from({ length: 24 }, (_, i) => shiftMonthKey('2026-01', i)).filter((k) => chargesIn([r], 'private', periodOf(k, 10)).length);
    // 5 Jan is in the month that started on 10 Dec (once in each of the 2 years).
    expect(months).toEqual(['2026-12', '2027-12']);
    expect(chargesIn([r], 'private', periodOf('2026-12', 10))[0].date).toBe('2027-01-05');
  });

  it('puts purchases by their date; spent so far vs. still to pay up to the 9th', () => {
    const items: MoneyItem[] = [
      spend({ title: 'before', amount: 10, date: '2026-12-09' }), // last day of the November month
      spend({ title: 'first', amount: 20, date: '2026-12-10' }),
      spend({ title: 'mid', amount: 40, date: '2026-12-11' }),
      spend({ title: 'last', amount: 80, date: '2027-01-09' }), // planned, last day
      spend({ title: 'next', amount: 160, date: '2027-01-10' }), // next month
      rec({ title: 'Rent', amount: 1000, startDate: '2026-01-01' }), // 1 Jan: still to pay
      rec({ title: 'Card fee', amount: 15, startDate: '2026-01-10' }), // 10 Dec: paid
      rec({ title: 'Netflix', amount: 55, startDate: '2026-01-31' }), // 31 Dec: still to pay
    ];
    const m = monthSpending(items, 'private', periodOf('2026-12', 10), '2026-12-11');
    expect(m.spends.map((s) => s.title)).toEqual(['last', 'mid', 'first']);
    expect(m.charges.map((c) => [c.rec.title, c.date])).toEqual([
      ['Card fee', '2026-12-10'],
      ['Netflix', '2026-12-31'],
      ['Rent', '2027-01-01'],
    ]);
    expect([m.soFar, m.toPay, m.total]).toEqual([20 + 40 + 15, 80 + 55 + 1000, 20 + 40 + 80 + 15 + 55 + 1000]);
    expect(monthSpending(items, 'private', periodOf('2026-11', 10)).spends.map((s) => s.title)).toEqual(['before']);
    // Starting on the 1st is the plain calendar month, exactly as before.
    expect(monthSpending(items, 'private', periodOf('2026-12', 1), '2026-12-11')).toEqual(monthSpending(items, 'private', '2026-12', '2026-12-11'));
  });

  it('shows a cancelled payment once, in the Wallet month of the charge that no longer happens', () => {
    const r = rec({ title: 'Gym', amount: 150, startDate: '2026-01-05', endDate: '2026-12-20' });
    expect(cancelledIn([r], 'private', periodOf('2026-12', 10)).map((c) => c.date)).toEqual(['2027-01-05']);
    expect(cancelledIn([r], 'private', periodOf('2027-01', 10))).toEqual([]);
    expect(cancelledIn([r], 'private', '2027-01').map((c) => c.date)).toEqual(['2027-01-05']); // calendar months: January
  });

  it('a year = its 12 Wallet months; the bars add up to the total', () => {
    const items: MoneyItem[] = [
      spend({ amount: 7, date: '2026-01-05' }), // 2025's December month
      spend({ amount: 100, date: '2026-03-02' }), // February month
      spend({ amount: 30, date: '2026-12-11' }),
      rec({ title: 'Spotify', amount: 20, startDate: '2026-01-15' }),
    ];
    const y = yearSpending(items, 'private', 2026, '2026-12-11', 10);
    expect(y.byMonth).toEqual([20, 120, 20, 20, 20, 20, 20, 20, 20, 20, 20, 30]); // Spotify on 15 Dec not charged yet
    expect(y.total).toBe(y.byMonth.reduce((a, b) => a + b, 0));
    expect(y.byMonth[11]).toBe(monthSpending(items, 'private', periodOf('2026-12', 10), '2026-12-11').soFar);
    expect(yearSpending(items, 'private', 2025, '2026-12-11', 10).byMonth[11]).toBe(7);
    // On 5 Jan the current Wallet month is still December's.
    expect(yearSpending(items, 'private', 2026, '2027-01-05', 10).byMonth[11]).toBe(30 + 20);
  });
});

describe('wallet: payment history', () => {
  const netflix = rec({ amount: 50, startDate: '2026-08-05' });

  it('cancelling keeps the months already paid and stops after', () => {
    const cancelled = { ...netflix, endDate: '2026-11-19' }; // cancelled on the 19th, after the 5th was paid
    expect(chargeDateIn(cancelled, '2026-11')).toBe('2026-11-05');
    expect(chargeDateIn(cancelled, '2026-12')).toBeNull();
    expect(chargeDates(cancelled, '2027-03-01')).toEqual(['2026-08-05', '2026-09-05', '2026-10-05', '2026-11-05']);
    // cancelled on the 3rd, before November's charge: November is not paid
    expect(chargeDateIn({ ...netflix, endDate: '2026-11-03' }, '2026-11')).toBeNull();
  });

  it('a new price applies from now on, past months keep the old one', () => {
    const meta = { id: 'new', createdAt: 9, updatedAt: 9 };
    const [ended, next] = splitFromNow(netflix, { ...netflix, amount: 60 }, '2026-11-19', meta);
    expect(ended).toMatchObject({ amount: 50, endDate: '2026-11-19' }); // stops after today
    expect(next).toMatchObject({ id: 'new', amount: 60, startDate: '2026-12-05', endDate: null });
    const items: MoneyItem[] = [ended, next];
    expect(monthSpending(items, 'private', '2026-10').total).toBe(50);
    expect(monthSpending(items, 'private', '2026-11').total).toBe(50);
    expect(monthSpending(items, 'private', '2026-12').total).toBe(60);
    expect(monthSpending(items, 'private', '2027-01').total).toBe(60);
    // Only the new part is "running" (no double counting in the totals).
    expect(isActive(ended, '2026-11-19')).toBe(false);
    expect(isActive(next, '2026-11-19')).toBe(true);
    expect(recurringTotals([ended, next].filter((r) => isActive(r, '2026-11-19'))).monthly).toBe(60);
    // One history for the whole payment, old and new price parts together.
    expect(latestPart(items, ended).id).toBe('new');
    expect(paymentHistory(items, next, '2027-01-10').map((h) => `${h.date}:${h.amount}`)).toEqual([
      '2027-01-05:60',
      '2026-12-05:60',
      '2026-11-05:50',
      '2026-10-05:50',
      '2026-09-05:50',
      '2026-08-05:50',
    ]);
  });

  it('a split never re-opens a payment that was already cancelled', () => {
    const old = { ...netflix, endDate: '2026-09-10' };
    const [ended] = splitFromNow(old, { ...old, amount: 60 }, '2026-11-19', { id: 'n', createdAt: 1, updatedAt: 1 });
    expect(ended.endDate).toBe('2026-09-10');
  });
});

describe('wallet: switching monthly <-> yearly', () => {
  const meta = { id: 'y', createdAt: 9, updatedAt: 9 };
  const netflix = rec({ amount: 55, startDate: '2026-03-05' }); // monthly on the 5th

  it('monthly -> yearly: monthly charges stop now, the yearly one is counted once on its renewal', () => {
    const today = '2026-11-20';
    const yearlyFrom = yearlyStartFor(netflix, today);
    expect(yearlyFrom).toBe('2026-12-05'); // the next payment date
    const [ended, next] = splitFromNow(netflix, { ...netflix, cycle: 'yearly', amount: 500, startDate: yearlyFrom }, today, meta);
    const items: MoneyItem[] = [ended, next];
    expect(monthSpending(items, 'private', '2026-11').total).toBe(55); // already paid on the 5th
    expect(monthSpending(items, 'private', '2026-12').total).toBe(500); // renewal
    for (const m of ['2027-01', '2027-02', '2027-06', '2027-11']) expect(monthSpending(items, 'private', m).total).toBe(0);
    expect(monthSpending(items, 'private', '2027-12').total).toBe(500);
    expect(recurringTotals([next])).toEqual({ monthly: 0, yearly: 500 });
  });

  it('yearly -> monthly: monthly charges start from the next payment day', () => {
    const domain = rec({ amount: 120, cycle: 'yearly', startDate: '2025-04-10' });
    const today = '2026-11-20';
    const [ended, next] = splitFromNow(domain, { ...domain, cycle: 'monthly', amount: 12 }, today, meta);
    const items: MoneyItem[] = [ended, next];
    expect(monthSpending(items, 'private', '2026-04').total).toBe(120); // past yearly payment kept
    expect(monthSpending(items, 'private', '2026-11').total).toBe(0); // next monthly day is 10 Dec
    expect(monthSpending(items, 'private', '2026-12').total).toBe(12);
    expect(monthSpending(items, 'private', '2027-04').total).toBe(12); // no more yearly charge
  });

  it('no double charge when the new schedule charges today', () => {
    const r = rec({ amount: 50, startDate: '2026-01-20' }); // monthly on the 20th
    const [ended, next] = splitFromNow(r, { ...r, amount: 60 }, '2026-11-20', meta);
    expect(monthSpending([ended, next], 'private', '2026-11').total).toBe(60);
  });
});

describe('wallet: cancelled payments history', () => {
  const netflix = rec({ amount: 55, startDate: '2026-03-05', endDate: '2026-11-19' }); // cancelled after the 5 Nov charge

  it('shows once, on the charge that no longer happens, and is not counted', () => {
    expect(cancelledIn([netflix], 'private', '2026-11')).toEqual([]);
    expect(cancelledIn([netflix], 'private', '2026-12').map((c) => c.date)).toEqual(['2026-12-05']);
    expect(cancelledIn([netflix], 'private', '2027-01')).toEqual([]);
    expect(monthSpending([netflix], 'private', '2026-12').total).toBe(0);
  });
  it('cancelled before this month\'s charge: shows in this month', () => {
    expect(cancelledIn([{ ...netflix, endDate: '2026-11-03' }], 'private', '2026-11').map((c) => c.date)).toEqual(['2026-11-05']);
  });
  it('yearly: shows on the renewal that won\'t happen', () => {
    const y = rec({ cycle: 'yearly', amount: 240, startDate: '2025-12-10', endDate: '2026-02-01' });
    expect(cancelledIn([y], 'private', '2026-12').map((c) => c.date)).toEqual(['2026-12-10']);
  });
  it('price changes are not shown as cancelled; private/shared stay apart', () => {
    expect(cancelledIn([{ ...netflix, replacedBy: 'x' }], 'private', '2026-12')).toEqual([]);
    expect(cancelledIn([netflix], 'shared', '2026-12')).toEqual([]);
  });
});

describe('wallet: savings goals', () => {
  const house: MoneyGoal = { ...newMeta(), visibility: 'shared', kind: 'goal', name: 'House', emoji: '🏠', target: 100000, targetDate: '2028-11-01' };
  const items: MoneyItem[] = [house, dep(house.id, 500, 'Noa'), dep(house.id, 200, 'Ido'), dep(house.id, 300, 'Noa'), dep('other', 5, 'X')];

  it('sums everyone’s deposits', () => {
    expect(goalSaved(items, house)).toBe(1000);
    expect(savedByPerson(items, house)).toEqual([
      { by: 'Noa', amount: 800 },
      { by: 'Ido', amount: 200 },
    ]);
    expect(goalMonthly(house, 1000, new Date(2026, 10, 19))).toBe(Math.round((99000 / 24) * 100) / 100);
    // Once the date has passed: no "put aside a month" figure, it says "Date passed · X to go".
    expect(goalDatePassed(house, new Date(2028, 10, 1))).toBe(false);
    expect(goalDatePassed(house, new Date(2028, 10, 2))).toBe(true);
    expect(goalMonthly(house, 1000, new Date(2028, 10, 2))).toBeNull();
    expect(goalMonthly(house, 100000, new Date(2028, 10, 2))).toBe(0); // reached: nothing to put aside
  });
});

describe('wallet: moving old data to the simpler Wallet (v4)', () => {
  const old = [
    { id: 'a', kind: 'account', name: 'Bank', type: 'bank', startBalance: 5, emoji: '🏦', createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' },
    { id: 'b', kind: 'budget', category: 'fun', monthly: 300, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' },
    { id: 'e', kind: 'txn', type: 'expense', amount: 42, category: 'eating', date: '2026-11-03', note: 'Pizza', accountId: 'a', goalId: null, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' },
    { id: 'i', kind: 'txn', type: 'income', amount: 9000, category: 'salary', date: '2026-11-01', note: '', accountId: 'a', goalId: null, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'private' },
    { id: 'g', kind: 'goal', name: 'Trip', emoji: '✈️', target: 4000, startSaved: 250, targetDate: null, createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'shared' },
    { id: 's', kind: 'txn', type: 'saving', amount: 100, category: 'other', date: '2026-11-04', note: '', accountId: null, goalId: 'g', createdAt: 1, updatedAt: 1, deletedAt: null, ownerId: 'local', visibility: 'shared' },
  ];
  const now = 1_000_000;
  const out = migrateMoneyToV4(old, now);
  const byId = (id: string) => out.find((x) => x.id === id)!;

  it('keeps purchases and savings, removes the rest (with tombstones for sync)', () => {
    expect(byId('e')).toMatchObject({ kind: 'spend', title: 'Pizza', amount: 42, date: '2026-11-03', deletedAt: null });
    expect(byId('s')).toMatchObject({ kind: 'deposit', goalId: 'g', amount: 100, visibility: 'shared' });
    expect(byId('g')).toMatchObject({ kind: 'goal', name: 'Trip', target: 4000 });
    expect(byId('g-start')).toMatchObject({ kind: 'deposit', goalId: 'g', amount: 250 });
    for (const id of ['a', 'b', 'i']) expect(byId(id).deletedAt).toBe(now);
    expect(out.every((x) => x.updatedAt >= now)).toBe(true);
  });

  it('runs once when an old file is opened', () => {
    const snap = normalizeSnapshot({ schemaVersion: 3, money: old });
    expect(goalSaved(snap.money, byId('g') as MoneyGoal)).toBe(350);
    expect(normalizeSnapshot(snap).money).toEqual(snap.money); // already v4: unchanged
  });
});

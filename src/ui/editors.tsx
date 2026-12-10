import { useState, type ReactNode } from 'react';
import { formatAllDayRemind, formatRemindBefore, type StringKey } from '../i18n/strings';
import { addMonths, dateOf, parseISODate, parseLocal, timeOf, toISODate, toLocalDateTime } from '../shared/dates';
import { uuid } from '../shared/db';
import {
  applyToAll,
  atOccurrence,
  detachDay,
  detachReminderDay,
  eventChanged,
  reminderAt,
  reminderChanged,
  reminderSeriesChanged,
  reminderToAll,
  seriesChanged,
  skipDay,
  skipReminderDay,
  stopReminderRepeat,
  stopRepeat,
} from '../shared/eventEdit';
import type { CalendarEvent, Countdown, ISODate, LocalDateTime, Repeat, Reminder } from '../shared/types';
import { Button, Field, Icon, IconButton, Modal, Segmented, Toggle } from './common';
import { EVENT_COLORS } from './drafts';
import { COUNTDOWN_STICKERS, countdownSticker, StickerArt } from './Stickers';
import { STICKERS } from './stickerDesigns';
import { platform } from '../platform/api';
import { hebrewDateLabel } from '../shared/holidays';
import { BUILTIN_SOUNDS, playSound } from './sound';
import { useAlive, useBloom } from './store';

/** Collapsible "More options" section that keeps forms short. */
function MoreOptions({ open, children, label }: { open: boolean; children: ReactNode; label?: string }) {
  const { t } = useBloom();
  // Remember open/closed ourselves: only the initial state comes from `open`,
  // so editing a field inside never collapses the section.
  const [isOpen, setIsOpen] = useState(open);
  return (
    <details className="more-options" open={isOpen} onToggle={(e) => setIsOpen((e.target as HTMLDetailsElement).open)}>
      <summary>
        <Icon name="chevronRight" size={14} className="more-chevron" />
        {label ?? t('moreOptions')}
      </summary>
      <div className="more-body">{children}</div>
    </details>
  );
}

/** "Share with partner" switch — everything is private unless this is on. */
export function ShareToggle({ value, onChange }: { value: 'shared' | 'private'; onChange: (v: 'shared' | 'private') => void }) {
  const { t } = useBloom();
  return (
    <Toggle
      checked={value === 'shared'}
      label={
        <>
          <Icon name={value === 'shared' ? 'people' : 'lock'} size={14} /> {value === 'shared' ? t('sharedWithPartner') : t('privateOnlyMe')}
        </>
      }
      onChange={(on) => onChange(on ? 'shared' : 'private')}
    />
  );
}

const REPEATS: Repeat[] = ['none', 'daily', 'weekly', 'monthly', 'yearly', 'hebrewYearly'];

export function RepeatSelect({ value, onChange }: { value: Repeat; onChange: (r: Repeat) => void }) {
  const { t } = useBloom();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as Repeat)}>
      {REPEATS.map((r) => (
        <option key={r} value={r}>
          {t(`repeat_${r}` as StringKey)}
        </option>
      ))}
    </select>
  );
}

/** "Every [2] weeks": how many days/weeks/months/years between repeats. */
export function RepeatEvery({ repeat, value, onChange }: { repeat: Repeat; value: number; onChange: (n: number) => void }) {
  const { t } = useBloom();
  const [text, setText] = useState(String(value));
  const unit = repeat === 'hebrewYearly' ? 'yearly' : repeat;
  const n = Number(text);
  return (
    <div className="repeat-every">
      <span>{t('repeatEvery')}</span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={99}
        value={text}
        aria-label={`${t('repeatEvery')} (1–99)`}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
          setText(raw);
          const v = Number(raw);
          if (v >= 1 && v <= 99) onChange(v);
        }}
        onBlur={() => {
          if (!(n >= 1 && n <= 99)) {
            setText('1');
            onChange(1);
          }
        }}
      />
      <span>{t(`repeatUnit_${unit}${(n || 1) === 1 ? '' : '_n'}` as StringKey)}</span>
      <span className="muted small">{t('repeatEveryHint')}</span>
    </div>
  );
}

export function SoundSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { t, settings } = useBloom();
  const sounds = useAlive('sounds');
  return (
    <div className="sound-select">
      <select
        value={value}
        onChange={async (e) => {
          if (e.target.value === '__upload') {
            const s = await platform.importSound();
            if (s) {
              onChange(s.id);
              playSound(s.id, settings.volume);
            }
            return;
          }
          onChange(e.target.value);
        }}
      >
        {BUILTIN_SOUNDS.map((id) => (
          <option key={id} value={id}>
            {t(`builtin_${id.slice(8)}` as StringKey)}
          </option>
        ))}
        {sounds.length > 0 && <option disabled>──────</option>}
        {sounds.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
        <option disabled>──────</option>
        <option value="__upload">＋ {t('uploadSound')}</option>
      </select>
      <IconButton icon="play" label={t('play')} onClick={() => playSound(value, settings.volume)} />
    </div>
  );
}

const UNITS = [
  { key: 'remindAtStart', mins: 0 },
  { key: 'unitMinutes', mins: 1 },
  { key: 'unitHours', mins: 60 },
  { key: 'unitDays', mins: 1440 },
  { key: 'unitWeeks', mins: 10080 },
  { key: 'unitMonths', mins: 43200 },
] as const;
/** All-day events: a day (on the day / N days / N weeks before) + a clock time. */
const DAY_UNITS = [
  { key: 'remindOnTheDay', days: 0 },
  { key: 'remindDaysBefore', days: 1 },
  { key: 'remindWeeksBefore', days: 7 },
] as const;
const MAX_NOTIFY = 20;
/** Same range as "Repeat every" (1–99): 90 minutes before works too. */
const MAX_AMOUNT = 99;

/**
 * "Notify me": one small row — [number 1–99] [unit ▾] [+] — and a chip per notification.
 * All-day events: [number] [On the day | days before | weeks before] at [09:00] [+].
 */
export function RemindersPicker({ value, onChange, allDay = false }: { value: number[]; onChange: (v: number[]) => void; allDay?: boolean }) {
  const { t, settings } = useBloom();
  const [amount, setAmount] = useState(allDay ? 1 : 15);
  // What is typed while the box has focus. It may be empty, so the number can
  // be cleared and any new one typed (it used to jump back to 1 when cleared,
  // so on the phone no other number could be typed - owner, Dec 2026).
  const [draft, setDraft] = useState<string | null>(null);
  const [unit, setUnit] = useState<number>(1);
  const [dayUnit, setDayUnit] = useState<number>(0);
  const [at, setAt] = useState('09:00');
  const atMin = Number(at.slice(0, 2)) * 60 + Number(at.slice(3, 5));
  const showAmount = allDay ? dayUnit !== 0 : unit !== 0;
  const typed = draft === null ? amount : draft === '' ? 0 : Number(draft);
  const amountOk = !showAmount || (typed >= 1 && typed <= MAX_AMOUNT);
  const n = amountOk ? typed : amount;
  const mins = allDay ? n * dayUnit * 1440 - atMin : n * unit;
  const full = value.length >= MAX_NOTIFY;
  const add = () => amountOk && !full && !value.includes(mins) && onChange([...value, mins].sort((a, b) => a - b));
  const label = (m: number) => (allDay ? formatAllDayRemind(settings.language, m) : formatRemindBefore(settings.language, m));
  return (
    <div className="notify">
      <div className="notify-add">
        {showAmount && (
          <input
            type="number"
            min={1}
            max={MAX_AMOUNT}
            inputMode="numeric"
            dir="ltr"
            value={draft ?? amount}
            aria-label={`${t('amount')} (1–${MAX_AMOUNT})`}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, 2))}
            onBlur={() => {
              // Keep a good number; an empty / 0 box goes back to the last good one.
              if (amountOk) setAmount(n);
              setDraft(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
          />
        )}
        {allDay ? (
          <>
            <select value={dayUnit} aria-label={t('unit')} onChange={(e) => setDayUnit(Number(e.target.value))}>
              {DAY_UNITS.map((u) => (
                <option key={u.days} value={u.days}>
                  {t(u.key)}
                </option>
              ))}
            </select>
            <span className="notify-at-word">{t('remindAtTime')}</span>
            <input
              type="time"
              className="notify-at"
              value={at}
              aria-label={t('remindAtTimeLabel')}
              onChange={(e) => /^\d\d:\d\d/.test(e.target.value) && setAt(e.target.value.slice(0, 5))}
            />
          </>
        ) : (
          <select value={unit} aria-label={t('unit')} onChange={(e) => setUnit(Number(e.target.value))}>
            {UNITS.map((u) => (
              <option key={u.mins} value={u.mins}>
                {t(u.key)}
              </option>
            ))}
          </select>
        )}
        <button type="button" className="notify-plus" aria-label={t('addAnother')} title={t('addAnother')} disabled={!amountOk || full || value.includes(mins)} onClick={add}>
          <Icon name="plus" size={16} />
        </button>
      </div>
      {value.length > 0 && (
        <div className="remind-picker">
          {[...value]
            .sort((a, b) => a - b)
            .map((m) => (
              <span key={m} className="chip">
                <Icon name="bell" size={12} />
                {label(m)}
                <button type="button" aria-label={t('delete')} onClick={() => onChange(value.filter((x) => x !== m))}>
                  <Icon name="close" size={11} />
                </button>
              </span>
            ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ event

/** "Repeat until" starts a little ahead, by how often it repeats (any day can be picked). */
function defaultUntil(repeat: Repeat, start: LocalDateTime): ISODate {
  const months = repeat === 'daily' || repeat === 'weekly' ? 3 : repeat === 'monthly' ? 12 : 60;
  return toISODate(addMonths(parseISODate(dateOf(start)), months));
}

/** "Until": [No end | A date] + the date (events and reminders, owner Dec 2026). */
function UntilField({ repeat, start, until, firstDay, onChange }: { repeat: Repeat; start: LocalDateTime; until?: ISODate; firstDay: ISODate; onChange: (until: ISODate | undefined) => void }) {
  const { t } = useBloom();
  return (
    <Field label={t('repeatUntilLabel')}>
      <div className="repeat-until">
        <Segmented
          label={t('repeatUntilLabel')}
          value={until ? 'date' : 'none'}
          options={[
            { value: 'none', label: t('untilNoEnd') },
            { value: 'date', label: t('untilPickDate') },
          ]}
          onChange={(v) => onChange(v === 'date' ? until ?? defaultUntil(repeat, start) : undefined)}
        />
        {until && (
          <input
            type="date"
            value={until}
            min={firstDay}
            aria-label={t('repeatUntilLabel')}
            onChange={(e) => e.target.value && onChange(e.target.value < firstDay ? firstDay : e.target.value)}
          />
        )}
      </div>
    </Field>
  );
}

/** Sets or removes "repeat until" (never leaves an empty key behind, so sync stays clean). */
function withUntil<T extends { repeatUntil?: ISODate }>(x: T, until: ISODate | undefined): T {
  const { repeatUntil: _u, ...rest } = x;
  return (until ? { ...rest, repeatUntil: until } : rest) as T;
}

/** A repeating event / reminder was changed or deleted: only the day that was opened, or every day? */
function RepeatAsk({ kind, what = 'event', onPick, onCancel }: { kind: 'save' | 'delete'; what?: 'event' | 'reminder'; onPick: (scope: 'one' | 'all') => void; onCancel: () => void }) {
  const { t } = useBloom();
  return (
    <Modal
      title={t(what === 'reminder' ? 'repeatAskTitleRem' : 'repeatAskTitle')}
      onClose={onCancel}
      width={420}
      className="repeat-ask"
      footer={
        <>
          <Button variant="ghost" onClick={() => onPick('one')}>
            {t('onlyThisDay')}
          </Button>
          <span className="spacer" />
          <Button variant={kind === 'delete' ? 'danger' : 'primary'} onClick={() => onPick('all')}>
            {t('allDays')}
          </Button>
        </>
      }
    >
      <p className="muted">{t(kind === 'save' ? 'repeatAskSave' : 'repeatAskDelete')}</p>
    </Modal>
  );
}

/**
 * The event window. A repeating event opens on the day that was clicked
 * (`occStart`); saving or deleting a change then asks "Only this day / All
 * days" (owner, Dec 2026). Changes to the repeat rule itself always apply to
 * the whole event, and "Does not repeat" keeps the days before (see eventEdit.ts).
 */
export function EventEditor({ initial, occStart, isNew, onClose }: { initial: CalendarEvent; occStart?: LocalDateTime; isNew: boolean; onClose: () => void }) {
  const { t, save, del, settings, toast, locale } = useBloom();
  const repeats = !isNew && initial.repeat !== 'none';
  const occ = repeats ? occStart ?? initial.start : initial.start;
  const [shown] = useState(() => (repeats ? atOccurrence(initial, occ) : initial));
  const [ev, setEv] = useState(shown);
  const [ask, setAsk] = useState<null | 'save' | 'delete'>(null);
  const set = (patch: Partial<CalendarEvent>) => setEv((e) => ({ ...e, ...patch }));

  const startD = dateOf(ev.start);
  const endD = dateOf(ev.end);

  const setStart = (date: string, time: string) => {
    // Keep the duration when the start moves.
    const dur = parseLocal(ev.end).getTime() - parseLocal(ev.start).getTime();
    const s = parseLocal(`${date}T${time}`);
    const e = new Date(s.getTime() + Math.max(0, dur));
    set({ start: toLocalDateTime(s), end: ev.allDay ? `${dateOf(toLocalDateTime(e))}T23:59` : toLocalDateTime(e) });
  };
  const setEnd = (date: string, time: string) => {
    let end = `${date}T${time}`;
    if (parseLocal(end) < parseLocal(ev.start)) end = ev.allDay ? `${startD}T23:59` : ev.start;
    set({ end });
  };

  const edited = (): CalendarEvent => ({ ...ev, title: ev.title.trim() });
  const commit = () => {
    const out = edited();
    if (!repeats) save('events', out);
    else if (!eventChanged(shown, out)) {
      // Nothing changed: nothing to save (the window shows one day of the series).
    } else if (out.repeat === 'none') for (const e of stopRepeat(initial, occ, out, uuid())) save('events', e.id === initial.id ? e : { ...e, createdAt: Date.now() });
    else if (seriesChanged(initial, out)) save('events', applyToAll(initial, occ, out));
    else return setAsk('save');
    onClose();
  };
  const saveScope = (scope: 'one' | 'all') => {
    const out = edited();
    if (scope === 'all') save('events', applyToAll(initial, occ, out));
    else {
      const { series, single } = detachDay(initial, occ, out, uuid());
      save('events', series);
      save('events', { ...single, createdAt: Date.now() });
    }
    onClose();
  };
  const remove = () => {
    if (repeats) return setAsk('delete');
    del('events', initial, `${t('deleted')}: ${initial.title || '—'}`);
    onClose();
  };
  const deleteScope = (scope: 'one' | 'all') => {
    if (scope === 'all') del('events', initial, `${t('deleted')}: ${initial.title || '—'}`);
    else {
      // Only this day: the series skips it (Undo brings the day back).
      const day = dateOf(occ);
      save('events', skipDay(initial, day));
      toast(`${t('deleted')}: ${initial.title || '—'} · ${parseISODate(day).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}`, {
        label: t('undo'),
        run: () => save('events', initial),
      });
    }
    onClose();
  };
  // "Repeat until" can't be before the event's first day.
  const firstDay = repeats ? dateOf(initial.start) : startD;

  return (
    <Modal
      title={isNew ? t('newEvent') : t('editEvent')}
      onClose={onClose}
      width={580}
      footer={
        <>
          {!isNew && (
            <Button variant="danger" icon="trash" onClick={remove}>
              {t('delete')}
            </Button>
          )}
          <span className="spacer" />
          <Button variant="ghost" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button variant="primary" onClick={commit}>
            {t('save')}
          </Button>
        </>
      }
    >
      {ask && <RepeatAsk kind={ask} onCancel={() => setAsk(null)} onPick={(scope) => (ask === 'save' ? saveScope(scope) : deleteScope(scope))} />}
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
      >
        <input
          className="title-input"
          dir="auto"
          autoFocus
          value={ev.title}
          placeholder={t('titlePlaceholder')}
          aria-label={t('title')}
          onChange={(e) => set({ title: e.target.value })}
        />

        <div className="color-row" role="radiogroup" aria-label={t('color')}>
          {EVENT_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              role="radio"
              aria-checked={ev.color === c}
              aria-label={c}
              className={`swatch ev-${c} ${ev.color === c ? 'active' : ''}`}
              onClick={() => set({ color: c })}
            />
          ))}
        </div>

        <Toggle
          checked={ev.allDay}
          label={t('allDay')}
          onChange={(allDay) =>
            set(
              allDay
                ? { allDay, start: `${startD}T00:00`, end: `${endD}T23:59`, remindBefore: [] }
                : { allDay, start: `${startD}T09:00`, end: `${startD}T10:00`, remindBefore: [...settings.defaultRemindBefore] },
            )
          }
        />

        <div className="grid-2">
          <Field label={t('starts')}>
            <div className="dt">
              <input type="date" value={startD} onChange={(e) => e.target.value && setStart(e.target.value, timeOf(ev.start))} />
              {!ev.allDay && (
                <input type="time" value={timeOf(ev.start)} onChange={(e) => e.target.value && setStart(startD, e.target.value)} />
              )}
            </div>
          </Field>
          <Field label={t('ends')}>
            <div className="dt">
              <input type="date" value={endD} min={startD} onChange={(e) => e.target.value && setEnd(e.target.value, timeOf(ev.end))} />
              {!ev.allDay && <input type="time" value={timeOf(ev.end)} onChange={(e) => e.target.value && setEnd(endD, e.target.value)} />}
            </div>
          </Field>
        </div>

        <Field label={t('remindMe')}>
          <RemindersPicker key={ev.allDay ? 'day' : 'time'} allDay={ev.allDay} value={ev.remindBefore} onChange={(remindBefore) => set({ remindBefore })} />
        </Field>
        {ev.remindBefore.length > 0 && (
          <MoreOptions open={false} label={t('notificationSound')}>
            <SoundSelect value={ev.sound} onChange={(sound) => set({ sound })} />
          </MoreOptions>
        )}

        <ShareToggle value={ev.visibility} onChange={(visibility) => set({ visibility })} />

        <MoreOptions open={ev.repeat !== 'none' || !!ev.notes}>
          <Field label={t('repeat')}>
            <RepeatSelect value={ev.repeat} onChange={(repeat) => setEv((e) => withUntil({ ...e, repeat }, repeat === 'none' ? undefined : e.repeatUntil))} />
            {ev.repeat !== 'none' && <RepeatEvery repeat={ev.repeat} value={ev.repeatEvery ?? 1} onChange={(repeatEvery) => set({ repeatEvery })} />}
            {ev.repeat === 'hebrewYearly' && (
              <span className="muted small">{t('hebrewRepeatHint', { d: hebrewDateLabel(parseLocal(ev.start), 'he') })}</span>
            )}
          </Field>
          {ev.repeat !== 'none' && (
            <UntilField repeat={ev.repeat} start={ev.start} until={ev.repeatUntil} firstDay={firstDay} onChange={(u) => setEv((e) => withUntil(e, u))} />
          )}
          <Field label={t('notes')}>
            <textarea dir="auto" className="notebook" rows={4} value={ev.notes} placeholder={t('notesPlaceholder')} onChange={(e) => set({ notes: e.target.value })} />
          </Field>
        </MoreOptions>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------ reminder

/**
 * The reminder window. Works like the event window (owner, Dec 2026): a
 * repeating reminder opens on the day that was clicked (`occAt`); saving or
 * deleting a change asks "Only this day / All days"; repeat-rule changes
 * apply to every day; "Does not repeat" keeps the days before.
 */
export function ReminderEditor({ initial, occAt, isNew, onClose }: { initial: Reminder; occAt?: LocalDateTime; isNew: boolean; onClose: () => void }) {
  const { t, save, del, toast, locale } = useBloom();
  const repeats = !isNew && initial.repeat !== 'none';
  const occ = repeats ? occAt ?? initial.at : initial.at;
  const [shown] = useState(() => (repeats ? reminderAt(initial, occ) : initial));
  const [r, setR] = useState(shown);
  const [ask, setAsk] = useState<null | 'save' | 'delete'>(null);
  const set = (patch: Partial<Reminder>) => setR((x) => ({ ...x, ...patch }));
  const edited = (): Reminder => ({ ...r, title: r.title.trim() });
  const label = `${t('deleted')}: ${initial.title || '—'}`;
  const commit = () => {
    const out = edited();
    if (!repeats) save('reminders', out);
    else if (!reminderChanged(shown, out)) {
      // Nothing changed: nothing to save (the window shows one day of the series).
    } else if (out.repeat === 'none') for (const x of stopReminderRepeat(initial, occ, out, uuid())) save('reminders', x.id === initial.id ? x : { ...x, createdAt: Date.now() });
    else if (reminderSeriesChanged(initial, out)) save('reminders', reminderToAll(initial, occ, out));
    else return setAsk('save');
    onClose();
  };
  const saveScope = (scope: 'one' | 'all') => {
    const out = edited();
    if (scope === 'all') save('reminders', reminderToAll(initial, occ, out));
    else {
      const { series, single } = detachReminderDay(initial, occ, out, uuid());
      save('reminders', series);
      save('reminders', { ...single, createdAt: Date.now() });
    }
    onClose();
  };
  const remove = () => {
    if (repeats) return setAsk('delete');
    del('reminders', initial, label);
    onClose();
  };
  const deleteScope = (scope: 'one' | 'all') => {
    if (scope === 'all') del('reminders', initial, label);
    else {
      // Only this day: the series skips it (Undo brings the day back).
      const day = dateOf(occ);
      save('reminders', skipReminderDay(initial, day));
      toast(`${label} · ${parseISODate(day).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}`, { label: t('undo'), run: () => save('reminders', initial) });
    }
    onClose();
  };
  // "Repeat until" can't be before the first day.
  const firstDay = repeats ? dateOf(initial.at) : dateOf(r.at);
  return (
    <Modal
      title={isNew ? t('newReminder') : t('editReminder')}
      onClose={onClose}
      width={460}
      footer={
        <>
          {!isNew && (
            <Button variant="danger" icon="trash" onClick={remove}>
              {t('delete')}
            </Button>
          )}
          <span className="spacer" />
          <Button variant="ghost" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button variant="primary" onClick={commit}>
            {t('save')}
          </Button>
        </>
      }
    >
      {ask && <RepeatAsk kind={ask} what="reminder" onCancel={() => setAsk(null)} onPick={(scope) => (ask === 'save' ? saveScope(scope) : deleteScope(scope))} />}
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
      >
        <input
          className="title-input"
          dir="auto"
          autoFocus
          value={r.title}
          placeholder={t('reminderPlaceholder')}
          aria-label={t('title')}
          onChange={(e) => set({ title: e.target.value })}
        />
        <div className="grid-2">
          <Field label={t('date')}>
            <input type="date" value={dateOf(r.at)} onChange={(e) => e.target.value && set({ at: `${e.target.value}T${timeOf(r.at)}` })} />
          </Field>
          <Field label={t('time')}>
            <input type="time" value={timeOf(r.at)} onChange={(e) => e.target.value && set({ at: `${dateOf(r.at)}T${e.target.value}` })} />
          </Field>
        </div>
        <ShareToggle value={r.visibility} onChange={(visibility) => set({ visibility })} />
        <MoreOptions open={r.repeat !== 'none' || !!r.note}>
          <Field label={t('repeat')}>
            <RepeatSelect value={r.repeat} onChange={(repeat) => setR((x) => withUntil({ ...x, repeat }, repeat === 'none' ? undefined : x.repeatUntil))} />
            {r.repeat !== 'none' && <RepeatEvery repeat={r.repeat} value={r.repeatEvery ?? 1} onChange={(repeatEvery) => set({ repeatEvery })} />}
            {r.repeat === 'hebrewYearly' && <span className="muted small">{t('hebrewRepeatHint', { d: hebrewDateLabel(parseLocal(r.at), 'he') })}</span>}
          </Field>
          {r.repeat !== 'none' && <UntilField repeat={r.repeat} start={r.at} until={r.repeatUntil} firstDay={firstDay} onChange={(u) => setR((x) => withUntil(x, u))} />}
          <Field label={t('sound')}>
            <SoundSelect value={r.sound} onChange={(sound) => set({ sound })} />
          </Field>
          <Field label={t('notes')}>
            <textarea dir="auto" className="notebook" rows={3} value={r.note} placeholder={t('notesPlaceholder')} onChange={(e) => set({ note: e.target.value })} />
          </Field>
        </MoreOptions>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------ countdown

export function CountdownEditor({ initial, isNew, onClose }: { initial: Countdown; isNew: boolean; onClose: () => void }) {
  const { t, save, del, settings } = useBloom();
  const [c, setC] = useState(initial);
  const set = (patch: Partial<Countdown>) => setC((x) => ({ ...x, ...patch }));
  const commit = () => {
    save('countdowns', { ...c, title: c.title.trim() });
    onClose();
  };
  return (
    <Modal
      title={isNew ? t('newCountdown') : t('editCountdown')}
      onClose={onClose}
      width={440}
      footer={
        <>
          {!isNew && (
            <Button
              variant="danger"
              icon="trash"
              onClick={() => {
                del('countdowns', initial);
                onClose();
              }}
            >
              {t('delete')}
            </Button>
          )}
          <span className="spacer" />
          <Button variant="ghost" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button variant="primary" onClick={commit}>
            {t('save')}
          </Button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
      >
        <input
          className="title-input"
          dir="auto"
          autoFocus
          value={c.title}
          placeholder={t('countdownPlaceholder')}
          aria-label={t('title')}
          onChange={(e) => set({ title: e.target.value })}
        />
        <Field label={t('date')}>
          <input type="date" value={c.date} onChange={(e) => e.target.value && set({ date: e.target.value })} />
        </Field>
        <Field label={t('sticker')}>
          <div className="emoji-grid cd-sticker-grid">
            {COUNTDOWN_STICKERS.map((k) => (
              <button
                type="button"
                key={k}
                className={k === countdownSticker(c.emoji) ? 'active' : ''}
                title={settings.language === 'he' ? STICKERS[k].labelHe : STICKERS[k].label}
                aria-label={settings.language === 'he' ? STICKERS[k].labelHe : STICKERS[k].label}
                onClick={() => set({ emoji: k })}
              >
                <StickerArt kind={k} size={34} />
              </button>
            ))}
          </div>
        </Field>
        <Toggle checked={c.yearly} label={t('everyYear')} onChange={(yearly) => set({ yearly })} />
        <ShareToggle value={c.visibility} onChange={(visibility) => set({ visibility })} />
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

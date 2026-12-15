import { useEffect, useMemo, useRef, useState } from 'react';
import { addDays, sameDay, startOfDay, startOfWeek, toISODate } from '../shared/dates';
import { hebrewDateLabel } from '../shared/holidays';
import type { EventOccurrence } from '../shared/recurrence';
import type { ISODate } from '../shared/types';
import { countdownsOn, formatTime, useRangeData, type ReminderOccurrence } from './calendarData';
import { Icon } from './common';
import { dayColor, inkOf, monthColor } from './season';
import { newDayEntry, nextStatus } from './drafts';
import { DayChips } from './DayChips';
import { useAlive, useBloom } from './store';
import { CountdownIcon } from './Stickers';

interface Props {
  anchor: Date;
  selected: ISODate | null;
  onOpenDay: (date: ISODate) => void;
  onOpenEvent: (occ: EventOccurrence) => void;
  onOpenReminder: (r: ReminderOccurrence) => void;
  onCreateAt: (date: ISODate, time?: string) => void;
  onOpenNotes: (date: ISODate, anchor: HTMLElement, mode: 'view' | 'new' | 'todos') => void;
  phone?: boolean;
}

type Row =
  | { kind: 'event'; key: string; at: number; occ: EventOccurrence; time: string }
  | { kind: 'reminder'; key: string; at: number; rem: ReminderOccurrence; time: string };

/**
 * Week = agenda list (owner, Dec 2026, demo A): each day lists its items with
 * their times, so every name is readable. Phone: one day per row; PC: the
 * same day lists as 7 columns.
 */
export function WeekView({ anchor, selected, onOpenDay, onOpenEvent, onOpenReminder, onCreateAt, onOpenNotes, phone }: Props) {
  const { settings, locale, t, save } = useBloom();
  const start = useMemo(() => startOfWeek(anchor, settings.weekStart), [anchor, settings.weekStart]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(start, i)), [start]);
  const data = useRangeData(start, addDays(start, 7));
  const countdowns = useAlive('countdowns');
  const list = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);
  // Phone: open the week at today (when today is in it). Again once fonts and
  // text size have settled, so the rows above can't push it down.
  useEffect(() => {
    const box = list.current;
    if (!box || !phone) return;
    const go = () => {
      const today = box.querySelector<HTMLElement>('.wk-day.today');
      box.scrollTop = today ? box.scrollTop + today.getBoundingClientRect().top - box.getBoundingClientRect().top - 6 : 0;
    };
    go();
    let alive = true;
    const stop = () => (alive = false); // the person scrolls: leave it there
    box.addEventListener('touchstart', stop, { passive: true });
    box.addEventListener('wheel', stop, { passive: true });
    const id = setTimeout(() => alive && go(), 350);
    document.fonts?.ready.then(() => alive && go());
    return () => {
      alive = false;
      clearTimeout(id);
      box.removeEventListener('touchstart', stop);
      box.removeEventListener('wheel', stop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start.getTime(), phone]);

  const rowsOf = (d: Date, iso: ISODate): { allDay: EventOccurrence[]; rows: Row[] } => {
    const occs = data.eventsByDay.get(iso) ?? [];
    const dayStart = startOfDay(d).getTime();
    const dayEnd = dayStart + 86400000;
    const allDay: EventOccurrence[] = [];
    const rows: Row[] = [];
    for (const o of occs) {
      const s = o.start.getTime();
      const e = o.end.getTime();
      const startsToday = s >= dayStart;
      const endsToday = e <= dayEnd;
      // All-day events, and timed ones that cover this whole day (middle of a trip).
      if (o.event.allDay || (!startsToday && !endsToday)) {
        allDay.push(o);
        continue;
      }
      const time = startsToday && endsToday
        ? `${formatTime(o.start, locale)}–${formatTime(o.end, locale)}`
        : startsToday
          ? t('wkFrom', { t: formatTime(o.start, locale) })
          : t('wkUntil', { t: formatTime(o.end, locale) });
      rows.push({ kind: 'event', key: o.key, at: startsToday ? s : dayStart, occ: o, time });
    }
    for (const r of data.remindersByDay.get(iso) ?? [])
      rows.push({ kind: 'reminder', key: r.reminder.id + r.at.getTime(), at: r.at.getTime(), rem: r, time: formatTime(r.at, locale) });
    rows.sort((a, b) => a.at - b.at || (a.kind === 'event' && b.kind === 'event' ? b.occ.end.getTime() - a.occ.end.getTime() : 0));
    return { allDay, rows };
  };

  return (
    <div className="week wk-agenda calendar-light" ref={list}>
      {days.map((d) => {
        const iso = toISODate(d);
        const entry = data.days.get(iso);
        const hol = data.holidays.get(iso) ?? [];
        const cds = countdownsOn(countdowns, iso);
        const { allDay, rows } = rowsOf(d, iso);
        const isToday = sameDay(d, now);
        const tags = (settings.showHebrewDate ? 1 : 0) + hol.length + cds.length + (entry?.headline ? 1 : 0);
        return (
          <section
            key={iso}
            data-date={iso}
            style={{ ['--cell-bg' as string]: dayColor(d), ['--day-ink' as string]: inkOf(monthColor(d.getMonth()), 'strong'), ['--heb-ink' as string]: inkOf(monthColor(d.getMonth()), 'medium') }}
            className={`wk-day ${isToday ? 'today' : ''} ${selected === iso ? 'selected' : ''} ${entry?.status ? `status-${entry.status}` : ''}`}
            onClick={() => onOpenDay(iso)}
          >
            <div
              className="wk-date"
              role="button"
              tabIndex={0}
              aria-label={d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
              onKeyDown={(e) => e.key === 'Enter' && onOpenDay(iso)}
            >
              <span className="wd-name">{d.toLocaleDateString(locale, { weekday: 'short' })}</span>
              <span className="wd-num">{d.getDate()}</span>
              <button
                type="button"
                className={`status-dot ${entry?.status ?? 'none'}`}
                aria-label={t('status')}
                title={t('status')}
                onClick={(e) => {
                  e.stopPropagation();
                  const base = entry ?? newDayEntry(iso);
                  save('days', { ...base, status: nextStatus(base.status) });
                }}
              />
              {!phone && (
                <button
                  type="button"
                  className="wk-add"
                  aria-label={t('newEvent')}
                  title={t('newEvent')}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCreateAt(iso);
                  }}
                >
                  <Icon name="plus" size={14} />
                </button>
              )}
            </div>
            <div className="wk-body">
              {(tags > 0 || entry) && (
                <div className="wk-tags">
                  {settings.showHebrewDate && <span className="hebdate">{hebrewDateLabel(d, settings.language)}</span>}
                  {hol.map((h) => (
                    <span key={h.name} className={`holiday-label ${h.major ? 'major' : ''}`}>{h.name}</span>
                  ))}
                  {cds.map((c) => (
                    <span key={c.id} className="countdown-label" dir="auto">
                      <CountdownIcon value={c.emoji} size={16} /> {c.title || '—'}
                    </span>
                  ))}
                  {entry?.headline && <span className="headline" dir="auto">{entry.headline}</span>}
                  <DayChips compact entry={entry} onOpenNotes={(el) => onOpenNotes(iso, el, 'view')} onOpenTodos={(el) => onOpenNotes(iso, el, 'todos')} />
                </div>
              )}
              <div className="wk-items">
                {allDay.map((o) => (
                  <button
                    type="button"
                    key={o.key}
                    className={`wk-ev ev-${o.event.color}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenEvent(o);
                    }}
                  >
                    <span className="wk-time">{t('allDay')}</span>
                    <span className="wk-title" dir="auto">
                      {o.event.title || '—'}
                      {o.event.visibility === 'shared' && <Icon name="people" size={12} className="wk-shared" />}
                    </span>
                  </button>
                ))}
                {rows.map((r) =>
                  r.kind === 'event' ? (
                    <button
                      type="button"
                      key={r.key}
                      className={`wk-ev ev-${r.occ.event.color} ${isToday && r.occ.end.getTime() <= now.getTime() ? 'done' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenEvent(r.occ);
                      }}
                    >
                      <span className="wk-time"><bdi>{r.time}</bdi></span>
                      <span className="wk-title" dir="auto">
                        {r.occ.event.title || '—'}
                        {r.occ.event.visibility === 'shared' && <Icon name="people" size={12} className="wk-shared" />}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      key={r.key}
                      className="wk-ev wk-rem"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenReminder(r.rem);
                      }}
                    >
                      <span className="wk-time"><bdi>{r.time}</bdi></span>
                      <span className="wk-title" dir="auto">
                        <Icon name="bell" size={12} className="wk-bell" />
                        {r.rem.reminder.title || '—'}
                      </span>
                    </button>
                  ),
                )}
                {allDay.length + rows.length === 0 && <span className="wk-free">{t('wkFree')}</span>}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

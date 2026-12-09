// Health "Today" = calm list (owner chose "A + current layout", Nov 2026):
// 4 small rings on top, then ONE list where each row is one thing (water,
// mood, sleep, energy·stress, each medicine dose, food, body). Details open
// from the row (pop-up or window), so the page stays quiet. Same records as
// before (checkin, taken, food, body), nothing new is stored except the
// water step size (per device).
import { useState } from 'react';
import type { StringKey } from '../i18n/strings';
import { platform } from '../platform/api';
import { newMeta } from '../shared/db';
import { dosesOn, energyGoal, forDate, healthOf, latestWeight, sleepFromTimes, type WaterGoal } from '../shared/health';
import { dayWater, sleepHours } from '../shared/healthExtras';
import type { HealthCheckin, HealthFood, HealthMed, HealthMedTaken, HealthTest, HealthVisit, ISODate } from '../shared/types';
import { Button, Icon, Modal, Segmented } from './common';
import { MedEditor, TestEditor, VisitEditor } from './HealthCards';
import { MoodFace } from './HealthCheckin';
import { FoodAdd, FoodEditor, FoodTable, MyMealsChips, proteinNum, RecentChips } from './HealthFood';
import { BodyEdit } from './HealthQuick';
import { NumBox, Pills, Popover, useHealth, useWaterFmt } from './healthUi';
import { StickerArt } from './Stickers';
import { useBloom } from './store';

// ---------------------------------------------------------------- rings

function Ring({ part, color, value, label }: { part: number | null; color: string; value: string; label: string }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const p = part == null ? 0 : Math.max(0, Math.min(1, part));
  return (
    <div className="cl-ring">
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r={r} className="cl-ring-bg" />
        <circle cx="30" cy="30" r={r} className={`cl-ring-fg ${part != null && part > 1.05 ? 'over' : ''}`} style={{ stroke: color, strokeDasharray: c, strokeDashoffset: c * (1 - p) }} />
      </svg>
      <b dir="auto">{value}</b>
      <small>{label}</small>
    </div>
  );
}

/** Calories, protein, water, medicines vs their goals (goals from the health questions). */
export function TodayRings({ date, water }: { date: ISODate; water: WaterGoal }) {
  const { t, locale } = useBloom();
  const { all, profile, ibd } = useHealth();
  const fmtWater = useWaterFmt();
  const foods = healthOf(all, 'food').filter((f) => f.date === date);
  const kcal = Math.round(foods.reduce((a, f) => a + (f.kcal ?? 0), 0));
  const protein = foods.reduce((a, f) => a + (f.protein ?? 0), 0);
  const ml = dayWater(all, date).total;
  const doses = dosesOn(healthOf(all, 'med'), healthOf(all, 'taken'), date);
  const taken = doses.filter((d) => d.taken).length;
  const g = energyGoal(profile, latestWeight(all, date), { ibd });
  const of = (v: string, unit: string) => `${t('hlOfGoal', { v })} ${unit}`;
  return (
    <section className="cl-rings" aria-label={t('hlTabToday')}>
      <Ring part={g ? kcal / g.target : null} color="var(--cl-kcal)" value={kcal.toLocaleString(locale)} label={g ? of(g.target.toLocaleString(locale), t('hlKcalUnit')) : t('hlKcalUnit')} />
      <Ring
        part={g ? protein / g.protein : null}
        color="var(--cl-protein)"
        value={t('hlGrams', { n: proteinNum(protein, locale) })}
        label={g ? of(g.protein.toLocaleString(locale), t('hlTilesProtein')) : t('hlTilesProtein')}
      />
      <Ring part={water.ml ? ml / water.ml : null} color="var(--cl-water)" value={fmtWater(ml)} label={of(fmtWater(water.ml), t('hlWater'))} />
      <Ring part={doses.length ? taken / doses.length : null} color="var(--cl-meds)" value={doses.length ? `${taken}/${doses.length}` : '–'} label={t('hlTabMeds')} />
    </section>
  );
}

// ---------------------------------------------------------------- the list

const STEP_KEY = 'bloom-water-step';
const STEPS = [50, 100, 150, 250];
const readStep = (fallback: number) => {
  try {
    const v = Number(localStorage.getItem(STEP_KEY));
    return v > 0 && v <= 2000 ? v : fallback;
  } catch {
    return fallback;
  }
};

/** One row: icon | name | (value) | action. */
function Row({ icon, name, value, children, onClick, open, className }: { icon: React.ReactNode; name: React.ReactNode; value?: React.ReactNode; children?: React.ReactNode; onClick?: () => void; open?: boolean; className?: string }) {
  const body = (
    <>
      <span className="cl-ic" aria-hidden="true">
        {icon}
      </span>
      <span className="cl-name">{name}</span>
      <span className="cl-val">{value}</span>
      {onClick && <Icon name="chevronRight" size={15} className="cl-chev flip-rtl" />}
    </>
  );
  return (
    <li className={`cl-row ${open ? 'open' : ''} ${className ?? ''}`}>
      {onClick ? (
        <button type="button" className="cl-main" data-pop-anchor aria-expanded={open} onClick={onClick}>
          {body}
        </button>
      ) : (
        <div className="cl-main">{body}</div>
      )}
      {children}
    </li>
  );
}

type Pop = 'mood' | 'sleep' | 'energy' | 'water' | null;

export function TodayList({ date, isToday, goal }: { date: ISODate; isToday: boolean; goal: WaterGoal }) {
  const { t, locale, save } = useBloom();
  const { all, profile } = useHealth();
  const fmt = useWaterFmt();
  const [pop, setPop] = useState<Pop>(null);
  const [foodOpen, setFoodOpen] = useState(false);
  const [bodyOpen, setBodyOpen] = useState(false);
  const [med, setMed] = useState<HealthMed | null>(null);
  const [test, setTest] = useState<HealthTest | null>(null);
  const [visit, setVisit] = useState<HealthVisit | null>(null);
  const [step, setStepState] = useState(() => readStep(profile?.glassMl || 250));
  const [other, setOther] = useState<number | null>(null);
  const setStep = (v: number) => {
    setStepState(v);
    try {
      localStorage.setItem(STEP_KEY, String(v));
    } catch {
      /* per device, optional */
    }
  };

  const rec = forDate(all, 'checkin', date);
  const cur: HealthCheckin = rec ?? { ...newMeta(), kind: 'checkin', date, waterMl: 0, mood: null, sleepH: null, energy: null, stress: null };
  const set = (p: Partial<HealthCheckin>) => save('health', { ...cur, ...p });
  const sleep = sleepHours(cur);
  const [sleepMode, setSleepMode] = useState<'hours' | 'times'>(cur.bed || cur.wake ? 'times' : 'hours');
  const toggle = (p: Pop) => setPop((x) => (x === p ? null : p));

  const meds = healthOf(all, 'med');
  const taken = healthOf(all, 'taken');
  const doses = dosesOn(meds, taken, date);
  const asNeeded = meds.filter((m) => m.active && m.times.length === 0);
  const takeDose = (m: HealthMed, time: string, r: HealthMedTaken | undefined) => {
    if (r) void platform.remove('health', r.id);
    else save('health', { ...newMeta(), kind: 'taken', medId: m.id, date, time } satisfies HealthMedTaken);
  };

  const foods = healthOf(all, 'food')
    .filter((f) => f.date === date)
    .sort((a, b) => a.time.localeCompare(b.time) || a.createdAt - b.createdAt);
  const kcal = Math.round(foods.reduce((a, f) => a + (f.kcal ?? 0), 0));
  const body = forDate(all, 'body', date);
  const bodyBits = [
    body?.weightKg ? `${body.weightKg.toLocaleString(locale)} ${t('hlUnitKg')}` : null,
    body?.exerciseMin ? `${body.exerciseMin} ${t('hlUnitMin')}` : null,
    body?.steps ? `${body.steps.toLocaleString(locale)} ${t('hlStepsShort')}` : null,
  ].filter(Boolean);
  const tests = healthOf(all, 'test').filter((x) => x.date === date);
  const visits = healthOf(all, 'visit').filter((x) => x.date === date);
  const empty = <span className="cl-empty">{t('hlTapToSet')}</span>;
  const scale = (v: number) => ({ value: v, label: String(v) });
  // Drinks logged in Food (not alcohol) count too: the goal is for all drinks.
  const drunk = dayWater(all, date);
  const reached = drunk.total >= goal.ml;
  const drinksTip = drunk.drinks > 0 ? t('hlWaterWithDrinks', { w: fmt(drunk.water), d: fmt(drunk.drinks) }) : undefined;

  return (
    <section className="cl-card">
      <ul className="cl-list">
        {/* Water: one button adds the chosen amount; ▾ picks the amount (remembered on this device). */}
        <Row
          className={`cl-water ${reached ? 'reached' : ''}`}
          icon={<Icon name="drop" size={16} />}
          name={t('hlWater')}
          value={
            <span className="cl-water-ctl">
              <button type="button" className="cl-water-minus" aria-label={t('hlWaterLess', { n: step })} title={t('hlWaterLess', { n: step })} disabled={cur.waterMl <= 0} onClick={() => set({ waterMl: Math.max(0, cur.waterMl - step) })}>
                −
              </button>
              <span className="cl-split">
                <button type="button" className="cl-split-add" onClick={() => set({ waterMl: cur.waterMl + step })}>
                  + {t('hlMl', { n: step })}
                </button>
                <button type="button" className="cl-split-more" data-pop-anchor aria-label={t('hlWaterAmount')} title={t('hlWaterAmount')} aria-expanded={pop === 'water'} onClick={() => toggle('water')}>
                  <Icon name="chevronRight" size={13} className="cl-down" />
                </button>
              </span>
              <span className="cl-water-total" dir="auto" title={drinksTip}>
                {fmt(drunk.total)}
              </span>
            </span>
          }
        >
          {pop === 'water' && (
            <Popover onClose={() => (setPop(null), setOther(null))} className="hl-pop-end cl-water-pop">
              <span className="field-label">{t('hlWaterAmount')}</span>
              <Pills
                label={t('hlWaterAmount')}
                value={STEPS.includes(step) ? step : null}
                onChange={(v) => {
                  if (v) setStep(v);
                  setPop(null);
                }}
                options={STEPS.map((v) => ({ value: v, label: t('hlMl', { n: v }) }))}
              />
              <div className="cl-other">
                <NumBox value={other ?? (STEPS.includes(step) ? null : step)} onChange={setOther} min={10} max={2000} step={10} unit={t('hlMlUnit')} label={t('hlWaterOther')} />
                <Button size="sm" variant="ghost" disabled={!other} onClick={() => (other && setStep(other), setOther(null), setPop(null))}>
                  {t('hlWaterUse')}
                </Button>
              </div>
              <span className="muted small cl-water-note">{drinksTip ?? t('hlWaterDrinksHint')}</span>
            </Popover>
          )}
        </Row>

        <Row icon={cur.mood ? <MoodFace level={cur.mood} size={18} /> : <MoodFace level={3} size={18} />} name={t('hlMood')} value={cur.mood ? t(`hlMood_${cur.mood}` as StringKey) : empty} open={pop === 'mood'} onClick={() => toggle('mood')}>
          {pop === 'mood' && (
            <Popover onClose={() => setPop(null)} className="hl-pop-end">
              <Pills
                className="hl-moods"
                label={t('hlMood')}
                value={cur.mood}
                onChange={(mood) => {
                  set({ mood });
                  setPop(null);
                }}
                options={[1, 2, 3, 4, 5].map((v) => ({ value: v, label: <MoodFace level={v} />, title: t(`hlMood_${v}` as StringKey) }))}
              />
            </Popover>
          )}
        </Row>

        <Row
          icon={<StickerArt kind="sleep" size={20} />}
          name={t('hlSleep')}
          value={sleep != null ? <span dir="auto">{cur.bed && cur.wake ? `${t('hlHours', { n: sleep.toLocaleString(locale) })} · ${cur.bed}–${cur.wake}` : t('hlHours', { n: sleep.toLocaleString(locale) })}</span> : empty}
          open={pop === 'sleep'}
          onClick={() => toggle('sleep')}
        >
          {pop === 'sleep' && (
            <Popover onClose={() => setPop(null)} className="hl-pop-end hl-pop-sleep">
              <Segmented
                value={sleepMode}
                onChange={setSleepMode}
                label={t('hlSleep')}
                options={[
                  { value: 'hours', label: t('hlSleepHours') },
                  { value: 'times', label: t('hlSleepTimes') },
                ]}
              />
              {sleepMode === 'hours' ? (
                <Pills
                  label={t('hlSleep')}
                  value={cur.sleepH == null ? null : Math.round(Math.min(10, Math.max(4, cur.sleepH)))}
                  onChange={(sleepH) => {
                    set({ sleepH, bed: null, wake: null });
                    setPop(null);
                  }}
                  options={[4, 5, 6, 7, 8, 9, 10].map((h) => ({ value: h, label: h === 4 ? '≤4' : h === 10 ? '10+' : String(h) }))}
                />
              ) : (
                <div className="hl-sleep-times">
                  <label>
                    <span className="field-label">{t('hlBedTime')}</span>
                    <input type="time" dir="ltr" value={cur.bed ?? ''} onChange={(e) => set({ bed: e.target.value || null, sleepH: e.target.value && cur.wake ? sleepFromTimes(e.target.value, cur.wake) : cur.sleepH })} />
                  </label>
                  <label>
                    <span className="field-label">{t('hlWakeTime')}</span>
                    <input type="time" dir="ltr" value={cur.wake ?? ''} onChange={(e) => set({ wake: e.target.value || null, sleepH: e.target.value && cur.bed ? sleepFromTimes(cur.bed, e.target.value) : cur.sleepH })} />
                  </label>
                </div>
              )}
            </Popover>
          )}
        </Row>

        <Row
          icon={<StickerArt kind="yoga" size={20} />}
          name={`${t('hlEnergy')} · ${t('hlStress')}`}
          value={cur.energy == null && cur.stress == null ? empty : <span dir="ltr">{`${cur.energy ?? '–'} · ${cur.stress ?? '–'}`}</span>}
          open={pop === 'energy'}
          onClick={() => toggle('energy')}
        >
          {pop === 'energy' && (
            <Popover onClose={() => setPop(null)} className="hl-pop-end">
              <span className="field-label">{t('hlEnergy')}</span>
              <Pills label={t('hlEnergy')} value={cur.energy} onChange={(energy) => set({ energy })} options={[1, 2, 3, 4, 5].map(scale)} />
              <span className="field-label">{t('hlStress')}</span>
              <Pills label={t('hlStress')} value={cur.stress} onChange={(stress) => set({ stress })} options={[1, 2, 3, 4, 5].map(scale)} />
              <span className="hl-tile-sub">{t('hlScaleLowHigh')}</span>
            </Popover>
          )}
        </Row>

        {/* Each planned dose = one row with a tick; tap the name to open the medicine. */}
        {doses.map(({ med: m, time, taken: r }) => (
          <li key={m.id + time} className={`cl-row cl-dose ${r ? 'done' : ''}`}>
            <button type="button" className="cl-main" onClick={() => setMed(m)}>
              <span className="cl-ic" aria-hidden="true">
                <StickerArt kind={m.sticker || (m.supplement ? 'plants' : 'pill')} size={20} />
              </span>
              <span className="cl-name">
                <bdi>{m.name || t('hlMedication')}</bdi>
                <span className="cl-sub" dir="ltr">
                  {time}
                </span>
              </span>
            </button>
            <button type="button" className={`cl-tick ${r ? 'on' : ''}`} role="checkbox" aria-checked={!!r} aria-label={r ? t('hlTaken') : t('hlMarkTaken')} title={r ? t('hlTaken') : t('hlMarkTaken')} onClick={() => takeDose(m, time, r)}>
              <Icon name="check" size={13} />
            </button>
          </li>
        ))}
        {asNeeded.map((m) => {
          const count = taken.filter((x) => x.medId === m.id && x.date === date && x.time === '').length;
          return (
            <li key={m.id} className="cl-row cl-dose">
              <button type="button" className="cl-main" onClick={() => setMed(m)}>
                <span className="cl-ic" aria-hidden="true">
                  <StickerArt kind={m.sticker || (m.supplement ? 'plants' : 'pill')} size={20} />
                </span>
                <span className="cl-name">
                  <bdi>{m.name || t('hlMedication')}</bdi>
                  <span className="cl-sub">{count ? `×${count}` : t('hlAsNeeded')}</span>
                </span>
              </button>
              <button type="button" className="cl-tick plus" aria-label={t('hlMarkTaken')} title={t('hlMarkTaken')} onClick={() => takeDose(m, '', undefined)}>
                <Icon name="plus" size={13} />
              </button>
            </li>
          );
        })}

        <Row
          icon={<StickerArt kind="cooking" size={20} />}
          name={isToday ? t('hlFood') : t('hlDayFood')}
          value={foods.length ? t('hlFoodsKcal', { n: foods.length, k: kcal.toLocaleString(locale) }) : <span className="cl-empty">{t('hlAddFoodTitle')}</span>}
          onClick={() => setFoodOpen(true)}
        />
        <Row icon={<StickerArt kind="gym" size={20} />} name={t('hlTabBody')} value={bodyBits.length ? bodyBits.join(' · ') : empty} onClick={() => setBodyOpen(true)} />
        {tests.map((x) => (
          <Row key={x.id} icon={<StickerArt kind="hospital" size={20} />} name={<bdi>{x.name}</bdi>} value={x.value != null ? <span dir="ltr">{`${x.value} ${x.unit}`}</span> : null} onClick={() => setTest(x)} />
        ))}
        {visits.map((v) => (
          <Row key={v.id} icon={<StickerArt kind="doctor" size={20} />} name={<bdi>{v.doctor || t('hlQA_visit')}</bdi>} onClick={() => setVisit(v)} />
        ))}
      </ul>

      {foodOpen && <DayFoodWindow date={date} isToday={isToday} onClose={() => setFoodOpen(false)} />}
      {bodyOpen && <BodyEdit date={date} onClose={() => setBodyOpen(false)} />}
      {med && <MedEditor init={med} isNew={false} onClose={() => setMed(null)} />}
      {test && <TestEditor init={test} isNew={false} onClose={() => setTest(null)} />}
      {visit && <VisitEditor init={visit} isNew={false} onClose={() => setVisit(null)} />}
    </section>
  );
}

/** The day's food (same table as the Food tab) + adding, in one window. */
function DayFoodWindow({ date, isToday, onClose }: { date: ISODate; isToday: boolean; onClose: () => void }) {
  const { t } = useBloom();
  const { all } = useHealth();
  const [adding, setAdding] = useState(false);
  const [food, setFood] = useState<HealthFood | null>(null);
  const foods = healthOf(all, 'food')
    .filter((f) => f.date === date)
    .sort((a, b) => a.time.localeCompare(b.time) || a.createdAt - b.createdAt);
  return (
    <Modal title={isToday ? t('hlTodayFood') : t('hlDayFood')} onClose={onClose} width={580} className="hl-quick-food cl-food-win">
      {adding || foods.length === 0 ? (
        <>
          <FoodAdd date={date} isToday={isToday} onAdded={() => setAdding(false)} />
          <RecentChips date={date} isToday={isToday} onAdded={() => setAdding(false)} />
          <MyMealsChips date={date} isToday={isToday} onAdded={() => setAdding(false)} />
        </>
      ) : (
        <Button variant="soft" icon="plus" onClick={() => setAdding(true)}>
          {t('hlAddFoodTitle')}
        </Button>
      )}
      {foods.length > 0 && <FoodTable items={foods} onRow={setFood} />}
      {food && <FoodEditor init={food} onClose={() => setFood(null)} />}
    </Modal>
  );
}

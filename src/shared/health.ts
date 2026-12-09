// Health: pure helpers and formulas (no DOM). Shown as guidance and trends,
// never as a diagnosis. Sources are noted next to each formula.
import type { CalorieGoal, CaloriePace,
  HealthBathroom,
  HealthFood,
  HealthBody,
  HealthIbdDay,
  HealthItem,
  HealthMed,
  HealthMedTaken,
  HealthProfile,
  ISODate,
  Snapshot,
  SyncMeta,
} from './types';

// ---------------------------------------------------------------- picking records

type OfKind<K extends HealthItem['kind']> = Extract<HealthItem, { kind: K }>;

/** Live records of one kind. */
export function healthOf<K extends HealthItem['kind']>(all: HealthItem[], kind: K): OfKind<K>[] {
  return all.filter((x) => x.kind === kind && !x.deletedAt) as OfKind<K>[];
}

/** The newest live record of a kind for a date (one check-in / IBD day / body log per date). */
export function forDate<K extends 'checkin' | 'ibdday' | 'body'>(all: HealthItem[], kind: K, date: ISODate): OfKind<K> | undefined {
  let best: (SyncMeta & { date: ISODate }) | undefined;
  for (const x of healthOf(all, kind) as unknown as (SyncMeta & { date: ISODate })[]) if (x.date === date && (!best || x.updatedAt > best.updatedAt)) best = x;
  return best as OfKind<K> | undefined;
}

/** The person's profile (newest if two devices created one). */
export function profileOf(all: HealthItem[]): HealthProfile | undefined {
  let best: HealthProfile | undefined;
  for (const x of healthOf(all, 'profile')) if (!best || x.updatedAt > best.updatedAt) best = x;
  return best;
}

export function emptyProfile(): Omit<HealthProfile, keyof SyncMeta> {
  return {
    kind: 'profile',
    age: null,
    sex: null,
    heightCm: null,
    weightKg: null,
    activity: null,
    exerciseMin: null,
    hot: null,
    fluidLimit: null,
    fluidLimitMl: null,
    glassMl: 250,
    ibdType: null,
    ibdLocation: '',
    ibdMeds: '',
    ostomy: null,
    typicalStools: null,
    triggerFoods: '',
    done: false,
    goal: null,
    pace: null,
  };
}

/** Latest weight: newest body log on/before `date`, else the profile's. */
export function latestWeight(all: HealthItem[], date: ISODate): number | null {
  let best: HealthBody | undefined;
  for (const b of healthOf(all, 'body')) if (b.weightKg && b.date <= date && (!best || b.date > best.date || (b.date === best.date && b.updatedAt > best.updatedAt))) best = b;
  return best?.weightKg ?? profileOf(all)?.weightKg ?? null;
}

// ---------------------------------------------------------------- water goal
//
// A goal for DRINKS (water, tea, coffee, milk... all count), not total water.
// Base: EFSA 2010 adequate intakes of total water (EFSA Journal 8(3):1459) at
// moderate temperature and activity: 2.0 L/day women, 2.5 L/day men (age 14+);
// children 4-8 y 1.6 L, 9-13 y 1.9 L girls / 2.1 L boys. About 80% of that
// comes from drinks (EFSA), so the drink goal is 1.6 L women, 2.0 L men,
// 1.3 L age 4-8, 1.5 / 1.7 L age 9-13. (NHS: 6-8 glasses = ~1.5-2 L.)
// Body weight is NOT used: "35 ml per kg" is a fitness rule of thumb, not an
// official guideline, and gives far too much for larger bodies.
// + Exercise: sweat losses vary a lot (ACSM 2007: replace losses, water is
//   enough under 90 min); we add ~500 ml per hour of exercise, at most 1 L.
//   Minutes come from the day's log, else the profile, else the activity
//   level ('active' ~30 min/day = WHO 150 min/week, 'very' ~60 min/day).
// + Hot weather: EFSA values are for moderate temperatures; + ~500 ml.
// IBD (only when IBD is on):
// + Ileostomy or J-pouch: + 500 ml (extra losses). Part of it should be an
//   oral rehydration solution; with a HIGH-output stoma, more plain water
//   makes it worse (BAPEN / NHS high-output stoma guidance) - see the notes.
//   Colostomy: no extra.
// + Loose stools (Bristol 6-7) on that day: + 200 ml each, at most + 1 L
//   (ideally as oral rehydration solution). Not counted with an ileostomy.
// Clamped to 1.2-3.5 L. A doctor's fluid limit (kidney/heart) always wins.

export type WaterPartKey = 'base' | 'exercise' | 'hot' | 'ostomy' | 'diarrhoea' | 'limit';
export interface WaterPart {
  key: WaterPartKey;
  ml: number;
  /** minutes for 'exercise', stools for 'diarrhoea'. */
  n?: number;
}
export type WaterNote = 'ors' | 'stoma';
export interface WaterGoal {
  ml: number;
  parts: WaterPart[];
  /** Following the doctor's limit. */
  limited: boolean;
  /** Has a fluid-limiting condition but no limit set yet. */
  needsLimit: boolean;
  /** Extra advice to show: oral rehydration solution, high-output stoma. */
  notes: WaterNote[];
}

/** Exercise minutes a day assumed from the activity level (when minutes aren't given). */
export const ACTIVITY_MINUTES = { sedentary: 0, light: 0, active: 30, very: 60 } as const;

const round50 = (n: number) => Math.round(n / 50) * 50;

/** EFSA-based drink amount for age and sex (see above). */
export function baseDrinksMl(sex: HealthProfile['sex'] | undefined, age: number | null | undefined): number {
  if (age != null && age < 9) return 1300;
  if (age != null && age < 14) return sex === 'male' ? 1700 : sex === 'female' ? 1500 : 1600;
  return sex === 'male' ? 2000 : sex === 'female' ? 1600 : 1800;
}

export function waterGoal(
  p: Partial<HealthProfile> | null | undefined,
  day: { date: ISODate; exerciseMin?: number | null; liquidStools?: number; ibd?: boolean },
): WaterGoal {
  const parts: WaterPart[] = [];
  const notes: WaterNote[] = [];
  if (p?.fluidLimit && p.fluidLimitMl && p.fluidLimitMl > 0) {
    return { ml: round50(p.fluidLimitMl), parts: [{ key: 'limit', ml: round50(p.fluidLimitMl) }], limited: true, needsLimit: false, notes };
  }
  parts.push({ key: 'base', ml: baseDrinksMl(p?.sex, p?.age) });

  const mins = day.exerciseMin ?? p?.exerciseMin ?? (p?.activity ? ACTIVITY_MINUTES[p.activity] : 0);
  if (mins > 0) parts.push({ key: 'exercise', ml: Math.min(1000, round50((mins / 60) * 500)), n: mins });

  const month = Number(day.date.slice(5, 7)); // 1..12
  if (p?.hot === 'yes' || (p?.hot === 'summer' && month >= 5 && month <= 9)) parts.push({ key: 'hot', ml: 500 });


  if (day.ibd) {
    const ileo = p?.ostomy === 'ostomy'; // 'ostomy' = ileostomy
    if (ileo || p?.ostomy === 'jpouch') {
      parts.push({ key: 'ostomy', ml: 500 });
      notes.push('stoma');
    }
    // Loose stools above the usual (a J-pouch normally gives a few loose ones).
    const extra = ileo ? 0 : Math.max(0, (day.liquidStools ?? 0) - (p?.ostomy === 'jpouch' ? (p?.typicalStools ?? 0) : 0));
    if (extra > 0) {
      parts.push({ key: 'diarrhoea', ml: Math.min(1000, extra * 200), n: extra });
      notes.push('ors');
    }
  }
  const sum = parts.reduce((a, x) => a + x.ml, 0);
  const ml = round50(Math.min(3500, Math.max(1200, sum)));
  return { ml, parts, limited: false, needsLimit: !!p?.fluidLimit, notes };
}

// ---------------------------------------------------------------- BMI (WHO adult categories)

export type BmiCategory = 'under' | 'normal' | 'over' | 'obese';
export function bmi(
  heightCm: number | null | undefined,
  weightKg: number | null | undefined,
  age?: number | null,
): { value: number; cat: BmiCategory | null } | null {
  if (!heightCm || !weightKg || heightCm < 50 || weightKg < 10) return null;
  const m = heightCm / 100;
  const value = Math.round((weightKg / (m * m)) * 10) / 10;
  // WHO: < 18.5 underweight, 18.5-24.9 healthy, 25-29.9 overweight, >= 30 obesity.
  // Adult ranges only (under 18 uses growth charts, so no category).
  const cat: BmiCategory | null = age != null && age < 18 ? null : value < 18.5 ? 'under' : value < 25 ? 'normal' : value < 30 ? 'over' : 'obese';
  return { value, cat };
}

// ---------------------------------------------------------------- calorie + protein goal
//
// Researched with the owner (Nov 2026); don't change without new sources.
//
// 1. Resting burn (BMR): Mifflin-St Jeor equation
//    Mifflin MD, St Jeor ST et al. Am J Clin Nutr 1990;51:241-247.
//      men   = 10 x kg + 6.25 x cm - 5 x age + 5
//      women = 10 x kg + 6.25 x cm - 5 x age - 161
//    ("other": the average of both). Chosen because a systematic review found
//    it the most accurate equation for non-obese and obese adults (within 10%
//    of measured for most people): Frankenfield D et al. J Am Diet Assoc
//    2005;105:775-789. Developed in adults (19-78), so used for 18+ only.
// 2. Daily burn = BMR x physical activity level (PAL). PAL ranges from the
//    FAO/WHO/UNU expert consultation "Human energy requirements" (2004):
//    sedentary/light 1.40-1.69, active/moderate 1.70-1.99, vigorous 2.00-2.40
//    (>= 2.40 is hard to keep up). Bloom's 4 answers -> 1.40 (mostly sitting),
//    1.55 (a little; middle of sedentary/light), 1.85 (active; middle),
//    2.20 (very active; middle of vigorous).
// 3. Lose fat: a 250 / 500 / 750 kcal a day deficit. 500 and 750 are the
//    deficits in the 2013 AHA/ACC/TOS obesity guideline (Jensen MD et al.,
//    Circulation 2014;129:S102-S138); 250 = a gentler start. Two limits:
//    - never under 1200 kcal (women) / 1500 kcal (men), the lower ends of
//      that guideline's daily targets (1350 for "other");
//    - never faster than about 1% of body weight a week, to keep muscle
//      (Helms ER et al. J Int Soc Sports Nutr 2014;11:20: 0.5-1%/week).
//    kg per week is only shown as "about": 7700 kcal ~ 1 kg of body fat, a
//    rough rule that over-promises over months (Hall KD et al. Lancet
//    2011;378:826-837), so it's labeled as an estimate.
// 4. Build muscle: +10% (slow) or +20% (faster) above the daily burn
//    (Iraki J et al. Sports 2019;7:154: "~10-20% above maintenance").
// 5. Keep weight and recomposition (lose fat + build muscle slowly): eat
//    about what you burn, with a high protein goal (Barakat C et al.
//    Strength Cond J 2020;42:7-21).
// 6. Protein: keep weight 0.8 g/kg (RDA, Institute of Medicine DRI 2005);
//    lose fat / build muscle / recomposition 1.6 g/kg (Morton RW et al.
//    Br J Sports Med 2018;52:376-384: gains level off around 1.6 g/kg/day).
// Not for under 18 (growing); no fat-loss goal under BMI 18.5. Nothing
// pregnancy-related (owner's rule). Always "not medical advice".

export const PAL: Record<NonNullable<HealthProfile['activity']>, number> = { sedentary: 1.4, light: 1.55, active: 1.85, very: 2.2 };
export const KCAL_PER_KG = 7700;
const LOSE_DEFICIT: Record<CaloriePace, number> = { gentle: 250, normal: 500, fast: 750 };
const GAIN_EXTRA: Record<CaloriePace, number> = { gentle: 0.1, normal: 0.1, fast: 0.2 };
const FLOOR: Record<NonNullable<HealthProfile['sex']>, number> = { female: 1200, male: 1500, other: 1350 };

export type EnergyNote = 'teen' | 'underweight' | 'floor' | 'capped' | 'ibd' | 'noActivity';
export interface EnergyGoal {
  goal: CalorieGoal;
  pace: CaloriePace | null;
  bmr: number;
  /** About what you burn a day ("keep weight"). */
  burn: number;
  /** Calories to eat a day for the goal. */
  target: number;
  /** Protein to eat a day (g). */
  protein: number;
  proteinPerKg: number;
  /** About how much the weight changes a week at the target (kg, + = gain). */
  kgPerWeek: number;
  weightKg: number;
  /** The safe daily minimum without a doctor for this person's sex (kcal). */
  floor: number;
  notes: EnergyNote[];
}

/** Daily calorie + protein goal from the health questions (null = age, sex, height or weight missing). */
export function energyGoal(p: Partial<HealthProfile> | undefined, weightKg: number | null | undefined, opts: { ibd?: boolean } = {}): EnergyGoal | null {
  const w = weightKg ?? p?.weightKg ?? null;
  if (!p || p.age == null || !p.sex || !p.heightCm || !w) return null;
  const notes: EnergyNote[] = [];
  const base = 10 * w + 6.25 * p.heightCm - 5 * p.age;
  const bmr = p.sex === 'male' ? base + 5 : p.sex === 'female' ? base - 161 : base - 78;
  if (!p.activity) notes.push('noActivity');
  const burn = bmr * PAL[p.activity ?? 'sedentary'];
  let goal: CalorieGoal = p.goal ?? 'keep';
  const pace: CaloriePace | null = goal === 'lose' || goal === 'gain' ? (p.pace ?? 'normal') : null;
  if (p.age < 18) {
    if (goal !== 'keep') notes.push('teen');
    goal = 'keep';
  }
  const b = bmi(p.heightCm, w, p.age);
  if (b && b.value < 18.5 && (goal === 'lose' || goal === 'recomp')) {
    notes.push('underweight');
    goal = 'keep';
  }
  let target = burn;
  if (goal === 'lose') {
    let deficit = LOSE_DEFICIT[pace ?? 'normal'];
    const maxDeficit = (0.01 * w * KCAL_PER_KG) / 7;
    if (deficit > maxDeficit) {
      deficit = maxDeficit;
      notes.push('capped');
    }
    target = burn - deficit;
    const floor = FLOOR[p.sex];
    if (target < floor) {
      target = Math.min(burn, floor);
      notes.push('floor');
    }
  } else if (goal === 'gain') target = burn * (1 + GAIN_EXTRA[pace ?? 'normal']);
  if (opts.ibd) notes.push('ibd');
  const proteinPerKg = goal === 'keep' ? 0.8 : 1.6;
  const r10 = (n: number) => Math.round(n / 10) * 10;
  return {
    goal,
    pace: goal === 'lose' || goal === 'gain' ? pace : null,
    bmr: r10(bmr),
    burn: r10(burn),
    target: r10(target),
    protein: Math.round(w * proteinPerKg),
    proteinPerKg,
    kgPerWeek: Math.round((((target - burn) * 7) / KCAL_PER_KG) * 100) / 100,
    weightKg: w,
    floor: FLOOR[p.sex],
    notes,
  };
}

/**
 * The day's goals for the Food totals (owner, Nov 2026), from the calorie +
 * protein goal above:
 *  - Fat: at most 30% of energy (WHO healthy-diet fact sheet 2020; inside the
 *    IOM 2005 range of 20-35%), i.e. kcal x 0.30 / 9 g.
 *  - Carbs: the rest of the calories after protein (4 kcal/g) and fat (9).
 *  - Fiber: 14 g per 1,000 kcal (IOM 2005 adequate intake), at least 25 g
 *    (Israeli MoH dietary guidelines: 25-30 g a day).
 *  - Sugars: a limit, scaled from the EU reference intake for total sugars,
 *    90 g per 2,000 kcal (Regulation (EU) 1169/2011, Annex XIII). (WHO's
 *    < 10% of energy is for free sugars only; the data has total sugars.)
 */
export function macroGoals(g: Pick<EnergyGoal, 'target' | 'protein'>) {
  const fat = Math.round((g.target * 0.3) / 9);
  return {
    kcal: g.target,
    protein: g.protein,
    fat,
    carbs: Math.max(0, Math.round((g.target - g.protein * 4 - fat * 9) / 4)),
    fiber: Math.max(25, Math.round((14 * g.target) / 1000)),
    sugars: Math.round((90 * g.target) / 2000),
  };
}

/** Day totals of food lines; `est` = calories from estimates (≈), shown as a ± range of 25% of them. */
export function foodTotals(list: Pick<HealthFood, 'kcal' | 'protein' | 'fat' | 'carbs' | 'fiber' | 'sugars' | 'exact' | 'red'>[]) {
  const sum = (k: 'kcal' | 'protein' | 'fat' | 'carbs' | 'fiber' | 'sugars') => Math.round(list.reduce((a, f) => a + (f[k] ?? 0), 0) * 10) / 10;
  const est = list.reduce((a, f) => a + (f.exact === false ? (f.kcal ?? 0) : 0), 0);
  return {
    kcal: Math.round(sum('kcal')),
    protein: sum('protein'),
    fat: sum('fat'),
    carbs: sum('carbs'),
    fiber: sum('fiber'),
    sugars: sum('sugars'),
    plusMinus: Math.round(est * 0.25),
    redFoods: list.filter((f) => (f.red?.length ?? 0) > 0).length,
  };
}

/**
 * A day counts only when it's over and looks fully logged (owner, Nov 2026:
 * "it always seems as if I burned lots of calories"): today isn't finished,
 * and a day with under 40% of the daily burn logged (e.g. < ~900 kcal when
 * burning 2,300) is most likely missing meals, which would look like a big
 * deficit. Both are left out of averages (the card says how many).
 */
export const LOW_DAY_SHARE = 0.4;

function countedDays(dayKcal: { date: string; value: number }[], burn: number, today: string) {
  const finished = dayKcal.filter((d) => d.date < today);
  const counted = finished.filter((d) => d.value >= burn * LOW_DAY_SHARE);
  return { counted, skipped: finished.length - counted.length };
}

/** Average of fully logged, finished days in a range compared with the goal (null = none). */
export function energySummary(dayKcal: { date: string; value: number }[], g: Pick<EnergyGoal, 'burn' | 'target'>, today: string) {
  const { counted, skipped } = countedDays(dayKcal, g.burn, today);
  if (!counted.length) return null;
  const avg = counted.reduce((a, d) => a + d.value, 0) / counted.length;
  return {
    days: counted.length,
    skipped,
    avg: Math.round(avg),
    vsBurn: Math.round(avg - g.burn),
    vsTarget: Math.round(avg - g.target),
    kgPerWeek: Math.round((((avg - g.burn) * 7) / KCAL_PER_KG) * 100) / 100,
  };
}

export interface CalorieBalance {
  /** Each counted day: eaten minus burn (+ = surplus/gaining, - = deficit/losing). */
  days: { date: string; value: number }[];
  skipped: number;
  /** Average balance a day, and about how much weight that is a week (kg). */
  avg: number | null;
  kgPerWeek: number | null;
  /** The goal's balance a day (e.g. -500 to lose fat; 0 = keep weight). */
  goal: number;
}

/** Calorie balance per day (owner, Nov 2026): over = gaining, under = losing, and by how much. */
export function calorieBalance(dayKcal: { date: string; value: number }[], g: Pick<EnergyGoal, 'burn' | 'target'>, today: string): CalorieBalance {
  const { counted, skipped } = countedDays(dayKcal, g.burn, today);
  const days = counted.map((d) => ({ date: d.date, value: Math.round(d.value - g.burn) }));
  const avg = days.length ? Math.round(days.reduce((a, d) => a + d.value, 0) / days.length) : null;
  return {
    days,
    skipped,
    avg,
    kgPerWeek: avg == null ? null : Math.round(((avg * 7) / KCAL_PER_KG) * 100) / 100,
    goal: Math.round(g.target - g.burn),
  };
}

/** One day's balance, told plainly: null = nothing logged; "partial" = probably not everything logged. */
export function dayBalance(eaten: number | null, burn: number): { state: 'none' | 'partial' | 'surplus' | 'deficit' | 'even'; value: number } {
  if (!eaten) return { state: 'none', value: 0 };
  const value = Math.round(eaten - burn);
  if (eaten < burn * LOW_DAY_SHARE) return { state: 'partial', value };
  return { state: Math.abs(value) < 100 ? 'even' : value > 0 ? 'surplus' : 'deficit', value };
}

// ---------------------------------------------------------------- bathroom log (IBD)

export interface BathroomStats {
  total: number;
  /** Visits at night (woke up to go). */
  night: number;
  liquid: number; // Bristol 6-7
  /** Visits with any blood / with obvious blood. */
  blood: number;
  frank: number;
  maxUrgency: number; // 0 none, 1 had to hurry, 2 right away, 3 didn't make it
  maxPain: number;
}

/** Blood level of a visit: 0 none, 1 a trace, 2 obvious (older records only had yes/no). */
export const bloodLevel = (b: HealthBathroom) => (b.bloodLevel ?? (b.blood ? 2 : 0));

/** A visit between 23:00 and 06:00 counts as at night unless marked otherwise. */
export const isNightTime = (time: string) => time >= '23:00' || time < '06:00';

export function bathroomStats(list: HealthBathroom[], date: ISODate): BathroomStats {
  const s: BathroomStats = { total: 0, night: 0, liquid: 0, blood: 0, frank: 0, maxUrgency: 0, maxPain: 0 };
  for (const b of list) {
    if (b.deletedAt || b.date !== date) continue;
    s.total++;
    if (b.night ?? isNightTime(b.time)) s.night++;
    if (b.bristol >= 6) s.liquid++;
    const bl = bloodLevel(b);
    if (bl > 0) s.blood++;
    if (bl >= 2) s.frank++;
    s.maxUrgency = Math.max(s.maxUrgency, b.urgency);
    s.maxPain = Math.max(s.maxPain, b.pain);
  }
  return s;
}

// ---------------------------------------------------------------- Crohn's: Harvey-Bradshaw Index
//
// Harvey RF, Bradshaw JM. "A simple index of Crohn's-disease activity."
// Lancet 1980;1(8178):514. Daily items: general well-being (0-4), abdominal
// pain (0-3), number of liquid/soft stools, abdominal mass (0-3), and 1 point
// per complication. Bands: < 5 remission, 5-7 mild, 8-16 moderate, > 16 severe
// (Best 1998; Vermeire 2010). The "abdominal mass" item is normally found by
// a doctor's exam, so it is only counted when entered. Not validated with an
// ileostomy (stool counts don't apply): the app then shows a note.

export const HBI_COMPLICATIONS = ['arthralgia', 'uveitis', 'erythema', 'aphthous', 'pyoderma', 'fissure', 'fistula', 'abscess'] as const;

export type ActivityLevel = 'remission' | 'mild' | 'moderate' | 'active' | 'severe';

export function hbi(d: Partial<Pick<HealthIbdDay, 'wellbeing' | 'pain' | 'mass' | 'complications'>> & { liquidStools?: number | null }): {
  score: number;
  level: ActivityLevel;
  complete: boolean;
} {
  const wb = d.wellbeing ?? 0;
  const pain = d.pain ?? 0;
  const mass = d.mass ?? 0;
  const stools = d.liquidStools ?? 0;
  // Only the index's own complications count (typed-in "other" problems are for the report).
  const comp = (d.complications ?? []).filter((c) => (HBI_COMPLICATIONS as readonly string[]).includes(c)).length;
  const score = wb + pain + stools + mass + comp;
  const level: ActivityLevel = score < 5 ? 'remission' : score <= 7 ? 'mild' : score <= 16 ? 'moderate' : 'severe';
  return { score, level, complete: d.wellbeing != null && d.pain != null && d.liquidStools != null };
}

// ---------------------------------------------------------------- UC: Simple Clinical Colitis Activity Index
//
// Walmsley RS et al. "A simple clinical colitis activity index." Gut
// 1998;43:29-32. Fully patient-reported, 0-19:
//  - bowel movements by day: 1-3 = 0, 4-6 = 1, 7-9 = 2, more than 9 = 3
//  - at night: none = 0, 1-3 = 1, 4-6 or more = 2
//  - urgency: none 0, hurry 1, immediately 2, incontinence 3
//  - blood: none 0, trace 1, occasionally frank 2, usually frank 3
//  - general well-being 0-4 (same scale as HBI)
//  - 1 point each: arthritis/joint pain, eye inflammation (uveitis),
//    erythema nodosum, pyoderma gangrenosum
// Remission: score <= 2 (Higgins 2005, Gut 54:782: SCCAI < 2.5 best matched
// patient-defined remission). Active disease: 5 or more (Walmsley; Jowett
// 2003). 3-4 is shown as "mild". There is no validated "severe" band.

export const SCCAI_EXTRACOLONIC = ['arthralgia', 'uveitis', 'erythema', 'pyoderma'] as const;

export function sccai(s: BathroomStats, d: Partial<Pick<HealthIbdDay, 'wellbeing' | 'complications'>> | undefined): { score: number; level: ActivityLevel } {
  const dayCount = s.total - s.night;
  const freqDay = dayCount <= 3 ? 0 : dayCount <= 6 ? 1 : dayCount <= 9 ? 2 : 3;
  const freqNight = s.night === 0 ? 0 : s.night <= 3 ? 1 : 2;
  const blood = s.frank === 0 ? (s.blood > 0 ? 1 : 0) : s.frank / Math.max(1, s.total) < 0.5 ? 2 : 3;
  const extra = (d?.complications ?? []).filter((c) => (SCCAI_EXTRACOLONIC as readonly string[]).includes(c)).length;
  const score = freqDay + freqNight + Math.min(3, s.maxUrgency) + blood + (d?.wellbeing ?? 0) + extra;
  const level: ActivityLevel = score <= 2 ? 'remission' : score <= 4 ? 'mild' : 'active';
  return { score, level };
}

/** A day's IBD activity: HBI for Crohn's (and unsure), SCCAI for UC. */
export function ibdDayScore(
  profile: Partial<HealthProfile> | undefined,
  day: HealthIbdDay | undefined,
  stats: BathroomStats,
): { score: number; level: ActivityLevel; kind: 'hbi' | 'uc'; any: boolean } {
  const any = !!day || stats.total > 0;
  if (profile?.ibdType === 'uc') return { ...sccai(stats, day), kind: 'uc', any };
  // The belly-lump item (a doctor's exam finding) isn't asked any more, so it counts as 0.
  const r = hbi({ ...day, mass: 0, liquidStools: day?.liquidStools ?? stats.liquid });
  return { score: r.score, level: r.level, kind: 'hbi', any };
}

/** A flare day: marked as flare / mild flare, or the score is mild or worse. */
export function isFlareDay(day: HealthIbdDay | undefined, level: ActivityLevel): 'flare' | 'mild' | null {
  if (day?.flare === 'flare' || level === 'moderate' || level === 'active' || level === 'severe') return 'flare';
  if (day?.flare === 'mild' || level === 'mild') return 'mild';
  return null;
}

// ---------------------------------------------------------------- medications

/** Doses planned for a date, with whether each was taken. */
export function dosesOn(meds: HealthMed[], taken: HealthMedTaken[], date: ISODate): { med: HealthMed; time: string; taken: HealthMedTaken | undefined }[] {
  const out: { med: HealthMed; time: string; taken: HealthMedTaken | undefined }[] = [];
  for (const m of meds) {
    if (m.deletedAt || !m.active || !medDueOn(m, date)) continue;
    for (const time of [...m.times].sort()) {
      out.push({ med: m, time, taken: taken.find((x) => !x.deletedAt && x.medId === m.id && x.date === date && x.time === time) });
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time) || a.med.name.localeCompare(b.med.name));
}

// ---------------------------------------------------------------- trends & food insights

/** IBD score for each date that has any IBD data. */
export function ibdScores(all: HealthItem[], profile: Partial<HealthProfile> | undefined, dates: ISODate[]): Map<ISODate, { score: number; level: ActivityLevel; flare: 'flare' | 'mild' | null }> {
  const log = healthOf(all, 'bathroom');
  const out = new Map<ISODate, { score: number; level: ActivityLevel; flare: 'flare' | 'mild' | null }>();
  for (const date of dates) {
    const day = forDate(all, 'ibdday', date);
    const r = ibdDayScore(profile, day, bathroomStats(log, date));
    if (r.any) out.set(date, { score: r.score, level: r.level, flare: isFlareDay(day, r.level) });
  }
  return out;
}

/** Common food tags (the person can add their own). */
export const FOOD_TAGS = ['dairy', 'gluten', 'spicy', 'fried', 'fatty', 'sugar', 'alcohol', 'caffeine', 'fiber', 'redmeat'] as const;

export interface FoodInsight {
  tag: string;
  withAvg: number;
  withoutAvg: number;
  withDays: number;
  worse: boolean;
}

/**
 * Simple counts, no statistics: for each food tag, the average IBD score on
 * days the food "counts" vs. days it doesn't (both need at least `minDays`).
 * A food counts for the day it was eaten AND the day after (owner, Dec 2026:
 * the gut often reacts later, so a next-day flare would otherwise look like
 * a good day for that food). Days count only with a score and food logged
 * that day or the day before. Differences of at least 1.5 points are
 * reported, biggest first.
 */
export function foodInsights(all: HealthItem[], profile: Partial<HealthProfile> | undefined, dates: ISODate[], minDays = 3): FoodInsight[] {
  const scores = ibdScores(all, profile, dates);
  const eaten = new Map<ISODate, Set<string>>();
  for (const f of healthOf(all, 'food')) {
    const set = eaten.get(f.date) ?? new Set<string>();
    f.tags.forEach((x) => set.add(x));
    eaten.set(f.date, set);
  }
  const tagsByDate = new Map<ISODate, Set<string>>();
  for (const d of scores.keys()) {
    const prev = fromDayNum(dayNum(d) - 1);
    if (!eaten.has(d) && !eaten.has(prev)) continue;
    tagsByDate.set(d, new Set([...(eaten.get(d) ?? []), ...(eaten.get(prev) ?? [])]));
  }
  const days = [...tagsByDate.keys()];
  const tags = new Set(days.flatMap((d) => [...tagsByDate.get(d)!]));
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const out: FoodInsight[] = [];
  for (const tag of tags) {
    const w = days.filter((d) => tagsByDate.get(d)!.has(tag)).map((d) => scores.get(d)!.score);
    const wo = days.filter((d) => !tagsByDate.get(d)!.has(tag)).map((d) => scores.get(d)!.score);
    if (w.length < minDays || wo.length < minDays) continue;
    const a = avg(w);
    const b = avg(wo);
    if (Math.abs(a - b) < 1.5) continue;
    out.push({ tag, withAvg: Math.round(a * 10) / 10, withoutAvg: Math.round(b * 10) / 10, withDays: w.length, worse: a > b });
  }
  return out.sort((x, y) => Math.abs(y.withAvg - y.withoutAvg) - Math.abs(x.withAvg - x.withoutAvg));
}

// ---------------------------------------------------------------- startup "Coming up" window

/**
 * Health in the startup window: only when Health is on for this computer,
 * and only today's medication doses still to take (generic "Medication",
 * label null, unless medicine names were turned on). No IBD items here.
 */
export function glanceDoses(snap: Pick<Snapshot, 'settings' | 'health'>, now: Date): { label: string | null; time: string }[] {
  if (!snap.settings.healthEnabled) return [];
  const all = snap.health ?? [];
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return dosesOn(healthOf(all, 'med'), healthOf(all, 'taken'), today)
    .filter((d) => !d.taken && d.time >= hhmm)
    .map((d) => ({ label: snap.settings.healthMedNames ? d.med.name : null, time: d.time }));
}

// ---------------------------------------------------------------- medication schedule

const dayNum = (d: ISODate) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000);
const fromDayNum = (n: number): ISODate => new Date(n * 86400000).toISOString().slice(0, 10);

/** Is this medicine due on `date`? (every N days / weeks / months from its start; default daily) */
export function medDueOn(m: Pick<HealthMed, 'every' | 'unit' | 'startDate'>, date: ISODate): boolean {
  const every = Math.max(1, m.every ?? 1);
  const unit = m.unit ?? 'day';
  if (unit === 'day' && every === 1) return true;
  const start = m.startDate ?? date;
  if (date < start) return false;
  if (unit === 'month') {
    const months = (+date.slice(0, 4) - +start.slice(0, 4)) * 12 + (+date.slice(5, 7) - +start.slice(5, 7));
    if (months % every) return false;
    // Same day of month (short months: last day).
    const last = new Date(+date.slice(0, 4), +date.slice(5, 7), 0).getDate();
    return +date.slice(8, 10) === Math.min(+start.slice(8, 10), last);
  }
  const step = every * (unit === 'week' ? 7 : 1);
  return (dayNum(date) - dayNum(start)) % step === 0;
}

/** The next date (from `from`, inclusive) this medicine is due, within ~2 years. */
export function nextMedDate(m: Pick<HealthMed, 'every' | 'unit' | 'startDate'>, from: ISODate): ISODate | null {
  const f = dayNum(from);
  for (let i = 0; i < 800; i++) {
    const d = fromDayNum(f + i);
    if (medDueOn(m, d)) return d;
  }
  return null;
}

// ---------------------------------------------------------------- sleep from bed / wake times

/** Hours between bed and wake time (over midnight), rounded to 0.25 h. */
export function sleepFromTimes(bed: string, wake: string): number | null {
  const m = (x: string) => (/^\d\d:\d\d$/.test(x) ? +x.slice(0, 2) * 60 + +x.slice(3) : null);
  const b = m(bed);
  const w = m(wake);
  if (b == null || w == null) return null;
  const mins = (w - b + 1440) % 1440;
  return mins === 0 ? null : Math.round((mins / 60) * 4) / 4;
}

export { dayNum, fromDayNum };

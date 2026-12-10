// Kitchen shared parts (owner, Nov 2026): the lazy recipe library, the one
// Kitchen record (taste, plan, pantry, per-recipe meals / notes / swaps),
// names in the app's language, dish pictures, small shared UI. Used by
// Kitchen.tsx (the tab + windows) and KitchenRecipe.tsx (recipe window, Cook mode).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { StringKey } from '../i18n/strings';
import { newMeta } from '../shared/db';
import { addDays, toISODate } from '../shared/dates';
import type { Ingredient } from '../data/ingredients';
import type { Cuisine, Recipe } from '../data/recipes';
import type { FoodsIL } from '../shared/food';
import { energyGoal, healthOf, latestWeight, macroGoals } from '../shared/health';
import { kitchenAmount, type Suggestion, type Taste } from '../shared/kitchen';
import { withProducts, type Product } from '../shared/products';
import { markOf } from '../shared/nutrition';
import type { HealthKitchen, HealthMyRecipe } from '../shared/types';
import { Icon } from './common';
import { loadFoodsIL } from './foodsData';
import { useHealth } from './healthUi';
import { useBloom } from './store';

// ---------------------------------------------------------------- data

export interface Lib {
  recipes: Recipe[];
  /** Ingredients with the numbers every dish uses: the brand product's label where it has products (yours or the default), else MoH. */
  ing: Map<string, Ingredient>;
  /** Ingredients with the plain MoH numbers. */
  baseIng: Map<string, Ingredient>;
  list: Ingredient[];
  db: FoodsIL;
  /** Brand products (src/data/products.ts) + the default one per ingredient. */
  products: Product[];
  defaults: Record<string, string>;
  brands: Record<string, { he: string; en: string }>;
  /** My brand per ingredient (the Kitchen record). */
  picks: Record<string, string>;
}
type BaseLib = Omit<Lib, 'ing' | 'picks'>;
let libP: Promise<BaseLib> | null = null;
/** Draws a dish / a brand product (set once the library is loaded; every recipe on screen comes from it). */
let picOf: ((r: Pick<Recipe, 'id' | 'art' | 'ing'>) => string) | null = null;
let prodPicOf: ((id: string) => string) | null = null;
const loadLib = () =>
  (libP ??= Promise.all([import('../data/recipes'), import('../data/ingredients'), loadFoodsIL(), import('../data/dishPics'), import('../data/products'), import('../data/productPics')]).then(
    ([r, i, db, p, pr, pp]) => {
      picOf = (x) => p.dishPic(x, i.INGREDIENT);
      prodPicOf = pp.productPic;
      return { recipes: r.RECIPES, baseIng: i.INGREDIENT, list: i.INGREDIENTS, db, products: pr.PRODUCTS, defaults: pr.DEFAULT_PRODUCT, brands: pr.BRANDS };
    },
  ));
/**
 * Recipes + ingredients + the MoH food list (loaded once, when first needed;
 * `on` = false waits). The ingredient numbers follow my brand picks, so every
 * dish total, idea card, plan and logged meal uses the same product label.
 */
export function useLib(on = true) {
  const [base, setBase] = useState<BaseLib | null>(null);
  const { k } = useKitchen();
  useEffect(() => {
    if (on) void loadLib().then(setBase);
  }, [on]);
  const picksKey = JSON.stringify(k.brand ?? {});
  return useMemo((): Lib | null => {
    if (!base) return null;
    const picks = JSON.parse(picksKey) as Record<string, string>;
    return { ...base, picks, ing: withProducts(base.baseIng, base.products, base.defaults, picks) };
  }, [base, picksKey]);
}

export type KitchenState = Omit<HealthKitchen, keyof import('../shared/types').SyncMeta | 'kind'>;
export const DEFAULT_K: KitchenState = {
  cuisines: [],
  spice: 1,
  never: [],
  allergies: [],
  rated: {},
  maxTime: null,
  level: null,
  batch: false,
  batchMeals: 4,
  plan: {},
  have: [],
  out: [],
  setup: false,
};

/** The taste profile for the suggestion engine. "Up to 20 min" from before = 25 ("Quick" is 25 min everywhere). */
export function tasteOf(k: KitchenState): Taste {
  return {
    cuisines: k.cuisines as Cuisine[],
    spice: k.spice,
    spices: k.spices ?? [],
    never: k.never,
    allergies: k.allergies,
    rated: k.rated,
    maxTime: k.maxTime === 20 ? 25 : k.maxTime,
    level: k.level,
    meatWaitH: k.meatWaitH ?? null,
    dairyWaitMin: k.dairyWaitMin ?? null,
  };
}

/** The one Kitchen record (newest wins) and a saver. */
export function useKitchen() {
  const { save } = useBloom();
  const { all } = useHealth();
  const rec = useMemo(() => healthOf(all, 'kitchen').sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null, [all]);
  const k: KitchenState = { ...DEFAULT_K, ...(rec ?? {}) };
  const latest = useRef(rec);
  latest.current = rec;
  const update = (patch: Partial<KitchenState>) => {
    const base: HealthKitchen = latest.current ?? { ...newMeta(), visibility: 'private', kind: 'kitchen', ...DEFAULT_K };
    const next = { ...base, ...patch, visibility: 'private' as const };
    latest.current = next;
    save('health', next);
  };
  return { k, update };
}

export const myToRecipe = (m: HealthMyRecipe): Recipe => ({
  id: `my:${m.id}`,
  he: m.name,
  en: m.name,
  meal: m.meal.length ? m.meal : ['lunch', 'dinner'],
  cuisine: 'home',
  method: 'pan',
  time: m.time,
  level: m.level,
  servings: Math.max(1, m.servings),
  art: 'plate',
  ing: m.ing,
  steps: m.steps.filter((x) => x.trim()).map((x) => ({ he: x, en: x })),
  tags: ['mine'],
});

export const hhmm = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
export const nowTime = () => hhmm(Date.now());

/** What the suggestion engine needs from the Health records. */
export function useDay() {
  const { all, profile, ibd } = useHealth();
  const today = toISODate(new Date());
  return useMemo(() => {
    const foods = healthOf(all, 'food');
    const yest = toISODate(addDays(new Date(), -1));
    const week = toISODate(addDays(new Date(), -7));
    const todays = foods.filter((f) => f.date === today);
    const sum = (k: 'kcal' | 'protein' | 'fiber') => todays.reduce((a, f) => a + (f[k] ?? 0), 0);
    const recent = foods
      .filter((f) => f.productId?.startsWith('kitchen:') && f.date >= week)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
      .map((f) => f.productId!.slice(8));
    const w = latestWeight(all, today);
    const g = energyGoal(profile, w, { ibd });
    const m = g ? macroGoals(g) : null;
    return {
      today: { kcal: sum('kcal'), protein: sum('protein'), fiber: sum('fiber'), foods: todays },
      yesterday: foods.filter((f) => f.date === yest),
      recent,
      goals: m ? { kcal: m.kcal, protein: m.protein, fiber: m.fiber } : null,
      weightKg: w,
    };
  }, [all, profile, ibd, today]);
}

export function useNames() {
  const { settings } = useBloom();
  const he = settings.language === 'he';
  return {
    he,
    rn: (r: Pick<Recipe, 'he' | 'en'>) => (he ? r.he : r.en),
    iname: (i: Ingredient | undefined, id: string) => (i ? (he ? i.he : i.en) : id),
  };
}

// The sticker edge + soft shadow: the same filter as #bloom-sticker (Stickers.tsx),
// inside each picture because a picture is shown as an image.
const STICKER_EDGE =
  '<filter id="s" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="grow"/><feFlood flood-color="#fffdf9"/><feComposite in2="grow" operator="in" result="border"/><feGaussianBlur in="grow" stdDeviation="1.6" result="blur"/><feOffset in="blur" dx="0" dy="1.6" result="off"/><feFlood flood-color="#6b4f43" flood-opacity="0.28"/><feComposite in2="off" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="border"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
const picUrls = new Map<string, string>();
function dishUrl(r: Pick<Recipe, 'id' | 'art' | 'ing'>): string {
  const own = r.id.startsWith('my:');
  const hit = own ? undefined : picUrls.get(r.id);
  if (hit) return hit;
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 132 102"><defs>${STICKER_EDGE}</defs><g filter="url(#s)">${picOf?.(r) ?? ''}</g></svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(doc)}`;
  if (!own && picOf) picUrls.set(r.id, url);
  return url;
}

// Lists (Recipes tiles, search rows) make a picture only when it comes near the
// screen: 200 pictures at once took ~1 s more to open on a slow phone.
const nearRoots = new WeakMap<Element, IntersectionObserver>();
let nearPage: IntersectionObserver | null = null;
const onNear = new WeakMap<Element, () => void>();
function whenNear(el: Element, show: () => void): () => void {
  const root = el.closest('.modal-body');
  let io = root ? nearRoots.get(root) : nearPage;
  if (!io) {
    io = new IntersectionObserver(
      (list, obs) => {
        for (const e of list)
          if (e.isIntersecting) {
            obs.unobserve(e.target);
            onNear.get(e.target)?.();
          }
      },
      { root, rootMargin: '500px 0px' },
    );
    if (root) nearRoots.set(root, io);
    else nearPage = io;
  }
  onNear.set(el, show);
  io.observe(el);
  // The rest are made a few at a time while the phone is idle (top to bottom),
  // so scrolling later finds them ready.
  const job = { show, dead: false };
  idleJobs.push(job);
  warmSoon();
  const obs = io;
  return () => {
    job.dead = true;
    obs.unobserve(el);
  };
}
const idleJobs: { show: () => void; dead: boolean }[] = [];
let warming = false;
function warmSoon() {
  if (warming) return;
  warming = true;
  const later = (fn: () => void) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 60));
  const step = () => {
    let n = 0;
    while (idleJobs.length && n < 4) {
      const job = idleJobs.shift()!;
      if (job.dead) continue;
      job.show();
      n++;
    }
    if (idleJobs.length) later(step);
    else warming = false;
  };
  later(step);
}

/** The drawn picture of a dish (owner, Dec 2026: one per recipe, dishPics.ts;
 *  own recipes get one built from their ingredients). `size` = height; 4:3 + the sticker edge.
 *  Shown as an image: drawn once, so the 200 tiles of Recipes scroll smoothly on a phone.
 *  `lazy` (long lists): made when it comes near the screen. */
export function DishArt({ recipe, size, lazy = false }: { recipe: Pick<Recipe, 'id' | 'art' | 'ing'>; size: number; lazy?: boolean }) {
  const [near, setNear] = useState(!lazy || typeof IntersectionObserver === 'undefined');
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => (near || !box.current ? undefined : whenNear(box.current, () => setNear(true))), [near]);
  const url = useMemo(() => (near ? dishUrl(recipe) : ''), [near, recipe]);
  const w = Math.round((size * 132) / 102);
  if (!url) return <span ref={box} className="dish-art dish-art-wait" style={{ width: w, height: size }} aria-hidden="true" />;
  return <img className="dish-art" src={url} width={w} height={size} alt="" aria-hidden="true" draggable={false} />;
}

const prodUrls = new Map<string, string>();
function productUrl(id: string): string {
  const hit = prodUrls.get(id);
  if (hit) return hit;
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 144 144"><defs>${STICKER_EDGE}</defs><g filter="url(#s)">${prodPicOf?.(id) ?? ''}</g></svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(doc)}`;
  if (prodPicOf) prodUrls.set(id, url);
  return url;
}

/** A brand product's drawing (src/data/productPics.ts, redrawn from the real pack), square, with the sticker edge. */
export function ProductArt({ id, size }: { id: string; size: number }) {
  const url = useMemo(() => productUrl(id), [id]);
  return <img className="prod-art" src={url} width={size} height={size} alt="" aria-hidden="true" draggable={false} />;
}

export const CUISINES: Cuisine[] = ['israeli', 'middle-eastern', 'north-african', 'mediterranean', 'italian', 'asian', 'mexican', 'home'];

export function MarkDot({ grade }: { grade: Suggestion['grade'] }) {
  const { t } = useBloom();
  const m = markOf(grade);
  if (!m) return null;
  return <span className={`hl-dot ${m}`} role="img" aria-label={t(m === 'healthy' ? 'hlMarkHealthy' : 'hlMarkLess')} title={t(m === 'healthy' ? 'hlMarkHealthy' : 'hlMarkLess')} />;
}

export function swapText(t: ReturnType<typeof useBloom>['t'], swapped: [string, string | null][], ing: Map<string, Ingredient>, locale: string) {
  const he = locale.startsWith('he');
  const nm = (id: string) => (ing.get(id) ? (he ? ing.get(id)!.he : ing.get(id)!.en) : id);
  return swapped.map(([a, b]) => (b ? t('ktSwapped', { a: nm(a), b: nm(b) }) : t('ktLeftOut', { a: nm(a) }))).join(' · ');
}

export function NutGrid({ n, sugars }: { n: { kcal: number; protein: number; carbs: number; fat: number; fiber: number; sugars: number }; sugars?: boolean }) {
  const { t, locale } = useBloom();
  const f = (v: number) => Math.round(v).toLocaleString(locale);
  const cells: [number, StringKey][] = [
    [n.kcal, 'ktKcalShort'],
    [n.protein, 'ktProteinShort'],
    [n.carbs, 'ktCarbsShort'],
    ...(sugars ? ([[n.sugars, 'ktSugarsShort']] as [number, StringKey][]) : []),
    [n.fat, 'ktFatShort'],
    [n.fiber, 'ktFiberShort'],
  ];
  return (
    <div className={`kt-nut ${sugars ? 'six' : ''}`} aria-label={t('ktPerServing')}>
      {cells.map(([v, k]) => (
        <span key={k}>
          <b>{f(v)}</b>
          {t(k)}
        </span>
      ))}
    </div>
  );
}

export const dayName = (t: ReturnType<typeof useBloom>['t'], d: string, locale: string) =>
  d === toISODate(new Date()) ? t('today') : d === toISODate(addDays(new Date(), 1)) ? t('ktTomorrow') : new Date(`${d}T12:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short' });

/** "2 × egg · 110 g", "1½ tbsp", "300 g". `buy` (shopping list): whole pieces, rounded up (no ½ potato in a shop). */
export function amountLabel(t: ReturnType<typeof useBloom>['t'], i: Ingredient | undefined, g: number, locale: string, buy = false) {
  const a = kitchenAmount(i, g);
  if (buy && a.unit === 'piece') a.n = Math.ceil(a.n);
  const num = (x: number) => {
    const whole = Math.floor(x);
    const frac = x - whole;
    const f = frac === 0.25 ? '¼' : frac === 0.5 ? '½' : frac === 0.75 ? '¾' : frac ? String(Math.round(frac * 100) / 100).slice(1) : '';
    return `${whole || !f ? whole.toLocaleString(locale) : ''}${f}`;
  };
  if (a.unit === 'piece') {
    const word = locale.startsWith('he') ? i?.pieceHe : i?.pieceEn;
    return `${num(a.n)} × ${word ?? ''} · ${t('hlGrams', { n: a.grams })}`;
  }
  if (a.unit === 'tsp' || a.unit === 'tbsp') return `${num(a.n)} ${t(a.unit === 'tsp' ? 'ktTsp' : 'ktTbsp')}`;
  if (a.unit === 'ml') return t('hlMl', { n: a.n.toLocaleString(locale) });
  return t('hlGrams', { n: a.n.toLocaleString(locale) });
}

export const readPref = (key: string, fallback: string) => {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
};
export const writePref = (key: string, v: string) => {
  try {
    localStorage.setItem(key, v);
  } catch {
    /* per device, optional */
  }
};

/**
 * A small panel that floats next to the button that opened it (ⓘ, ⋯, Plan,
 * I ate it), drawn at the app's root so a scrolling list or the window's
 * edge never cuts it. Below the button when there's room, else above; lined
 * up with the button's end side and kept on screen; follows the button while
 * the list scrolls. Closes on a tap outside and on Escape (only the panel,
 * not the window under it).
 */
export function FloatPanel({ anchor, onClose, children, className, label }: { anchor: HTMLElement; onClose: () => void; children: ReactNode; className?: string; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    let raf = 0;
    let last = '';
    const place = () => {
      const el = box.current;
      if (!el) return;
      if (!anchor.isConnected) return close.current();
      const r = anchor.getBoundingClientRect();
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rtl = document.documentElement.dir === 'rtl';
      // Line up with the button's end (back over its row); a button at the
      // start of a row (the window's bottom bar) lines up with its start
      // instead, so the panel stays inside the window when it can.
      const m = anchor.closest('.modal')?.getBoundingClientRect();
      const lo = Math.max(8, m ? m.left + 8 : 8);
      const hi = Math.min(vw - 8, m ? m.right - 8 : vw - 8);
      const fits = (x: number) => x >= lo && x + w <= hi;
      const endA = rtl ? r.left : r.right - w;
      const startA = rtl ? r.right - w : r.left;
      const left = fits(endA) ? endA : fits(startA) ? startA : hi - lo >= w ? Math.min(Math.max(lo, endA), hi - w) : Math.min(Math.max(8, endA), vw - w - 8);
      const fitsBelow = r.bottom + 6 + h <= vh - 8;
      const top = fitsBelow || r.top - h - 6 < 8 ? Math.min(r.bottom + 6, vh - h - 8) : r.top - h - 6;
      const pos = `${Math.round(left)},${Math.round(Math.max(8, top))}`;
      if (pos !== last) {
        last = pos;
        el.style.left = `${Math.round(left)}px`;
        el.style.top = `${Math.round(Math.max(8, top))}px`;
      }
      raf = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(raf);
  }, [anchor]);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const el = e.target as Node;
      if (box.current?.contains(el) || anchor.contains(el)) return;
      close.current();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close.current();
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [anchor]);
  const host = document.querySelector('.app') ?? document.body;
  return createPortal(
    <div ref={box} className={`kt-float ${className ?? ''}`} role="dialog" aria-label={label} style={{ left: -9999, top: -9999 }}>
      {children}
    </div>,
    host,
  );
}

/** − n + in a small pill (Meals in the recipe window). */
export function Stepper({ value, onChange, min = 1, max = 20, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  const { t } = useBloom();
  return (
    <span className="kt-stepper" role="group" aria-label={label}>
      <button type="button" aria-label={t('ktLess', { x: label })} title={t('ktLess', { x: label })} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Icon name="minus" size={14} />
      </button>
      <b aria-live="polite">{value.toLocaleString()}</b>
      <button type="button" aria-label={t('ktMore', { x: label })} title={t('ktMore', { x: label })} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        <Icon name="plus" size={14} />
      </button>
    </span>
  );
}

/** "½ meal", "1 meal", "1½ meals", "3 meals" (Hebrew: חצי ארוחה, ארוחה אחת, ארוחה וחצי, 3 ארוחות). */
export function mealsText(t: ReturnType<typeof useBloom>['t'], n: number, locale: string) {
  if (n === 0.5) return t('ktPortionHalf');
  if (n === 1) return t('ktPortion1');
  if (n === 1.5) return t('ktPortion15');
  return t('ktPortionN', { n: n.toLocaleString(locale) });
}

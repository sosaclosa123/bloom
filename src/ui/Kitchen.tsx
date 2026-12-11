// Kitchen (owner, Nov 2026): meal ideas picked by rules from Bloom's own
// recipe database (no AI). Main page (owner, Dec 2026, demo F): pick the meals
// (Breakfast / Lunch / Dinner, remembered on this device) -> one idea card per
// picked meal still ahead today (tomorrow's once today's are done), each with
// ‹ Back / Other › and ⓘ why, the ideas' total vs. what's left of the day, and
// four small buttons: Recipes (search, craving, my fridge), Plan, Shopping,
// Taste, each opening its own window.
// Logic: src/shared/kitchen.ts (tested). Data: src/data/recipes.ts +
// ingredients.ts (lazy chunks, with the MoH food database).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { translate, type StringKey } from '../i18n/strings';
import { markParts, phraseRank, searchWords, whyMatched, whyRank, type SearchField, type SearchWhy } from '../shared/recipeSearch';
import { productFor, productName, productsOf } from '../shared/products';
import { addDays, toISODate } from '../shared/dates';
import type { Ingredient } from '../data/ingredients';
import type { Recipe } from '../data/recipes';
import { healthOf } from '../shared/health';
import {
  ALLERGIES,
  avoidOf,
  cookedDays,
  DAIRY_WAITS_MIN,
  DAY_MEALS,
  dayPlan,
  freshShopFor,
  isStaple,
  kosherClock,
  kosherOf,
  kosherPairOK,
  mainProtein,
  mealsEaten,
  mealsOf,
  MEAT_WAITS_H,
  missingCount,
  myVersion,
  pickIdea,
  planWeek,
  recipeNutrition,
  shopDishes,
  shoppingNeeds,
  spiceOf,
  suggest,
  tasteOK,
  withMySwaps,
  type CardDish,
  type DayMeal,
  type Suggestion,
  type Why,
} from '../shared/kitchen';
import { Button, Icon, IconButton, Modal, Segmented } from './common';
import { Tip, useHealth } from './healthUi';
import { IngArt } from './ingArt';
import { amountLabel, CUISINES, dayName, DishArt, FloatPanel, hhmm, type KitchenState, type Lib, MarkDot, mealsText, myToRecipe, readPref, swapText, tasteOf, useDay, useKitchen, useLib, useNames, writePref } from './kitchenCore';
import { IngredientSearch, MyRecipeEditor, RecipeView } from './KitchenRecipe';
import { StickerArt } from './Stickers';
import { useBloom } from './store';


const CRAVES = ['schnitzel', 'shawarma', 'burger', 'pizza', 'pasta', 'fries', 'falafel', 'sabich', 'sweet', 'chocolate'] as const;

// ---------------------------------------------------------------- the Kitchen tab

const MEALS_KEY = 'bloom-kt-meals';
const IDEAS_KEY = 'bloom-kt-ideas';
/** Ideas each meal card has shown on this device for one day (Back / Other go through them). */
type IdeaState = { d: string; hist: Partial<Record<DayMeal, string[]>>; pos: Partial<Record<DayMeal, number>> };

function readMeals(): DayMeal[] {
  const v = readPref(MEALS_KEY, '').split(',');
  const m = DAY_MEALS.filter((x) => v.includes(x));
  return m.length ? m : [...DAY_MEALS];
}

/** The idea on each card is remembered on this device for the day (same ideas after switching tabs). */
function loadIdeas(d: string): IdeaState {
  try {
    const s = JSON.parse(readPref(IDEAS_KEY, '{}')) as { d?: string; m?: Partial<Record<DayMeal, unknown>> };
    if (s.d === d && s.m) {
      const out: IdeaState = { d, hist: {}, pos: {} };
      for (const m of DAY_MEALS) {
        const id = s.m[m];
        if (typeof id === 'string') {
          out.hist[m] = [id];
          out.pos[m] = 0;
        }
      }
      return out;
    }
  } catch {
    /* per device, optional */
  }
  return { d, hist: {}, pos: {} };
}

export function KitchenTab() {
  const { t, locale } = useBloom();
  const lib = useLib();
  const { k } = useKitchen();
  const { all } = useHealth();
  const day = useDay();
  const { rn } = useNames();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(i);
  }, []);
  const [win, setWin] = useState<null | 'recipes' | 'plan' | 'shop' | 'taste'>(null);
  const [view, setView] = useState<Recipe | null>(null);
  const [why, setWhy] = useState<{ meal: DayMeal; el: HTMLElement } | null>(null);
  // Which meals get an idea (owner, demo F: only the picked ones show), remembered on this device.
  const [picked, setPicked] = useState<DayMeal[]>(readMeals);
  const mine = useMemo(() => healthOf(all, 'myrecipe').map(myToRecipe), [all]);
  const recipes = useMemo(() => (lib ? [...lib.recipes, ...mine] : []), [lib, mine]);
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  // Suggestions use my own swaps (recipe window ⋯ > Swap for…); never / allergy swaps are done by suggest().
  const swapsKey = JSON.stringify(k.swapIn ?? {});
  const mySwapped = useMemo(() => (lib ? recipes.map((r) => withMySwaps(r, k.swapIn?.[r.id], lib.ing)) : []), [lib, recipes, swapsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const openSug = (x: { recipe: Recipe }) => setView(byId.get(x.recipe.id) ?? x.recipe);
  const taste = tasteOf(k);
  const tasteKey = JSON.stringify(taste);
  const eaten = useMemo(() => mealsEaten(day.today.foods), [day]);
  const plan = useMemo(() => dayPlan(now, picked, eaten), [now, picked, eaten]);
  const dateKey = toISODate(plan.tomorrow ? addDays(now, 1) : now);
  const nothing = { kcal: 0, protein: 0, fiber: 0, foods: [] };
  // One list per meal card: sized by its part of what's left of the day, meat / dairy waits at its own time.
  const lists = useMemo(
    () =>
      lib
        ? plan.meals.map((pm) =>
            suggest({
              recipes: mySwapped,
              ing: lib.ing,
              db: lib.db,
              now: pm.at,
              today: plan.tomorrow ? nothing : day.today,
              yesterday: plan.tomorrow ? day.today.foods : day.yesterday,
              recentRecipes: day.recent,
              goals: day.goals,
              weightKg: day.weightKg,
              taste,
              slot: pm.meal,
              share: pm.share,
              startAt: now,
            }),
          )
        : [],
    [lib, mySwapped, plan, day, tasteKey], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const [ideasRaw, setIdeas] = useState<IdeaState>(() => loadIdeas(dateKey));
  const ideas = ideasRaw.d === dateKey ? ideasRaw : loadIdeas(dateKey);
  const dishOf = (s: Suggestion, at: Date): CardDish => ({ id: s.recipe.id, kosher: s.kosher, at, main: lib ? mainProtein(s.recipe, lib.ing) : 'none' });
  // The idea on each card: the one it shows (if still possible), else a new one that fits the other cards.
  const cards = useMemo(() => {
    if (!lib) return [];
    const kept = plan.meals.map((pm, i) => {
      const id = ideas.hist[pm.meal]?.[ideas.pos[pm.meal] ?? 0];
      return (id && lists[i].find((s) => s.recipe.id === id)) || null;
    });
    const cur = [...kept];
    plan.meals.forEach((pm, i) => {
      if (cur[i]) return;
      const others = cur.flatMap((s, j) => (s && j !== i ? [dishOf(s, plan.meals[j].at)] : []));
      cur[i] = pickIdea(lists[i], new Set(ideas.hist[pm.meal] ?? []), pm.at, others, lib.ing, taste) ?? pickIdea(lists[i], new Set(), pm.at, others, lib.ing, taste);
    });
    return plan.meals.map((pm, i) => ({ pm, list: lists[i], cur: cur[i], kept: !!kept[i] }));
  }, [lib, lists, plan, ideas, tasteKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // New ideas become part of the card's history (so other cards changing never changes this one).
  useEffect(() => {
    const add = cards.filter((c) => c.cur && !c.kept);
    if (!add.length) return;
    setIdeas((prev) => {
      const b = prev.d === dateKey ? prev : loadIdeas(dateKey);
      const hist = { ...b.hist };
      const pos = { ...b.pos };
      for (const c of add) {
        const id = c.cur!.recipe.id;
        const ok = new Set(c.list.map((s) => s.recipe.id));
        const h = [...(hist[c.pm.meal] ?? []).filter((x) => ok.has(x) && x !== id), id];
        hist[c.pm.meal] = h;
        pos[c.pm.meal] = h.length - 1;
      }
      return { d: dateKey, hist, pos };
    });
  }, [cards, dateKey]);
  useEffect(() => {
    if (ideasRaw.d !== dateKey) return;
    const m: Partial<Record<DayMeal, string>> = {};
    for (const meal of DAY_MEALS) {
      const id = ideasRaw.hist[meal]?.[ideasRaw.pos[meal] ?? 0];
      if (id) m[meal] = id;
    }
    writePref(IDEAS_KEY, JSON.stringify({ d: dateKey, m }));
  }, [ideasRaw, dateKey]);
  const othersOf = (i: number) => cards.flatMap((c, j) => (c.cur && j !== i ? [dishOf(c.cur, c.pm.at)] : []));
  /** Can card i show this dish next to the other cards (not the same dish, meat / dairy waits)? */
  const fitsCard = (i: number, id: string, others = othersOf(i)) => {
    const s = cards[i].list.find((x) => x.recipe.id === id);
    return !!s && others.every((o) => o.id !== id && kosherPairOK({ kosher: s.kosher, at: cards[i].pm.at }, o, taste));
  };
  const go = (meal: DayMeal, p: number, h?: string[]) =>
    setIdeas((prev) => {
      const b = prev.d === dateKey ? prev : loadIdeas(dateKey);
      return { d: dateKey, hist: h ? { ...b.hist, [meal]: h } : b.hist, pos: { ...b.pos, [meal]: p } };
    });
  const backIdx = (i: number) => {
    const m = cards[i].pm.meal;
    const h = ideas.hist[m] ?? [];
    const others = othersOf(i);
    for (let j = (ideas.pos[m] ?? 0) - 1; j >= 0; j--) if (fitsCard(i, h[j], others)) return j;
    return -1;
  };
  /** Other ›: forward through ideas this card already showed, then the best new one (wraps around). */
  const other = (i: number) => {
    const c = cards[i];
    if (!lib || !c.cur) return;
    const m = c.pm.meal;
    const h = ideas.hist[m] ?? [];
    const others = othersOf(i);
    for (let j = (ideas.pos[m] ?? 0) + 1; j < h.length; j++) if (fitsCard(i, h[j], others)) return go(m, j);
    const next = pickIdea(c.list, new Set(h), c.pm.at, others, lib.ing, taste) ?? pickIdea(c.list, new Set([c.cur.recipe.id]), c.pm.at, others, lib.ing, taste);
    if (!next || next.recipe.id === c.cur.recipe.id) return;
    const at = h.indexOf(next.recipe.id);
    if (at >= 0) go(m, at);
    else go(m, h.length, [...h, next.recipe.id]);
  };
  const canOther = (i: number) => {
    const cur = cards[i].cur;
    const others = othersOf(i);
    return !!cur && cards[i].list.some((s) => s.recipe.id !== cur.recipe.id && fitsCard(i, s.recipe.id, others));
  };
  const toggle = (m: DayMeal) => {
    const on = picked.includes(m);
    if (on && picked.length === 1) return; // at least one meal
    const next = DAY_MEALS.filter((x) => (x === m ? !on : picked.includes(x)));
    setPicked(next);
    writePref(MEALS_KEY, next.join(','));
  };
  const label = (m: DayMeal) => (plan.tomorrow ? t('ktTomorrowMeal', { m: t(`ktMeal_${m}` as StringKey) }) : t(`ktMeal_${m}` as StringKey));
  const clock = kosherClock([...day.yesterday, ...day.today.foods], now, taste);
  const n = (v: number) => Math.round(v).toLocaleString(locale);
  const shown = cards.flatMap((c) => (c.cur ? [c.cur] : []));
  const tot = shown.reduce((a, s) => ({ kcal: a.kcal + s.serving.kcal, protein: a.protein + s.serving.protein }), { kcal: 0, protein: 0 });
  // Compared with what's left of today (eaten so far counted), or tomorrow's whole goal.
  const left = day.goals ? (plan.tomorrow ? day.goals.kcal : day.goals.kcal - day.today.kcal) : null;
  const whyCard = why ? cards.find((c) => c.pm.meal === why.meal && c.cur) : null;

  if (!lib) return <div className="wallet-body kt"><p className="muted kt-loading">{t('ktLoading')}</p></div>;

  return (
    <div className="wallet-body kt">
      <div className="kt-center">
        {!k.setup && (
          <button type="button" className="kt-setup" onClick={() => setWin('taste')}>
            <StickerArt kind="idea" size={22} /> {t('ktSetupAsk')}
          </button>
        )}
        <div className="kt-meal-pick" role="group" aria-label={t('ktIdeasFor')}>
          {DAY_MEALS.map((m) => {
            const on = picked.includes(m);
            return (
              <button type="button" key={m} className={`kt-chip ${on ? 'on' : ''}`} aria-pressed={on} data-meal={m} onClick={() => toggle(m)}>
                {on && <Icon name="check" size={13} />}
                {t(`ktMealChip_${m}` as StringKey)}
              </button>
            );
          })}
        </div>
        <div className="kt-ideas">
          {cards.map((c, i) => (
            <div key={c.pm.meal} className="card kt-meal" data-meal={c.pm.meal}>
              {c.cur ? (
                <>
                  <button type="button" className="kt-meal-art" tabIndex={-1} aria-hidden="true" onClick={() => openSug(c.cur!)}>
                    <DishArt recipe={c.cur.recipe} size={60} />
                  </button>
                  <div className="kt-meal-text">
                    <p className="kt-meal-label">
                      <span>{label(c.pm.meal)}</span>
                      <button
                        type="button"
                        className="kt-why"
                        aria-label={t('ktWhy')}
                        title={t('ktWhy')}
                        aria-expanded={why?.meal === c.pm.meal}
                        onClick={(e) => {
                          const el = e.currentTarget;
                          setWhy((w) => (w?.meal === c.pm.meal ? null : { meal: c.pm.meal, el }));
                        }}
                      >
                        i
                      </button>
                    </p>
                    <button type="button" className="kt-meal-name" onClick={() => openSug(c.cur!)}>
                      {rn(c.cur.recipe)}
                    </button>
                    <p className="kt-meal-meta">
                      {t('ktMin', { n: c.cur.recipe.time })} · {t('hlKcal', { n: n(c.cur.serving.kcal) })} · {t('ktProtein', { n: n(c.cur.serving.protein) })}
                      <MarkDot grade={c.cur.grade} />
                    </p>
                  </div>
                  <div className="kt-meal-nav">
                    <IconButton icon="chevronLeft" label={t('ktBack')} className="kt-back" disabled={backIdx(i) < 0} onClick={() => go(c.pm.meal, backIdx(i))} />
                    <IconButton icon="chevronRight" label={t('ktOther')} className="kt-other" disabled={!canOther(i)} onClick={() => other(i)} />
                  </div>
                </>
              ) : (
                <div className="kt-meal-empty">
                  <p className="kt-meal-label">{label(c.pm.meal)}</p>
                  <p className="muted small">{t('ktNothing')}</p>
                  <TasteChips />
                  <Button size="sm" variant="ghost" onClick={() => setWin('taste')}>
                    {t('ktTaste')}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
        {shown.length >= 2 && (
          <p className="kt-total">
            <span>
              {t('ktTogether')}{' '}
              <b>
                {t('hlKcal', { n: n(tot.kcal) })} · {t('ktProtein', { n: n(tot.protein) })}
              </b>
            </span>
            {left != null && (
              <span className={`kt-total-fit ${tot.kcal <= left ? 'ok' : 'over'}`}>
                {tot.kcal <= left
                  ? t(plan.tomorrow ? 'ktFitsGoal' : 'ktFitsLeft')
                  : t(plan.tomorrow ? 'ktOverGoal' : 'ktOverLeft', { n: n(tot.kcal - left) })}
              </span>
            )}
          </p>
        )}
        {(clock.noDairyUntil || clock.noMeatUntil) && (
          <p className="kt-kosher">
            <Icon name="clock" size={13} /> {clock.noDairyUntil ? t('ktDairyFrom', { t: hhmm(clock.noDairyUntil) }) : t('ktMeatFrom', { t: hhmm(clock.noMeatUntil!) })}
          </p>
        )}
        <nav className="kt-tools" aria-label={t('ktKitchen')}>
          {(
            [
              ['recipes', 'cooking', 'ktRecipes'],
              ['plan', 'calendar', 'ktPlan'],
              ['shop', 'groceries', 'ktShopping'],
              ['taste', 'flowers', 'ktTaste'],
            ] as const
          ).map(([id, st, lbl]) => (
            <button type="button" key={id} onClick={() => setWin(id)}>
              {st === 'calendar' ? <Icon name="calendar" size={22} /> : <StickerArt kind={st} size={30} />}
              <span>{t(lbl)}</span>
            </button>
          ))}
        </nav>
      </div>

      {why && whyCard?.cur && (
        <FloatPanel anchor={why.el} onClose={() => setWhy(null)} className="kt-why-pop" label={t('ktWhy')}>
          <b>{t('ktWhy')}</b>
          <ul>
            {whyCard.cur.why.slice(0, 5).map((w) => (
              <li key={w}>{whyText(t, w, kosherClock(plan.tomorrow ? day.today.foods : [...day.yesterday, ...day.today.foods], whyCard.pm.at, taste))}</li>
            ))}
            {whyCard.cur.why.length === 0 && <li>{t('ktWhy_fits')}</li>}
          </ul>
          {whyCard.cur.swapped.length > 0 && <p className="muted small">{swapText(t, whyCard.cur.swapped, lib.ing, locale)}</p>}
        </FloatPanel>
      )}
      {win === 'taste' && <TasteWindow lib={lib} onClose={() => setWin(null)} />}
      {win === 'recipes' && <RecipesWindow lib={lib} recipes={recipes} onOpen={(r) => setView(r)} onClose={() => setWin(null)} />}
      {win === 'plan' && <PlanWindow lib={lib} recipes={recipes} onOpen={(r) => setView(r)} onClose={() => setWin(null)} />}
      {win === 'shop' && <ShoppingWindow lib={lib} recipes={recipes} onOpen={(r) => setView(r)} onClose={() => setWin(null)} />}
      {view && <RecipeView lib={lib} recipe={view} onClose={() => setView(null)} />}
    </div>
  );
}

function whyText(t: ReturnType<typeof useBloom>['t'], w: Why, clock: ReturnType<typeof kosherClock>) {
  if (w === 'noDairy' && clock.noDairyUntil) return t('ktWhy_noDairy', { t: hhmm(clock.noDairyUntil) });
  if (w === 'noMeat' && clock.noMeatUntil) return t('ktWhy_noMeat', { t: hhmm(clock.noMeatUntil) });
  return t(`ktWhy_${w}` as StringKey);
}

// ---------------------------------------------------------------- recipes list

function RecipeRow({ lib, r, onOpen, right }: { lib: Lib; r: Recipe; onOpen: () => void; right?: ReactNode }) {
  const { t, locale } = useBloom();
  const { rn } = useNames();
  const s = recipeNutrition(lib.db, r, lib.ing).serving;
  return (
    <div className="kt-row">
      <button type="button" className="kt-row-main" onClick={onOpen}>
        <DishArt recipe={r} size={40} lazy />
        <span>
          <b>{rn(r)}</b>
          <small>
            {t('ktMin', { n: r.time })} · {t('hlKcal', { n: Math.round(s.kcal).toLocaleString(locale) })} · {t('ktProtein', { n: Math.round(s.protein) })}
          </small>
        </span>
      </button>
      {right}
    </div>
  );
}

const CATS = ['israeli', 'soups', 'salads', 'chicken', 'meat', 'fish', 'veg', 'breakfast', 'snacks', 'sweet', 'quick', 'easy', 'liked', 'cooked', 'mine'] as const;
type Cat = (typeof CATS)[number];
/**
 * Several chips at once (owner, Dec 2026). Chips of one group widen the list,
 * different groups narrow it: "Chicken" + "Fish" = either one; "Soups" +
 * "Chicken" = chicken soups; "Breakfast" + "Sweet" = sweet breakfasts.
 */
const CAT_GROUP: Record<Cat, string> = {
  israeli: 'cuisine',
  soups: 'dish',
  salads: 'dish',
  snacks: 'dish',
  sweet: 'dish',
  chicken: 'protein',
  meat: 'protein',
  fish: 'protein',
  veg: 'protein',
  breakfast: 'meal',
  quick: 'quick',
  easy: 'easy',
  liked: 'me',
  cooked: 'me',
  mine: 'me',
};
const SORTS = ['az', 'quick', 'protein', 'light'] as const;
type SortKey = (typeof SORTS)[number];

function inCat(c: Cat, r: Recipe, lib: Lib, rated: Record<string, 1 | -1>, cooked: Set<string>) {
  const main = mainProtein(r, lib.ing);
  switch (c) {
    case 'israeli':
      return r.cuisine === 'israeli' || r.cuisine === 'middle-eastern' || r.cuisine === 'north-african';
    case 'soups':
      return !!r.tags?.includes('soup');
    case 'salads':
      return !!r.tags?.includes('salad');
    case 'chicken':
      return main === 'poultry';
    case 'meat':
      return main === 'meat';
    case 'fish':
      return r.ing.some(([id]) => lib.ing.get(id)?.group === 'fish');
    case 'veg':
      return kosherOf(r, lib.ing) !== 'meat' && !r.ing.some(([id]) => lib.ing.get(id)?.group === 'fish');
    case 'breakfast':
      return r.meal.includes('breakfast');
    case 'snacks':
      return r.meal.includes('snack') && !r.tags?.includes('sweet');
    case 'sweet':
      return !!r.tags?.includes('sweet');
    case 'quick':
      return r.time <= 25;
    case 'easy':
      return r.level === 1;
    case 'liked':
      return rated[r.id] === 1;
    case 'cooked':
      return cooked.has(r.id);
    case 'mine':
      return r.id.startsWith('my:');
  }
}

function inCats(sel: Cat[], r: Recipe, lib: Lib, rated: Record<string, 1 | -1>, cooked: Set<string>) {
  const groups = new Map<string, Cat[]>();
  for (const c of sel) groups.set(CAT_GROUP[c], [...(groups.get(CAT_GROUP[c]) ?? []), c]);
  return [...groups.values()].every((cs) => cs.some((c) => inCat(c, r, lib, rated, cooked)));
}

/** Picked categories, remembered on this device (the old single choice is kept). */
function readCats(): Cat[] {
  const raw = readPref('bloom-kt-cats', '') || readPref('bloom-kt-cat', '');
  return raw.split(',').filter((c): c is Cat => (CATS as readonly string[]).includes(c));
}

/** The chips on one line; ⌄ shows the rest (owner: "show more chips" arrow). */
function CatChips({ sel, onChange }: { sel: Cat[]; onChange: (s: Cat[]) => void }) {
  const { t } = useBloom();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const chips = [...el.querySelectorAll<HTMLElement>('[data-cat]')];
      const top = chips[0]?.offsetTop ?? 0;
      const h = chips.filter((c) => c.offsetTop > top + 4).map((c) => c.dataset.cat!);
      setHidden((old) => (old.join() === h.join() ? old : h));
      // A picked chip that would be out of sight: start open.
      if (first.current) {
        first.current = false;
        if (h.some((c) => (sel as string[]).includes(c))) setOpen(true);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const hiddenOn = hidden.some((c) => (sel as string[]).includes(c));
  const toggle = (c: Cat) => onChange(sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c]);
  return (
    <div className={`kt-cats-wrap ${open ? 'open' : ''}`}>
      <div ref={box} className="kt-cats" role="group" aria-label={t('ktCategory')}>
        <button type="button" data-cat="all" aria-pressed={sel.length === 0} className={`kt-chip ${sel.length === 0 ? 'on' : ''}`} onClick={() => onChange([])}>
          {t('ktCat_all')}
        </button>
        {CATS.map((c) => (
          <button
            type="button"
            key={c}
            data-cat={c}
            aria-pressed={sel.includes(c)}
            className={`kt-chip ${sel.includes(c) ? 'on' : ''} ${!open && hidden.includes(c) ? 'kt-chip-hide' : ''}`}
            onClick={() => toggle(c)}
          >
            {t(`ktCat_${c}` as StringKey)}
          </button>
        ))}
      </div>
      {(hidden.length > 0 || open) && (
        <button
          type="button"
          className={`kt-more-chips ${hiddenOn && !open ? 'on' : ''}`}
          aria-expanded={open}
          aria-label={open ? t('ktLessChips') : t('ktMoreChips', { n: hidden.length })}
          title={open ? t('ktLessChips') : t('ktMoreChips', { n: hidden.length })}
          onClick={() => setOpen(!open)}
        >
          {!open && <span>+{hidden.length}</span>}
          <Icon name={open ? 'chevronUp' : 'chevronDown'} size={14} />
        </button>
      )}
    </div>
  );
}

/** Taste filters in use (Taste window), each removable here (owner: taste = a real filter). */
function TasteChips() {
  const { t } = useBloom();
  const { k, update } = useKitchen();
  const sp = k.spices ?? [];
  if (!k.cuisines.length && !sp.length) return null;
  const chip = (key: string, label: string, remove: () => void) => (
    <span key={key} className="kt-chip on">
      {label}
      <button type="button" aria-label={t('ktRemoveX', { x: label })} title={t('ktRemoveX', { x: label })} onClick={remove}>
        <Icon name="close" size={11} />
      </button>
    </span>
  );
  return (
    <div className="kt-taste-on">
      <span className="muted small">{t('ktYourTaste')}</span>
      {k.cuisines.map((c) => chip(c, t(`ktCu_${c}` as StringKey), () => update({ cuisines: k.cuisines.filter((x) => x !== c) })))}
      {sp.map((v) => chip(`s${v}`, t(`ktSpice_${v}` as StringKey), () => update({ spices: sp.filter((x) => x !== v) })))}
    </div>
  );
}

/** A recipe tile (owner chose "B · tiles, 3 per row"; 2 on the phone). */
function RecipeTile({ r, kcal, missing, liked, onOpen }: { r: Recipe; kcal: number; missing: number | null; liked: boolean; onOpen: () => void }) {
  const { t, locale } = useBloom();
  const { rn } = useNames();
  return (
    <button type="button" className="kt-tile" onClick={onOpen}>
      <span className="kt-tile-art" aria-hidden="true">
        <DishArt recipe={r} size={80} lazy />
      </span>
      <b className="kt-tile-name">{rn(r)}</b>
      <small>
        {t('ktMin', { n: r.time })} · {t('hlKcal', { n: Math.round(kcal).toLocaleString(locale) })}
      </small>
      {missing != null && (
        <span className={`kt-tile-miss ${missing ? '' : 'ok'}`} title={missing ? (missing === 1 ? t('ktMissing1') : t('ktMissingN', { n: missing })) : t('ktHaveAll')}>
          <Icon name={missing ? 'cart' : 'check'} size={11} />
          {missing ? <span aria-hidden="true">{missing}</span> : null}
          <span className="sr-only">{missing ? (missing === 1 ? t('ktMissing1') : t('ktMissingN', { n: missing })) : t('ktHaveAll')}</span>
        </span>
      )}
      {liked && (
        <span className="kt-tile-heart" title={t('ktCat_liked')}>
          <Icon name="heart" size={12} />
          <span className="sr-only">{t('ktCat_liked')}</span>
        </span>
      )}
    </button>
  );
}

/** Dish tags that have a name in the app (search + why it matched). */
const TAG_KEY: Record<string, StringKey> = { soup: 'ktCat_soups', salad: 'ktCat_salads', sweet: 'ktCat_sweet' };

/** Text with the searched words highlighted. */
function Marked({ text, words }: { text: string; words: string[] }) {
  return (
    <>
      {markParts(text, words).map((p, i) => (p.m ? <mark key={i}>{p.s}</mark> : <span key={i}>{p.s}</span>))}
    </>
  );
}

/** A search result: picture, name (matched words marked), time · kcal and why it showed up (owner, demo E). */
function FoundRow({ r, kcal, why, words, uses, onOpen }: { r: Recipe; kcal: number; why: SearchWhy; words: string[]; uses?: boolean; onOpen: () => void }) {
  const { t, locale } = useBloom();
  const { rn } = useNames();
  const parts: ReactNode[] = [];
  if (why.name) parts.push(<span key="n">{t('ktInName')}</span>);
  if (why.ing.length)
    parts.push(
      <span key="i">
        {t(uses ? 'prUses' : 'ktHas')}{' '}
        {why.ing.map((x, i) => (
          <span key={x}>
            {i > 0 && ', '}
            <Marked text={x} words={words} />
          </span>
        ))}
      </span>,
    );
  for (const x of why.tags) parts.push(<span key={`t${x}`}>{x}</span>);
  return (
    <button type="button" className="kt-found-row" onClick={onOpen}>
      <DishArt recipe={r} size={44} lazy />
      <span className="kt-found-text">
        <b>{why.name ? <Marked text={rn(r)} words={words} /> : rn(r)}</b>
        <small>
          {t('ktMin', { n: r.time })} · {t('hlKcal', { n: Math.round(kcal).toLocaleString(locale) })}
        </small>
        <span className="kt-why-pill">
          {parts.map((p, i) => (
            <span key={i}>
              {i > 0 && ' · '}
              {p}
            </span>
          ))}
        </span>
      </span>
    </button>
  );
}

function RecipesWindow({ lib, recipes, onOpen, onClose }: { lib: Lib; recipes: Recipe[]; onOpen: (r: Recipe) => void; onClose: () => void }) {
  const { t, locale } = useBloom();
  const { rn, iname } = useNames();
  const { k } = useKitchen();
  const { all } = useHealth();
  const day = useDay();
  const [q, setQ] = useState('');
  // Search by dish (default) or by product: "Products" = dishes that use a brand product (owner, demo E).
  const [by, setBy] = useState<'dishes' | 'products'>('dishes');
  // "I'm craving…" / "My fridge" (moved here from the main page, owner demo F):
  // dishes for now, best first (healthier take on the craving; fewest missing).
  const [crave, setCrave] = useState<string | null>(null);
  const [fridge, setFridge] = useState<string[] | null>(null);
  const [pick, setPick] = useState<null | 'crave' | 'fridge'>(null);
  const modeKey = JSON.stringify([crave, fridge]);
  const mode = useMemo(() => {
    if (!crave && !fridge) return null;
    const list = suggest({
      recipes: recipes.map((r) => withMySwaps(r, k.swapIn?.[r.id], lib.ing)),
      ing: lib.ing,
      db: lib.db,
      now: new Date(),
      today: day.today,
      yesterday: day.yesterday,
      recentRecipes: day.recent,
      goals: day.goals,
      weightKg: day.weightKg,
      taste: tasteOf(k),
      crave,
      fridge,
      anyMeal: true,
    });
    return new Map(list.map((x, i) => [x.recipe.id, { i, missing: x.missing?.length ?? null }]));
  }, [modeKey, recipes, lib, k, day]); // eslint-disable-line react-hooks/exhaustive-deps
  const modeLabel = crave ? t('ktCraving', { x: t(`ktCrave_${crave}` as StringKey) }) : t('ktFromFridge');
  const clock = mode ? kosherClock([...day.yesterday, ...day.today.foods], new Date(), tasteOf(k)) : null;
  // Categories (several at once) + sort menu; both remembered on this device.
  const [cats, setCats] = useState<Cat[]>(readCats);
  const [sort, setSort] = useState<SortKey>(() => readPref('bloom-kt-sort', 'az') as SortKey);
  const pickCats = (c: Cat[]) => (setCats(c), writePref('bloom-kt-cats', c.join(',')), writePref('bloom-kt-cat', ''));
  const pickSort = (v: SortKey) => (setSort(v), writePref('bloom-kt-sort', v));
  const [create, setCreate] = useState(false);
  // Search the whole recipe database: every word must match the name, an
  // ingredient, the kitchen (Italian…), meat / dairy / parve, the meal, the
  // spice, soup / salad / sweet, a craving, quick or easy - in either language.
  // Each result says why it showed up (owner, demo E).
  const words = searchWords(q);
  const fields = useMemo(() => {
    const other = locale.startsWith('he') ? 'en' : 'he';
    const both = (key: StringKey) => `${t(key)} ${translate(other, key)}`;
    const tag = (key: StringKey, extra = ''): SearchField => ({ kind: 'tag', text: `${both(key)} ${extra}`, label: t(key) });
    return new Map(
      recipes.map((r): [string, SearchField[]] => {
        const kosher = kosherOf(r, lib.ing);
        const sp = spiceOf(r);
        return [
          r.id,
          [
            { kind: 'name', text: `${r.he} ${r.en}`, label: '' },
            ...r.ing.map(([id]): SearchField => {
              const i = lib.ing.get(id);
              return { kind: 'ing', text: `${i?.he ?? ''} ${i?.en ?? id}`, label: iname(i, id) };
            }),
            tag(`ktCu_${r.cuisine}` as StringKey),
            tag(`ktKosher_${kosher}` as StringKey),
            ...r.meal.map((m) => tag(`ktF_${m}` as StringKey)),
            tag(`ktSpice_${sp}` as StringKey, sp === 2 ? 'spicy חריפה חריפים פיקנטי' : ''),
            ...(r.tags ?? []).flatMap((g) => (TAG_KEY[g] ? [tag(TAG_KEY[g])] : [])),
            ...(r.crave ?? []).map((c) => tag(`ktCrave_${c}` as StringKey)),
            ...(r.time <= 25 ? [tag('ktCat_quick', 'quick מהיר')] : []),
            ...(r.level === 1 ? [tag('ktCat_easy')] : []),
          ],
        ];
      }),
    );
  }, [recipes, lib, t, locale, iname]);
  // Products mode: each branded ingredient of a dish is searched by its brands + product names
  // (the one you use first), and the reason says "Uses: Tnuva Cottage cheese 5%".
  const prodFields = useMemo(() => {
    const he = locale.startsWith('he');
    return new Map(
      recipes.map((r): [string, SearchField[]] => [
        r.id,
        r.ing.flatMap(([id]) => {
          const list = productsOf(lib.products, id);
          const cur = productFor(lib.products, lib.defaults, lib.picks, id);
          return [...list.filter((p) => p === cur), ...list.filter((p) => p !== cur)].map((p): SearchField => {
            const b = lib.brands[p.brand];
            return { kind: 'ing', text: `${b?.he ?? ''} ${b?.en ?? ''} ${p.he} ${p.en}`, label: productName(p, lib.brands, he) };
          });
        }),
      ]),
    );
  }, [recipes, lib, locale]);
  const byProducts = by === 'products' && words.length > 0;
  // "Cooked before": Cook mode finished or eaten from the Kitchen.
  const foods = healthOf(all, 'food');
  const cooked = useMemo(() => new Set(recipes.filter((r) => cookedDays(r.id, k.cooked?.[r.id], foods) > 0).map((r) => r.id)), [recipes, k.cooked, foods]);
  const taste = { cuisines: k.cuisines as Recipe['cuisine'][], spices: k.spices ?? [] };
  const whys = new Map<string, SearchWhy>();
  if (words.length)
    for (const r of recipes) {
      const w = whyMatched((byProducts ? prodFields : fields).get(r.id)!, words);
      if (w) whys.set(r.id, w);
    }
  const shown = recipes.filter((r) => (!mode || mode.has(r.id)) && tasteOK(r, taste) && (!words.length || whys.has(r.id)) && inCats(cats, r, lib, k.rated, cooked));
  const nut = useMemo(() => new Map(recipes.map((r) => [r.id, recipeNutrition(lib.db, r, lib.ing).serving])), [recipes, lib]);
  const phrase = (r: Recipe) => (words.length && !byProducts ? phraseRank([r.he, r.en], words.join(' ')) : 2);
  const sorted = shown.slice().sort((a, b) =>
    words.length && whyRank(whys.get(a.id)!) !== whyRank(whys.get(b.id)!) ? whyRank(whys.get(a.id)!) - whyRank(whys.get(b.id)!)
    : phrase(a) !== phrase(b) ? phrase(a) - phrase(b)
    : mode ? mode.get(a.id)!.i - mode.get(b.id)!.i
    : sort === 'quick' ? a.time - b.time || rn(a).localeCompare(rn(b))
    : sort === 'protein' ? nut.get(b.id)!.protein - nut.get(a.id)!.protein
    : sort === 'light' ? nut.get(a.id)!.kcal - nut.get(b.id)!.kcal
    : rn(a).localeCompare(rn(b)),
  );
  // Missing count on each tile, once something was ticked "I have it".
  const pantry = k.have.length > 0;
  return (
    <Modal title={t('ktRecipes')} onClose={onClose} width={600} className="kt-win kt-recipes">
      <div className="kt-search">
        <Icon name="search" size={15} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ktSearchRecipes')} aria-label={t('ktSearchRecipes')} />
      </div>
      {words.length > 0 && (
        <div className="kt-search-by">
          <Segmented
            value={by}
            onChange={setBy}
            label={t('ktSearchRecipes')}
            options={[
              { value: 'dishes', label: t('prDishes') },
              { value: 'products', label: t('prProducts') },
            ]}
          />
          {byProducts && sorted.length === 0 && (
            <span className="muted small">{t('prKnown', { x: [...new Set(lib.products.map((p) => lib.brands[p.brand]?.[locale.startsWith('he') ? 'he' : 'en']))].join(', ') })}</span>
          )}
        </div>
      )}
      <p className="kt-links kt-modes">
        <button type="button" className={crave ? 'on' : ''} onClick={() => setPick('crave')}>
          {t('ktCravingLink')}
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" className={fridge ? 'on' : ''} onClick={() => setPick('fridge')}>
          {t('ktFridge')}
        </button>
      </p>
      {mode && (
        <div className="kt-taste-on kt-mode-on">
          <span className="kt-chip on">
            {modeLabel}
            <button type="button" aria-label={t('ktRemoveX', { x: modeLabel })} title={t('ktRemoveX', { x: modeLabel })} onClick={() => (setCrave(null), setFridge(null))}>
              <Icon name="close" size={11} />
            </button>
          </span>
          {clock && (clock.noDairyUntil || clock.noMeatUntil) && (
            <span className="kt-kosher">
              <Icon name="clock" size={13} /> {clock.noDairyUntil ? t('ktDairyFrom', { t: hhmm(clock.noDairyUntil) }) : t('ktMeatFrom', { t: hhmm(clock.noMeatUntil!) })}
            </span>
          )}
        </div>
      )}
      <TasteChips />
      <CatChips sel={cats} onChange={pickCats} />
      <div className="kt-sortbar">
        <span className="muted small">{sorted.length === 1 ? t('ktCountOne') : t('ktCount', { n: sorted.length })}</span>
        <span className="spacer" />
        {!mode && (
          <label className="kt-sort">
            <span className="muted small">{t('ktSort')}</span>
            <select value={sort} onChange={(e) => pickSort(e.target.value as SortKey)} aria-label={t('ktSort')}>
              {SORTS.map((v) => (
                <option key={v} value={v}>
                  {t(`ktSort_${v}` as StringKey)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {words.length ? (
        <div className="kt-found">
          {sorted.map((r) => (
            <FoundRow key={r.id} r={r} kcal={nut.get(r.id)!.kcal} why={whys.get(r.id)!} words={words} uses={byProducts} onOpen={() => onOpen(r)} />
          ))}
        </div>
      ) : (
        <div className="kt-tiles">
          {sorted.map((r) => (
            <RecipeTile
              key={r.id}
              r={r}
              kcal={nut.get(r.id)!.kcal}
              missing={fridge && mode ? mode.get(r.id)!.missing : pantry ? missingCount(r, k.have, k.out, lib.ing) : null}
              liked={k.rated[r.id] === 1}
              onOpen={() => onOpen(r)}
            />
          ))}
        </div>
      )}
      {sorted.length === 0 && <p className="muted small kt-none">{t('ktNoRecipes')}</p>}
      <Button variant="ghost" icon="plus" className="kt-my-new" onClick={() => setCreate(true)}>
        {t('ktMyRecipeNew')}
      </Button>
      {create && <MyRecipeEditor lib={lib} onClose={() => setCreate(false)} />}
      {pick === 'crave' && (
        <Modal title={t('ktCravingTitle')} onClose={() => setPick(null)} width={420} className="kt-win kt-crave">
          <p className="muted small">{t('ktCravingHint')}</p>
          <div className="kt-chips">
            {CRAVES.map((c) => (
              <button type="button" key={c} className={`kt-chip ${crave === c ? 'on' : ''}`} aria-pressed={crave === c} onClick={() => (setCrave(c), setFridge(null), setPick(null))}>
                {t(`ktCrave_${c}` as StringKey)}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {pick === 'fridge' && <FridgeWindow lib={lib} start={fridge ?? k.have} onClose={() => setPick(null)} onShow={(ids) => (setFridge(ids), setCrave(null), setPick(null))} />}
    </Modal>
  );
}

// ---------------------------------------------------------------- taste

function TasteWindow({ lib, onClose }: { lib: Lib; onClose: () => void }) {
  const { t } = useBloom();
  const { k, update } = useKitchen();
  const { iname } = useNames();
  useEffect(() => {
    if (!k.setup) update({ setup: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
  const sp = k.spices ?? [];
  return (
    <Modal title={t('ktTaste')} onClose={onClose} width={520} className="kt-win kt-taste">
      {/* Real filters (owner, Dec 2026): picked = only these; "All" / "Any" = no filter. */}
      <h3 className="kt-h">{t('ktCuisines')}</h3>
      <div className="kt-chips">
        <button type="button" className={`kt-chip ${k.cuisines.length ? '' : 'on'}`} aria-pressed={!k.cuisines.length} onClick={() => update({ cuisines: [] })}>
          {t('ktCat_all')}
        </button>
        {CUISINES.map((c) => (
          <button type="button" key={c} className={`kt-chip ${k.cuisines.includes(c) ? 'on' : ''}`} aria-pressed={k.cuisines.includes(c)} onClick={() => update({ cuisines: toggle(k.cuisines, c) })}>
            {t(`ktCu_${c}` as StringKey)}
          </button>
        ))}
      </div>
      <h3 className="kt-h">{t('ktSpice')}</h3>
      <div className="kt-chips">
        <button type="button" className={`kt-chip ${sp.length ? '' : 'on'}`} aria-pressed={!sp.length} onClick={() => update({ spices: [] })}>
          {t('ktAny')}
        </button>
        {([0, 1, 2] as const).map((v) => (
          <button type="button" key={v} className={`kt-chip ${sp.includes(v) ? 'on' : ''}`} aria-pressed={sp.includes(v)} onClick={() => update({ spices: toggle(sp, v) })}>
            {t(`ktSpice_${v}` as StringKey)}
          </button>
        ))}
      </div>
      <h3 className="kt-h">{t('ktAvoid')}</h3>
      <div className="kt-chips">
        {Object.keys(ALLERGIES).map((a) => (
          <button type="button" key={a} className={`kt-chip ${k.allergies.includes(a) ? 'on bad' : ''}`} aria-pressed={k.allergies.includes(a)} onClick={() => update({ allergies: toggle(k.allergies, a) })}>
            {t(`ktAl_${a}` as StringKey)}
          </button>
        ))}
      </div>
      <h3 className="kt-h">{t('ktNeverList')}</h3>
      <div className="kt-chips">
        {k.never.map((id) => (
          <span key={id} className="kt-chip on bad">
            {iname(lib.ing.get(id), id)}
            <button type="button" aria-label={t('delete')} onClick={() => update({ never: k.never.filter((x) => x !== id) })}>
              <Icon name="close" size={11} />
            </button>
          </span>
        ))}
        {k.never.length === 0 && <span className="muted small">{t('ktNeverNone')}</span>}
      </div>
      <IngredientSearch lib={lib} placeholder={t('ktNeverAdd')} exclude={k.never} onPick={(i) => update({ never: [...k.never, i.id] })} />
      <h3 className="kt-h">{t('ktTimeLimit')}</h3>
      <Segmented
        value={k.maxTime === 20 ? 25 : (k.maxTime ?? 0)}
        onChange={(v) => update({ maxTime: v || null })}
        label={t('ktTimeLimit')}
        options={[0, 25, 40, 60].map((v) => ({ value: v, label: v ? t('ktUpTo', { n: v }) : t('ktAny') }))}
      />
      <h3 className="kt-h">{t('ktLevel')}</h3>
      <Segmented
        value={k.level ?? 0}
        onChange={(v) => update({ level: (v || null) as KitchenState['level'] })}
        label={t('ktLevel')}
        options={[0, 1, 2].map((v) => ({ value: v, label: v ? t(v === 1 ? 'ktOnlyEasy' : 'ktUpToMedium') : t('ktAny') }))}
      />
      {/* Kosher waiting: customs differ, so each person picks their own (owner, Dec 2026). */}
      <h3 className="kt-h">{t('ktWaitTitle')}</h3>
      <div className="kt-wait">
        <span className="kt-wait-label">{t('ktWaitMeat')}</span>
        <Segmented
          value={k.meatWaitH ?? 6}
          onChange={(v) => update({ meatWaitH: v })}
          label={t('ktWaitMeat')}
          options={MEAT_WAITS_H.map((v) => ({ value: v, label: t(v === 1 ? 'ktWaitHour' : 'ktWaitHours', { n: v }) }))}
        />
        <span className="kt-wait-label">
          <Tip text={t('ktWaitDairyTip')}>{t('ktWaitDairy')}</Tip>
        </span>
        <Segmented
          value={k.dairyWaitMin ?? 30}
          onChange={(v) => update({ dairyWaitMin: v })}
          label={t('ktWaitDairy')}
          options={DAIRY_WAITS_MIN.map((v) => ({ value: v, label: v === 0 ? t('ktWaitRinse') : v === 60 ? t('ktWaitHour', { n: 1 }) : t('ktWaitMin', { n: v }) }))}
        />
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- my fridge

function FridgeWindow({ lib, start, onClose, onShow }: { lib: Lib; start: string[]; onClose: () => void; onShow: (ids: string[]) => void }) {
  const { t } = useBloom();
  const { iname } = useNames();
  const [sel, setSel] = useState<string[]>(start.filter((id) => !isStaple(lib.ing.get(id))));
  const groups: [string, (i: Ingredient) => boolean][] = [
    ['ktG_protein', (i) => ['poultry', 'meat', 'fish', 'egg'].includes(i.group)],
    ['ktG_dairy', (i) => i.group === 'dairy'],
    ['ktG_veg', (i) => i.group === 'veg' || i.group === 'fruit'],
    ['ktG_grain', (i) => i.group === 'grain' || i.group === 'legume'],
  ];
  return (
    <Modal
      title={t('ktFridgeTitle')}
      onClose={onClose}
      width={560}
      className="kt-win kt-fridge"
      footer={
        <>
          <span className="muted small">{t('ktFridgeStaples')}</span>
          <span className="spacer" />
          <Button variant="primary" disabled={!sel.length} onClick={() => onShow(sel)}>
            {t('ktShowIdeas')}
          </Button>
        </>
      }
    >
      {groups.map(([label, f]) => (
        <div key={label}>
          <h3 className="kt-h">{t(label as StringKey)}</h3>
          <div className="kt-chips">
            {lib.list
              .filter((i) => f(i) && !isStaple(i))
              .map((i) => (
                <button type="button" key={i.id} className={`kt-chip ${sel.includes(i.id) ? 'on' : ''}`} aria-pressed={sel.includes(i.id)} onClick={() => setSel(sel.includes(i.id) ? sel.filter((x) => x !== i.id) : [...sel, i.id])}>
                  {iname(i, i.id)}
                </button>
              ))}
          </div>
        </div>
      ))}
    </Modal>
  );
}

// ---------------------------------------------------------------- week plan

function PlanWindow({ lib, recipes, onOpen, onClose }: { lib: Lib; recipes: Recipe[]; onOpen: (r: Recipe) => void; onClose: () => void }) {
  const { t, locale } = useBloom();
  const { k, update } = useKitchen();
  const { rn } = useNames();
  const day = useDay();
  const [adding, setAdding] = useState<string | null>(null);
  const days = Array.from({ length: 7 }, (_, d) => toISODate(addDays(new Date(), d)));
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const taste = tasteOf(k);
  // Fill empty days with a varied dinner each (planWeek in kitchen.ts).
  const fill = () => update({ plan: planWeek({ recipes: recipes.map((r) => withMySwaps(r, k.swapIn?.[r.id], lib.ing)), ing: lib.ing, db: lib.db, goals: day.goals, weightKg: day.weightKg, taste }, days, k.plan) });
  // Old days drop off the plan.
  useEffect(() => {
    const old = Object.keys(k.plan).filter((d) => d < days[0]);
    if (old.length) update({ plan: Object.fromEntries(Object.entries(k.plan).filter(([d]) => d >= days[0])) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Modal title={t('ktPlan')} onClose={onClose} width={560} className="kt-win kt-plan">
      <div className="kt-plan-top">
        <Button size="sm" variant="ghost" icon="sparkle" onClick={fill}>
          {t('ktFillWeek')}
        </Button>
      </div>
      {days.map((d) => (
        <div key={d} className="kt-plan-day">
          <h3 className="kt-h">{dayName(t, d, locale)}</h3>
          {(k.plan[d] ?? []).map((id, idx) => {
            const r = byId.get(id);
            if (!r) return null;
            return (
              <RecipeRow
                key={`${id}-${idx}`}
                lib={lib}
                r={r}
                onOpen={() => onOpen(r)}
                right={<IconButton icon="close" label={t('delete')} onClick={() => update({ plan: { ...k.plan, [d]: (k.plan[d] ?? []).filter((_, j) => j !== idx) } })} />}
              />
            );
          })}
          {adding === d ? (
            <div className="kt-plan-pick">
              {recipes
                .slice()
                .sort((a, b) => rn(a).localeCompare(rn(b)))
                .map((r) => (
                  <button type="button" key={r.id} onClick={() => (update({ plan: { ...k.plan, [d]: [...(k.plan[d] ?? []), r.id] } }), setAdding(null))}>
                    {rn(r)}
                  </button>
                ))}
            </div>
          ) : (
            <button type="button" className="kt-plan-add" onClick={() => setAdding(d)}>
              <Icon name="plus" size={13} /> {t('ktAddDish')}
            </button>
          )}
        </div>
      ))}
    </Modal>
  );
}

// ---------------------------------------------------------------- shopping + pantry

function ShoppingWindow({ lib, recipes, onOpen, onClose }: { lib: Lib; recipes: Recipe[]; onOpen: (r: Recipe) => void; onClose: () => void }) {
  const { t, locale } = useBloom();
  const { k, update } = useKitchen();
  const { iname, rn } = useNames();
  const [homeOpen, setHomeOpen] = useState(false);
  const today = toISODate(new Date());
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const avoid = avoidOf(k);
  // Dishes added from their window drop off after 14 days (or once cooked / eaten).
  useEffect(() => {
    const fresh = freshShopFor(k.shopFor, today);
    if (Object.keys(fresh).length !== Object.keys(k.shopFor ?? {}).length) update({ shopFor: fresh });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const planned = shopDishes(k.plan, k.shopFor, today)
    .map((id) => byId.get(id))
    .filter((r): r is Recipe => !!r)
    .map((r) => myVersion(r, { swapIn: k.swapIn?.[r.id], avoid, meals: mealsOf(k, r) }, lib.ing).recipe);
  const added = Object.keys(k.shopFor ?? {})
    .map((id) => byId.get(id))
    .filter((r): r is Recipe => !!r);
  const needs = shoppingNeeds(planned);
  // To buy: planned and not at home (staples count as at home unless marked out), plus everything marked out.
  const toBuy = [...new Set([...[...needs.keys()].filter((id) => !k.have.includes(id) && !isStaple(lib.ing.get(id))), ...k.out])];
  const aisles = ['produce', 'meat', 'fish', 'dairy', 'bakery', 'dry', 'cans', 'frozen', 'spices', 'oils'] as const;
  const bought = (id: string) => update({ have: [...new Set([...k.have, id])], out: k.out.filter((x) => x !== id) });
  const ranOut = (id: string) => update({ out: [...new Set([...k.out, id])], have: k.have.filter((x) => x !== id) });
  return (
    <Modal title={t('ktShopping')} onClose={onClose} width={520} className="kt-win kt-shop">
      {planned.length === 0 && k.out.length === 0 && <p className="muted small">{t('ktShopEmpty')}</p>}
      {added.length > 0 && (
        <div className="kt-shop-for">
          <span className="muted small">{t('ktShopFor')}</span>
          {added.map((r) => {
            const shopFor = { ...(k.shopFor ?? {}) };
            delete shopFor[r.id];
            return (
              <span key={r.id} className="kt-chip">
                <button type="button" className="kt-chip-open" onClick={() => onOpen(r)}>
                  {rn(r)} · {mealsText(t, mealsOf(k, r), locale)}
                </button>
                <button type="button" aria-label={t('ktTakeOffX', { x: rn(r) })} title={t('ktTakeOffX', { x: rn(r) })} onClick={() => update({ shopFor })}>
                  <Icon name="close" size={11} />
                </button>
              </span>
            );
          })}
        </div>
      )}
      {aisles.map((a) => {
        const items = toBuy.filter((id) => (lib.ing.get(id)?.aisle ?? 'dry') === a);
        if (!items.length) return null;
        return (
          <div key={a}>
            <h3 className="kt-h">{t(`ktAisle_${a}` as StringKey)}</h3>
            <ul className="kt-shop-list">
              {items.map((id) => {
                const i = lib.ing.get(id);
                const g = needs.get(id);
                return (
                  <li key={id}>
                    <button type="button" className="kt-tick" aria-label={t('ktBought', { x: iname(i, id) })} title={t('ktBought', { x: iname(i, id) })} onClick={() => bought(id)}>
                      <Icon name="check" size={13} />
                    </button>
                    <IngArt id={id} group={i?.group} size={24} />
                    <span className="kt-ing-name">{iname(i, id)}</span>
                    {k.out.includes(id) && <span className="kt-out-pill">{t('ktOut')}</span>}
                    <span className="kt-ing-amt">{g ? amountLabel(t, i, g, locale, true) : ''}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      <IngredientSearch lib={lib} placeholder={t('ktAddToList')} exclude={toBuy} onPick={(i) => ranOut(i.id)} />
      <button type="button" className="kt-home-toggle" aria-expanded={homeOpen} onClick={() => setHomeOpen(!homeOpen)}>
        <Icon name={homeOpen ? 'minus' : 'plus'} size={13} /> {t('ktAtHome', { n: k.have.length })}
      </button>
      {homeOpen && (
        <ul className="kt-shop-list kt-home">
          {k.have.map((id) => (
            <li key={id}>
              <span className="kt-ing-name">{iname(lib.ing.get(id), id)}</span>
              <Button size="sm" variant="ghost" onClick={() => ranOut(id)}>
                {t('ktRanOut')}
              </Button>
            </li>
          ))}
          {k.have.length === 0 && <li className="muted small">{t('ktHomeEmpty')}</li>}
        </ul>
      )}
    </Modal>
  );
}
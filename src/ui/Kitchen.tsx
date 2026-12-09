// Kitchen (owner, Nov 2026): one meal idea at a time, picked by rules from
// Bloom's own recipe database (no AI). Layout "Mix A + B" (owner chose):
// ONE idea card (picture, name, "35 min · 520 kcal · 46 g protein", Cook it /
// Other, ⓘ why), a small "I'm craving… · My fridge" line, and four small
// buttons: Recipes, Plan, Shopping, Taste, each opening its own window.
// Logic: src/shared/kitchen.ts (tested). Data: src/data/recipes.ts +
// ingredients.ts (lazy chunks, with the MoH food database).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { translate, type StringKey } from '../i18n/strings';
import { markParts, searchWords, whyMatched, whyRank, type SearchField, type SearchWhy } from '../shared/recipeSearch';
import { addDays, toISODate } from '../shared/dates';
import type { Ingredient } from '../data/ingredients';
import type { Recipe } from '../data/recipes';
import { healthOf } from '../shared/health';
import {
  ALLERGIES,
  avoidOf,
  cookedDays,
  DAIRY_WAITS_MIN,
  freshShopFor,
  isStaple,
  kosherClock,
  kosherOf,
  mainProtein,
  mealsOf,
  MEAT_WAITS_H,
  missingCount,
  myVersion,
  planWeek,
  recipeNutrition,
  shopDishes,
  shoppingNeeds,
  slotFor,
  spiceOf,
  suggest,
  tasteOK,
  withMySwaps,
  type Slot,
  type Suggestion,
  type Why,
} from '../shared/kitchen';
import { Button, Icon, IconButton, Modal, Segmented } from './common';
import { Popover, Tip, useHealth } from './healthUi';
import { IngArt } from './ingArt';
import { amountLabel, CUISINES, dayName, DishArt, hhmm, type KitchenState, type Lib, MarkDot, mealsText, myToRecipe, readPref, swapText, tasteOf, useDay, useKitchen, useLib, useNames, writePref } from './kitchenCore';
import { IngredientSearch, MyRecipeEditor, RecipeView } from './KitchenRecipe';
import { StickerArt } from './Stickers';
import { useBloom } from './store';


const CRAVES = ['schnitzel', 'shawarma', 'burger', 'pizza', 'pasta', 'fries', 'falafel', 'sabich', 'sweet', 'chocolate'] as const;

// ---------------------------------------------------------------- the Kitchen tab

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
  const [crave, setCrave] = useState<string | null>(null);
  const [fridge, setFridge] = useState<string[] | null>(null);
  // Ideas already shown (owner: "Other" must always let me go back), and where we are in them.
  const [hist, setHist] = useState<Suggestion[]>([]);
  const [pos, setPos] = useState(0);
  const [win, setWin] = useState<null | 'recipes' | 'search' | 'plan' | 'shop' | 'taste' | 'crave' | 'fridge'>(null);
  const [view, setView] = useState<Recipe | null>(null);
  const [why, setWhy] = useState(false);
  const mine = useMemo(() => healthOf(all, 'myrecipe').map(myToRecipe), [all]);
  const recipes = useMemo(() => (lib ? [...lib.recipes, ...mine] : []), [lib, mine]);
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  // Suggestions use my own swaps (recipe window ⋯ > Swap for…); never / allergy swaps are done by suggest().
  const swapsKey = JSON.stringify(k.swapIn ?? {});
  const mySwapped = useMemo(() => (lib ? recipes.map((r) => withMySwaps(r, k.swapIn?.[r.id], lib.ing)) : []), [lib, recipes, swapsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const openSug = (x: { recipe: Recipe }) => setView(byId.get(x.recipe.id) ?? x.recipe);
  const taste = tasteOf(k);
  const list = useMemo(
    () =>
      lib
        ? suggest({ recipes: mySwapped, ing: lib.ing, db: lib.db, now, today: day.today, yesterday: day.yesterday, recentRecipes: day.recent, goals: day.goals, weightKg: day.weightKg, taste, crave, fridge })
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lib, mySwapped, now, day, JSON.stringify(taste), crave, fridge],
  );
  useEffect(() => {
    setHist([]);
    setPos(0);
  }, [crave, fridge, JSON.stringify(taste)]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = hist[pos] ?? list[0] ?? null;
  /** Other ›: forward through ideas already seen, else the best one not seen yet (wraps around). */
  const other = () => {
    if (!cur) return;
    if (pos < hist.length - 1) return setPos(pos + 1);
    const seen = hist.length ? hist : [cur];
    const ids = new Set(seen.map((x) => x.recipe.id));
    const next = list.find((x) => !ids.has(x.recipe.id)) ?? list.find((x) => x.recipe.id !== cur.recipe.id);
    if (!next) return;
    setHist([...seen, next]);
    setPos(seen.length);
  };
  const back = () => setPos((p) => Math.max(0, p - 1));
  const kcalLeft = day.goals ? day.goals.kcal - day.today.kcal : null;
  const slot: Slot = slotFor(now, kcalLeft);
  const clock = kosherClock([...day.yesterday, ...day.today.foods], now, taste);
  const n = (v: number) => Math.round(v).toLocaleString(locale);

  if (!lib) return <div className="wallet-body kt"><p className="muted kt-loading">{t('ktLoading')}</p></div>;

  return (
    <div className="wallet-body kt">
      <div className="kt-center">
        {!k.setup && (
          <button type="button" className="kt-setup" onClick={() => setWin('taste')}>
            <StickerArt kind="idea" size={22} /> {t('ktSetupAsk')}
          </button>
        )}
        <div className="card kt-idea">
          <p className="kt-slot">
            {crave ? t('ktCraving', { x: t(`ktCrave_${crave}` as StringKey) }) : fridge ? t('ktFromFridge') : t(`ktSlot_${slot}` as StringKey)}
            {(crave || fridge) && (
              <button type="button" className="kt-x" aria-label={t('close')} onClick={() => (setCrave(null), setFridge(null))}>
                <Icon name="close" size={12} />
              </button>
            )}
          </p>
          {cur ? (
            <>
              <button type="button" className="kt-art" onClick={() => openSug(cur)} aria-label={rn(cur.recipe)}>
                <DishArt kind={cur.recipe.art} size={120} />
              </button>
              <h2 className="kt-name">{rn(cur.recipe)}</h2>
              <p className="kt-meta">
                {t('ktMin', { n: cur.recipe.time })} · {t('hlKcal', { n: n(cur.serving.kcal) })} · {t('ktProtein', { n: n(cur.serving.protein) })}
                <MarkDot grade={cur.grade} />
              </p>
              {cur.missing && cur.missing.length > 0 && (
                <p className="kt-missing">{t('ktMissing', { x: cur.missing.map((id) => (lib.ing.get(id) ? (locale.startsWith('he') ? lib.ing.get(id)!.he : lib.ing.get(id)!.en) : id)).join(', ') })}</p>
              )}
              <div className="kt-actions">
                <Button variant="ghost" icon="chevronLeft" className="kt-back" disabled={pos === 0} onClick={back} aria-label={t('ktBack')} title={t('ktBack')}>
                  <span className="kt-lbl">{t('ktBack')}</span>
                </Button>
                <Button variant="primary" onClick={() => openSug(cur)}>
                  {t('ktCookIt')}
                </Button>
                <Button variant="ghost" className="kt-other" disabled={list.length < 2} onClick={other} aria-label={t('ktOther')} title={t('ktOther')}>
                  <span className="kt-lbl">{t('ktOther')}</span>
                  <Icon name="chevronRight" size={17} />
                </Button>
                <span className="kt-why-wrap">
                  <button type="button" className="kt-why" aria-label={t('ktWhy')} title={t('ktWhy')} onClick={() => setWhy((w) => !w)}>
                    i
                  </button>
                  {why && (
                    <Popover onClose={() => setWhy(false)} className="kt-why-pop">
                      <b>{t('ktWhy')}</b>
                      <ul>
                        {cur.why.slice(0, 5).map((w) => (
                          <li key={w}>{whyText(t, w, clock)}</li>
                        ))}
                        {cur.why.length === 0 && <li>{t('ktWhy_fits')}</li>}
                      </ul>
                      {cur.swapped.length > 0 && <p className="muted small">{swapText(t, cur.swapped, lib.ing, locale)}</p>}
                    </Popover>
                  )}
                </span>
              </div>
            </>
          ) : (
            <div className="kt-empty">
              <p>{t('ktNothing')}</p>
              <TasteChips />
              <Button size="sm" variant="ghost" onClick={() => setWin('taste')}>
                {t('ktTaste')}
              </Button>
            </div>
          )}
          {(clock.noDairyUntil || clock.noMeatUntil) && (
            <p className="kt-kosher">
              <Icon name="clock" size={13} /> {clock.noDairyUntil ? t('ktDairyFrom', { t: hhmm(clock.noDairyUntil) }) : t('ktMeatFrom', { t: hhmm(clock.noMeatUntil!) })}
            </p>
          )}
          <p className="kt-links">
            <button type="button" onClick={() => setWin('crave')}>
              {t('ktCravingLink')}
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => setWin('fridge')}>
              {t('ktFridge')}
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="kt-search-link" onClick={() => setWin('search')}>
              <Icon name="search" size={13} /> {t('ktSearch')}
            </button>
          </p>
        </div>
        <nav className="kt-tools" aria-label={t('ktKitchen')}>
          {(
            [
              ['recipes', 'cooking', 'ktRecipes'],
              ['plan', 'calendar', 'ktPlan'],
              ['shop', 'groceries', 'ktShopping'],
              ['taste', 'flowers', 'ktTaste'],
            ] as const
          ).map(([id, st, label]) => (
            <button type="button" key={id} onClick={() => setWin(id)}>
              {st === 'calendar' ? <Icon name="calendar" size={22} /> : <StickerArt kind={st} size={30} />}
              <span>{t(label)}</span>
            </button>
          ))}
        </nav>
      </div>

      {win === 'crave' && (
        <Modal title={t('ktCravingTitle')} onClose={() => setWin(null)} width={420} className="kt-win">
          <p className="muted small">{t('ktCravingHint')}</p>
          <div className="kt-chips">
            {CRAVES.map((c) => (
              <button type="button" key={c} className="kt-chip" onClick={() => (setCrave(c), setFridge(null), setWin(null))}>
                {t(`ktCrave_${c}` as StringKey)}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {win === 'fridge' && <FridgeWindow lib={lib} start={fridge ?? k.have} onClose={() => setWin(null)} onShow={(ids) => (setFridge(ids), setCrave(null), setWin(null))} />}
      {win === 'taste' && <TasteWindow lib={lib} onClose={() => setWin(null)} />}
      {(win === 'recipes' || win === 'search') && <RecipesWindow lib={lib} recipes={recipes} search={win === 'search'} onOpen={(r) => setView(r)} onClose={() => setWin(null)} />}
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
        <DishArt kind={r.art} size={40} />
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
        <DishArt kind={r.art} size={64} />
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
function FoundRow({ r, kcal, why, words, onOpen }: { r: Recipe; kcal: number; why: SearchWhy; words: string[]; onOpen: () => void }) {
  const { t, locale } = useBloom();
  const { rn } = useNames();
  const parts: ReactNode[] = [];
  if (why.name) parts.push(<span key="n">{t('ktInName')}</span>);
  if (why.ing.length)
    parts.push(
      <span key="i">
        {t('ktHas')}{' '}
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
      <DishArt kind={r.art} size={44} />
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

function RecipesWindow({ lib, recipes, search, onOpen, onClose }: { lib: Lib; recipes: Recipe[]; search?: boolean; onOpen: (r: Recipe) => void; onClose: () => void }) {
  const { t, locale } = useBloom();
  const { rn, iname } = useNames();
  const { k } = useKitchen();
  const { all } = useHealth();
  const [q, setQ] = useState('');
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
  // "Cooked before": Cook mode finished or eaten from the Kitchen.
  const foods = healthOf(all, 'food');
  const cooked = useMemo(() => new Set(recipes.filter((r) => cookedDays(r.id, k.cooked?.[r.id], foods) > 0).map((r) => r.id)), [recipes, k.cooked, foods]);
  const taste = { cuisines: k.cuisines as Recipe['cuisine'][], spices: k.spices ?? [] };
  const whys = new Map<string, SearchWhy>();
  if (words.length)
    for (const r of recipes) {
      const w = whyMatched(fields.get(r.id)!, words);
      if (w) whys.set(r.id, w);
    }
  const shown = recipes.filter((r) => tasteOK(r, taste) && (!words.length || whys.has(r.id)) && inCats(cats, r, lib, k.rated, cooked));
  const nut = useMemo(() => new Map(recipes.map((r) => [r.id, recipeNutrition(lib.db, r, lib.ing).serving])), [recipes, lib]);
  const sorted = shown.slice().sort((a, b) =>
    words.length && whyRank(whys.get(a.id)!) !== whyRank(whys.get(b.id)!) ? whyRank(whys.get(a.id)!) - whyRank(whys.get(b.id)!)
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
        <input value={q} autoFocus={search} onChange={(e) => setQ(e.target.value)} placeholder={t('ktSearchRecipes')} aria-label={t('ktSearchRecipes')} />
      </div>
      <TasteChips />
      <CatChips sel={cats} onChange={pickCats} />
      <div className="kt-sortbar">
        <span className="muted small">{sorted.length === 1 ? t('ktCountOne') : t('ktCount', { n: sorted.length })}</span>
        <span className="spacer" />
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
      </div>
      {words.length ? (
        <div className="kt-found">
          {sorted.map((r) => (
            <FoundRow key={r.id} r={r} kcal={nut.get(r.id)!.kcal} why={whys.get(r.id)!} words={words} onOpen={() => onOpen(r)} />
          ))}
        </div>
      ) : (
        <div className="kt-tiles">
          {sorted.map((r) => (
            <RecipeTile key={r.id} r={r} kcal={nut.get(r.id)!.kcal} missing={pantry ? missingCount(r, k.have, k.out, lib.ing) : null} liked={k.rated[r.id] === 1} onOpen={() => onOpen(r)} />
          ))}
        </div>
      )}
      {sorted.length === 0 && <p className="muted small kt-none">{t('ktNoRecipes')}</p>}
      <Button variant="ghost" icon="plus" className="kt-my-new" onClick={() => setCreate(true)}>
        {t('ktMyRecipeNew')}
      </Button>
      {create && <MyRecipeEditor lib={lib} onClose={() => setCreate(false)} />}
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
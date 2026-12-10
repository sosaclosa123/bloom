// Kitchen recipe window (owner approved "demo 1", Dec 2026): Ingredients |
// Steps tabs, Meals − / + (per recipe; replaces the old global "batch
// cooking" switch), tick what you have -> "Add N to Shopping", a sticker per
// ingredient, ⓘ (amount, nutrition, what to use instead) and ⋯ (Swap for… /
// Never suggest) per ingredient, "Cooked N×", my note, and the buttons pinned
// at the bottom: ♥ · ⋯ · Plan · I ate it · Cook it. Also Cook mode and the
// "My own recipe" editor. Logic: src/shared/kitchen.ts (tested).
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { StringKey } from '../i18n/strings';
import { newMeta } from '../shared/db';
import { addDays, toISODate } from '../shared/dates';
import type { Ingredient } from '../data/ingredients';
import type { Recipe } from '../data/recipes';
import { healthOf } from '../shared/health';
import {
  avoidOf,
  cookedDays,
  dishGrade,
  isStaple,
  kosherOf,
  kosherProblem,
  mealsOf,
  myVersion,
  per100Of,
  plantGrams,
  recipeFood,
  recipeNutrition,
  sumNutrients,
  swapChoices,
} from '../shared/kitchen';
import type { HealthFood, HealthMyRecipe } from '../shared/types';
import { Button, Icon, IconButton, Modal, Segmented } from './common';
import { NumBox, Pills, useHealth } from './healthUi';
import { IngArt } from './ingArt';
import { productFor } from '../shared/products';
import { amountLabel, dayName, DishArt, FloatPanel, MarkDot, mealsText, NutGrid, ProductArt, Stepper, swapText, useKitchen, useNames, type Lib } from './kitchenCore';
import { ProductWindow } from './KitchenProducts';
import { StickerArt } from './Stickers';
import { useBloom } from './store';

// ---------------------------------------------------------------- recipe window

type Pop = { kind: 'info' | 'more' | 'plan' | 'ate' | 'dish'; id?: string; el: HTMLElement };

/** The recipe window. `recipe` is the recipe as written (swaps and meals are applied here). */
export function RecipeView({ lib, recipe: orig, onClose }: { lib: Lib; recipe: Recipe; onClose: () => void }) {
  const { t, locale, save, del, toast } = useBloom();
  const { k, update } = useKitchen();
  const { all } = useHealth();
  const { rn, iname } = useNames();
  const [cook, setCook] = useState(false);
  const [tab, setTab] = useState<'ing' | 'steps'>('ing');
  const [pop, setPop] = useState<Pop | null>(null);
  const [neverAsk, setNeverAsk] = useState(false);
  const [portions, setPortions] = useState(1);
  const [editMine, setEditMine] = useState(false);
  /** The brand window (ⓘ of an ingredient that has brand products). */
  const [brandOf, setBrandOf] = useState<string | null>(null);
  const id = orig.id;
  const avoid = avoidOf(k);
  const meals = mealsOf(k, orig);
  const v = myVersion(orig, { swapIn: k.swapIn?.[id], avoid, meals }, lib.ing);
  const r = v.recipe;
  const { serving } = recipeNutrition(lib.db, r, lib.ing);
  const grade = dishGrade(serving, plantGrams(r, lib.ing) / r.servings);
  const kosher = kosherOf(r, lib.ing);
  const cooked = cookedDays(id, k.cooked?.[id], healthOf(all, 'food'));
  const today = toISODate(new Date());
  const rated = k.rated[id];
  const mine = id.startsWith('my:') ? healthOf(all, 'myrecipe').find((x) => `my:${x.id}` === id) : undefined;
  const name = rn(orig);
  const ingName = (x: string) => iname(lib.ing.get(x), x);

  // ---- what's at home (the same pantry as Shopping): staples count as at home unless marked "ran out".
  const has = (x: string) => (isStaple(lib.ing.get(x)) ? !k.out.includes(x) : k.have.includes(x));
  const toggleHave = (x: string) => {
    if (isStaple(lib.ing.get(x))) update({ out: has(x) ? [...new Set([...k.out, x])] : k.out.filter((y) => y !== x) });
    else update(has(x) ? { have: k.have.filter((y) => y !== x) } : { have: [...new Set([...k.have, x])], out: k.out.filter((y) => y !== x) });
  };
  const missing = r.ing.filter(([x]) => !has(x)).length;
  const planned = Object.entries(k.plan).some(([d, ids]) => d >= today && ids.includes(id));
  const listed = !!k.shopFor?.[id];
  const offList = () => {
    const shopFor = { ...(k.shopFor ?? {}) };
    delete shopFor[id];
    return shopFor;
  };

  // ---- per-recipe choices
  const setMeals = (n: number) => update({ meals: { ...(k.meals ?? {}), [id]: n } });
  const rate = (val: 1 | -1) => {
    const next = { ...k.rated };
    if (next[id] === val) delete next[id];
    else next[id] = val;
    update({ rated: next });
  };
  /** Where an ingredient on screen came from in the recipe as written (my swap / never swap). */
  const originOf = (x: string) => {
    const a = v.swapped.find(([, b]) => b === x)?.[0] ?? x;
    return v.mine.find(([, b]) => b === a)?.[0] ?? a;
  };
  const swapTo = (x: string, to: string) => {
    const o = originOf(x);
    const mineSw = { ...(k.swapIn?.[id] ?? {}) };
    if (to === o) delete mineSw[o];
    else mineSw[o] = to;
    const swapIn = { ...(k.swapIn ?? {}), [id]: mineSw };
    if (!Object.keys(mineSw).length) delete swapIn[id];
    update({ swapIn });
    setPop(null);
  };
  const markCooked = () => update({ cooked: { ...(k.cooked ?? {}), [id]: [...new Set([...(k.cooked?.[id] ?? []), today])] }, shopFor: offList() });
  const eat = () => {
    save('health', { ...newMeta(), ...recipeFood(lib.db, r, lib.ing, portions, new Date(), name) } as HealthFood);
    if (listed) update({ shopFor: offList() });
    setPop(null);
    toast(t('ktLogged'));
  };
  const open = (kind: Pop['kind'], ingId?: string) => (e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    setNeverAsk(false);
    setPop((p) => (p && p.el === el ? null : { kind, id: ingId, el }));
  };

  if (cook) return <CookMode lib={lib} recipe={r} name={name} onCooked={markCooked} onClose={onClose} />;

  const shopLine =
    missing === 0 ? (
      <span className="kt-have-all">
        <Icon name="check" size={14} /> {t('ktHaveAll')}
      </span>
    ) : planned || listed ? (
      <span className="kt-on-list">
        <Icon name="cart" size={15} /> {t(planned ? 'ktOnListPlan' : 'ktOnList')}
        {!planned && (
          <button type="button" className="kt-link" onClick={() => update({ shopFor: offList() })}>
            {t('ktTakeOff')}
          </button>
        )}
      </span>
    ) : (
      <button type="button" className="kt-shop-btn" onClick={() => update({ shopFor: { ...(k.shopFor ?? {}), [id]: today } })}>
        <Icon name="cart" size={15} /> {t('ktAddNShop', { n: missing })}
      </button>
    );

  const footer = (
    <>
      <button type="button" className={`kt-bar-ic ${rated === 1 ? 'on' : ''}`} aria-pressed={rated === 1} aria-label={t('ktLike')} title={t('ktLike')} onClick={() => rate(1)}>
        <Icon name="heart" size={18} />
      </button>
      <button type="button" className="kt-bar-ic" aria-label={t('ktMoreOptions')} title={t('ktMoreOptions')} aria-expanded={pop?.kind === 'dish'} onClick={open('dish')}>
        <Icon name="more" size={18} />
      </button>
      <Button size="sm" variant="ghost" icon="calendar" className="kt-bar-plan" aria-label={t('ktAddPlan')} title={t('ktAddPlan')} aria-expanded={pop?.kind === 'plan'} onClick={open('plan')}>
        <span className="kt-lbl">{t('ktPlan')}</span>
      </Button>
      <span className="kt-foot-main">
        <Button size="sm" variant="soft" icon="check" aria-expanded={pop?.kind === 'ate'} onClick={open('ate')}>
          {t('ktAteIt')}
        </Button>
        <Button size="sm" variant="primary" icon="play" onClick={() => setCook(true)}>
          {t('ktCookIt')}
        </Button>
      </span>
    </>
  );

  return (
    <Modal title={name} onClose={onClose} width={560} className="kt-view" footer={footer}>
      <div className="kt-view-head">
        <DishArt recipe={orig} size={64} />
        <p className="kt-meta">
          <span>{t('ktMin', { n: orig.time })}</span>
          <span aria-hidden="true">·</span>
          <span>{t(`ktLevel_${orig.level}` as StringKey)}</span>
          <span aria-hidden="true">·</span>
          <span className={`kt-kosher-tag ${kosher}`}>{t(`ktKosher_${kosher}` as StringKey)}</span>
          <MarkDot grade={grade} />
          {cooked > 0 && <span className="kt-cooked">{cooked === 1 ? t('ktCooked1') : cooked === 2 ? t('ktCooked2') : t('ktCookedN', { n: cooked })}</span>}
          {rated === -1 && <span className="kt-notme">{t('ktNotForMe')}</span>}
        </p>
      </div>
      <NutGrid n={serving} />
      <p className="muted small kt-per">{t('ktPerServing')}</p>
      {(v.mine.length > 0 || v.swapped.length > 0) && <p className="kt-swaps small">{swapText(t, [...v.mine, ...v.swapped], lib.ing, locale)}</p>}
      {v.blocked.length > 0 && <p className="kt-warn small">{t('ktHasAvoided', { x: v.blocked.map(ingName).join(', ') })}</p>}
      <NoteBox text={k.notes?.[id] ?? ''} onSave={(text) => {
        const notes = { ...(k.notes ?? {}) };
        if (text) notes[id] = text;
        else delete notes[id];
        update({ notes });
      }} />
      <div className="kt-tabs">
        <div role="tablist" aria-label={name}>
          <button type="button" role="tab" aria-selected={tab === 'ing'} className={tab === 'ing' ? 'on' : ''} onClick={() => setTab('ing')}>
            {t('ktIngredients')}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'steps'} className={tab === 'steps' ? 'on' : ''} onClick={() => setTab('steps')}>
            {t('ktStepsN', { n: r.steps.length })}
          </button>
        </div>
        {tab === 'ing' && (
          <span className="kt-meals">
            <span>{t('ktServingsLabel')}</span>
            <Stepper value={meals} onChange={setMeals} label={t('ktServingsLabel')} />
          </span>
        )}
      </div>
      {tab === 'ing' ? (
        <>
          <ul className="kt-ing kt-ing2">
            {r.ing.map(([x, g]) => {
              const i = lib.ing.get(x);
              const got = has(x);
              // Brand products: the pack's own sticker + the brand next to the amount.
              const prod = productFor(lib.products, lib.defaults, lib.picks, x);
              const brand = prod ? lib.brands[prod.brand]?.[locale.startsWith('he') ? 'he' : 'en'] : null;
              return (
                <li key={x} className={got ? 'have' : ''}>
                  <label className="kt-ing-main">
                    <input type="checkbox" checked={got} onChange={() => toggleHave(x)} aria-label={t('ktHave', { x: ingName(x) })} />
                    {prod ? <ProductArt id={prod.id} size={28} /> : <IngArt id={x} group={i?.group} size={26} />}
                    <span className="kt-ing-text">
                      <span className="kt-ing-name">{ingName(x)}</span>
                      <span className="kt-ing-amt">
                        {amountLabel(t, i, g, locale)}
                        {brand && <span className="kt-ing-brand"> · {brand}</span>}
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    className="kt-ing-btn"
                    aria-label={t('ktInfo', { x: ingName(x) })}
                    title={t('ktInfo', { x: ingName(x) })}
                    aria-expanded={prod ? brandOf === x : pop?.kind === 'info' && pop.id === x}
                    onClick={prod ? () => (setPop(null), setBrandOf(x)) : open('info', x)}
                  >
                    <Icon name="info" size={16} />
                  </button>
                  <button type="button" className="kt-ing-btn" aria-label={t('ktMoreFor', { x: ingName(x) })} title={t('ktMoreFor', { x: ingName(x) })} aria-expanded={pop?.kind === 'more' && pop.id === x} onClick={open('more', x)}>
                    <Icon name="more" size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="kt-ing-foot">
            <span className="muted small">{missing ? (missing === 1 ? t('ktMissing1') : t('ktMissingN', { n: missing })) : ''}</span>
            {shopLine}
          </div>
        </>
      ) : (
        <ol className="kt-steps">
          {r.steps.map((s, i) => (
            <li key={i}>
              {locale.startsWith('he') ? s.he : s.en}
              {s.min ? (
                <span className="kt-timer-tag">
                  <Icon name="clock" size={12} /> {t('ktMin', { n: s.min })}
                </span>
              ) : null}
            </li>
          ))}
          {r.steps.length === 0 && <li className="muted small kt-no-steps">{t('ktNoSteps')}</li>}
        </ol>
      )}

      {brandOf && <ProductWindow lib={lib} recipe={r} ingId={brandOf} onClose={() => setBrandOf(null)} />}
      {pop?.kind === 'info' && pop.id && (
        <FloatPanel anchor={pop.el} onClose={() => setPop(null)} className="kt-info" label={ingName(pop.id)}>
          <IngInfo lib={lib} recipe={r} id={pop.id} avoid={avoid} onSwap={(to) => swapTo(pop.id!, to)} />
        </FloatPanel>
      )}
      {pop?.kind === 'more' && pop.id && (
        <FloatPanel anchor={pop.el} onClose={() => setPop(null)} className="kt-menu" label={ingName(pop.id)}>
          {neverAsk ? (
            <div className="kt-never-ask">
              <b>{t('ktNeverAsk', { x: ingName(pop.id) })}</b>
              <span className="muted small">{t('ktNeverHint')}</span>
              <span className="kt-menu-row">
                <Button size="sm" variant="danger" onClick={() => (update({ never: [...new Set([...k.never, pop.id!])] }), setPop(null))}>
                  {t('ktNeverYes')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setNeverAsk(false)}>
                  {t('cancel')}
                </Button>
              </span>
            </div>
          ) : (
            (() => {
              const x = pop.id!;
              const o = originOf(x);
              const choices = swapChoices(r, x, lib.ing, avoid).filter((c) => c !== o);
              const back = o !== x && !avoid.has(o);
              return (
                <>
                  {(choices.length > 0 || back) && <p className="kt-menu-h">{t('ktSwapFor')}</p>}
                  {back && (
                    <button type="button" className="kt-menu-item" onClick={() => swapTo(x, o)}>
                      <IngArt id={o} group={lib.ing.get(o)?.group} size={22} /> {t('ktBackTo', { x: ingName(o) })}
                    </button>
                  )}
                  {choices.map((c) => (
                    <button type="button" key={c} className="kt-menu-item" onClick={() => swapTo(x, c)}>
                      <IngArt id={c} group={lib.ing.get(c)?.group} size={22} /> {ingName(c)}
                    </button>
                  ))}
                  {choices.length === 0 && !back && <p className="muted small kt-menu-note">{t('ktNoSwap')}</p>}
                  <hr />
                  <button type="button" className="kt-menu-item danger" onClick={() => setNeverAsk(true)}>
                    <Icon name="close" size={15} /> {t('ktNeverBtn', { x: ingName(x) })}
                  </button>
                </>
              );
            })()
          )}
        </FloatPanel>
      )}
      {pop?.kind === 'dish' && (
        <FloatPanel anchor={pop.el} onClose={() => setPop(null)} className="kt-menu" label={t('ktMoreOptions')}>
          <button type="button" className="kt-menu-item" onClick={() => (rate(-1), setPop(null))}>
            <Icon name={rated === -1 ? 'check' : 'close'} size={15} /> {rated === -1 ? t('ktShowAgain') : t('ktNotForMe')}
          </button>
          {mine && (
            <>
              <button type="button" className="kt-menu-item" onClick={() => (setEditMine(true), setPop(null))}>
                <Icon name="pen" size={15} /> {t('ktEdit')}
              </button>
              <button type="button" className="kt-menu-item danger" onClick={() => (del('health', mine), onClose())}>
                <Icon name="trash" size={15} /> {t('delete')}
              </button>
            </>
          )}
        </FloatPanel>
      )}
      {pop?.kind === 'plan' && (
        <FloatPanel anchor={pop.el} onClose={() => setPop(null)} className="kt-plan-pop" label={t('ktAddPlan')}>
          <p className="kt-menu-h">{t('ktAddPlan')}</p>
          <div className="kt-chips">
            {Array.from({ length: 7 }, (_, d) => toISODate(addDays(new Date(), d))).map((d) => {
              const on = (k.plan[d] ?? []).includes(id);
              return (
                <button
                  type="button"
                  key={d}
                  className={`kt-chip ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  onClick={() => update({ plan: { ...k.plan, [d]: on ? (k.plan[d] ?? []).filter((x) => x !== id) : [...(k.plan[d] ?? []), id] } })}
                >
                  {dayName(t, d, locale)}
                </button>
              );
            })}
          </div>
        </FloatPanel>
      )}
      {pop?.kind === 'ate' && (
        <FloatPanel anchor={pop.el} onClose={() => setPop(null)} className="kt-ate-pop" label={t('ktHowMuch')}>
          <p className="kt-menu-h">{t('ktHowMuch')}</p>
          <Pills value={portions} onChange={(n) => n && setPortions(n)} label={t('ktHowMuch')} options={[0.5, 1, 1.5, 2].map((n) => ({ value: n, label: mealsText(t, n, locale) }))} />
          <Button size="sm" variant="primary" icon="plus" onClick={eat}>
            {t('ktLogFood')}
          </Button>
        </FloatPanel>
      )}
      {editMine && mine && <MyRecipeEditor lib={lib} item={mine} onClose={() => setEditMine(false)} />}
    </Modal>
  );
}

/** My note on a recipe: a yellow line (tap ✎ to change), or a small "Add a note" link. */
function NoteBox({ text, onSave }: { text: string; onSave: (text: string) => void }) {
  const { t } = useBloom();
  const [edit, setEdit] = useState<string | null>(null);
  if (edit != null)
    return (
      <div className="kt-note edit">
        <textarea
          rows={2}
          value={edit}
          maxLength={300}
          autoFocus
          aria-label={t('ktNote')}
          placeholder={t('ktNoteHint')}
          onChange={(e) => setEdit(e.target.value)}
        />
        <span className="kt-menu-row">
          <Button size="sm" variant="ghost" onClick={() => setEdit(null)}>
            {t('cancel')}
          </Button>
          <Button size="sm" variant="primary" onClick={() => (onSave(edit.trim()), setEdit(null))}>
            {t('save')}
          </Button>
        </span>
      </div>
    );
  if (!text)
    return (
      <button type="button" className="kt-note-add" onClick={() => setEdit('')}>
        <Icon name="note" size={14} /> {t('ktNoteAdd')}
      </button>
    );
  return (
    <button type="button" className="kt-note" onClick={() => setEdit(text)} aria-label={`${t('ktNote')}: ${text}`}>
      <Icon name="note" size={14} />
      <span>
        <b>{t('ktNote')}:</b> {text}
      </span>
      <Icon name="pen" size={13} />
    </button>
  );
}

/** ⓘ: the ingredient in this recipe: amount, its nutrition, per 100 g, what to use instead. */
function IngInfo({ lib, recipe, id, avoid, onSwap }: { lib: Lib; recipe: Recipe; id: string; avoid: Set<string>; onSwap: (to: string) => void }) {
  const { t, locale } = useBloom();
  const { iname } = useNames();
  const i = lib.ing.get(id);
  const g = recipe.ing.find(([x]) => x === id)?.[1] ?? 0;
  const p = i ? per100Of(lib.db, i) : null;
  const f = (v: number) => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString(locale);
  const choices = swapChoices(recipe, id, lib.ing, avoid);
  const n = (v: number) => (p ? (v * g) / 100 : 0);
  return (
    <>
      <div className="kt-info-head">
        <IngArt id={id} group={i?.group} size={40} />
        <div>
          <b>{iname(i, id)}</b>
          {i && <span className={`kt-kosher-tag ${i.kosher}`}>{t(`ktKosher_${i.kosher}` as StringKey)}</span>}
        </div>
      </div>
      <p className="kt-info-line">
        <span className="muted">{t('ktInRecipe')}</span> {amountLabel(t, i, g, locale)}
      </p>
      {p && (
        <p className="kt-info-nut">
          {t('hlKcal', { n: f(n(p.kcal)) })} · {t('ktProtein', { n: f(n(p.protein)) })} · {t('ktCarbsG', { n: f(n(p.carbs)) })} · {t('ktFatG', { n: f(n(p.fat)) })}
        </p>
      )}
      {p && <p className="muted small">{t('ktPer100', { kcal: f(p.kcal), p: f(p.protein) })}</p>}
      {choices.length > 0 && (
        <>
          <p className="kt-menu-h">{t('ktUseInstead')}</p>
          <div className="kt-chips">
            {choices.map((c) => (
              <button type="button" key={c} className="kt-chip" onClick={() => onSwap(c)}>
                <IngArt id={c} group={lib.ing.get(c)?.group} size={18} /> {iname(lib.ing.get(c), c)}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="muted small kt-src">{t(i?.per100 ? 'ktSrcUsda' : 'ktSrcMoh')}</p>
    </>
  );
}

// ---------------------------------------------------------------- cook mode

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.35, 0.7].forEach((at) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.28);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at);
      o.stop(ctx.currentTime + at + 0.3);
    });
    setTimeout(() => void ctx.close(), 1500);
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* no sound */
  }
}

export function CookMode({ lib, recipe, name, onCooked, onClose }: { lib: Lib; recipe: Recipe; name: string; onCooked: () => void; onClose: () => void }) {
  const { t, locale, save } = useBloom();
  const { iname } = useNames();
  // Step -1 = "get ready" (ingredients), steps.length = done / log it.
  const [step, setStep] = useState(-1);
  const [left, setLeft] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [portions, setPortions] = useState<number>(1);
  const [logged, setLogged] = useState(false);
  const s = step >= 0 && step < recipe.steps.length ? recipe.steps[step] : null;
  useEffect(() => {
    setRunning(false);
    setLeft(s?.min ? s.min * 60 : null);
  }, [step, s?.min]);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + (left ?? 0) * 1000;
    const i = setInterval(() => {
      const l = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) {
        setRunning(false);
        beep();
      }
    }, 250);
    return () => clearInterval(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  // Finishing the steps = cooked today ("Cooked N×"; takes it off the shopping list).
  const done = useRef(false);
  useEffect(() => {
    if (step === recipe.steps.length && !done.current) {
      done.current = true;
      onCooked();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  const log = () => {
    save('health', { ...newMeta(), ...recipeFood(lib.db, recipe, lib.ing, portions, new Date(), name) } as HealthFood);
    setLogged(true);
  };
  const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  return (
    <Modal title={name} onClose={onClose} width={640} className="kt-cook">
      <div className="kt-cook-dots" aria-hidden="true">
        {[-1, ...recipe.steps.map((_, i) => i)].map((i) => (
          <i key={i} className={i === step ? 'on' : i < step ? 'done' : ''} />
        ))}
      </div>
      {step === -1 && (
        <div className="kt-cook-body">
          <h3>{t('ktGetReady')}</h3>
          <ul className="kt-ing kt-ing-check">
            {recipe.ing.map(([id, g]) => (
              <li key={id}>
                <label>
                  <input type="checkbox" />
                  <span className="kt-ing-name">{iname(lib.ing.get(id), id)}</span>
                  <span className="kt-ing-amt">{amountLabel(t, lib.ing.get(id), g, locale)}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      {s && (
        <div className="kt-cook-body">
          <p className="kt-cook-n">{t('ktStepN', { n: step + 1, of: recipe.steps.length })}</p>
          <p className="kt-cook-text">{locale.startsWith('he') ? s.he : s.en}</p>
          {left != null && (
            <div className={`kt-cook-timer ${left === 0 ? 'end' : ''}`}>
              <b>{fmt(left)}</b>
              <Button size="sm" variant={running ? 'ghost' : 'primary'} icon={running ? 'clock' : 'play'} onClick={() => setRunning((x) => !x)}>
                {running ? t('ktPause') : left === 0 ? t('ktDoneTimer') : t('ktStartTimer')}
              </Button>
              <Button size="sm" variant="ghost" icon="repeat" onClick={() => (setRunning(false), setLeft((s.min ?? 0) * 60))}>
                {t('ktReset')}
              </Button>
            </div>
          )}
        </div>
      )}
      {step === recipe.steps.length && (
        <div className="kt-cook-body kt-cook-end">
          <StickerArt kind="done" size={56} />
          {logged ? (
            <p className="kt-cook-text">{t('ktLogged')}</p>
          ) : (
            <>
              <p className="kt-cook-text">{t('ktBonAppetit')}</p>
              <p className="muted small">{t('ktHowMuch')}</p>
              <Pills value={portions} onChange={(v) => v && setPortions(v)} label={t('ktHowMuch')} options={[0.5, 1, 1.5, 2].map((v) => ({ value: v, label: mealsText(t, v, locale) }))} />
              <Button variant="primary" icon="plus" onClick={log}>
                {t('ktLogFood')}
              </Button>
            </>
          )}
        </div>
      )}
      <div className="kt-cook-nav">
        <Button variant="ghost" icon="chevronLeft" className="flip-rtl-icon" disabled={step === -1} onClick={() => setStep((x) => x - 1)}>
          {t('prev')}
        </Button>
        <span className="spacer" />
        {step < recipe.steps.length ? (
          <Button variant="primary" onClick={() => setStep((x) => x + 1)}>
            {step === -1 ? t('ktLetsCook') : step === recipe.steps.length - 1 ? t('ktFinish') : t('next')}
          </Button>
        ) : (
          <Button variant="soft" onClick={onClose}>
            {t('close')}
          </Button>
        )}
      </div>
    </Modal>
  );
}


// ---------------------------------------------------------------- my recipe editor

export function IngredientSearch({ lib, onPick, placeholder, exclude = [] }: { lib: Lib; onPick: (i: Ingredient) => void; placeholder: string; exclude?: string[] }) {
  const [q, setQ] = useState('');
  const { iname } = useNames();
  const w = q.trim().toLowerCase();
  const hits = w ? lib.list.filter((i) => !exclude.includes(i.id) && `${i.he} ${i.en}`.toLowerCase().includes(w)).slice(0, 8) : [];
  return (
    <div className="kt-ing-search">
      <div className="kt-search">
        <Icon name="search" size={15} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      </div>
      {hits.length > 0 && (
        <div className="kt-hits">
          {hits.map((i) => (
            <button type="button" key={i.id} onClick={() => (onPick(i), setQ(''))}>
              {iname(i, i.id)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function MyRecipeEditor({ lib, item, onClose }: { lib: Lib; item?: HealthMyRecipe; onClose: () => void }) {
  const { t, save, del } = useBloom();
  const { iname } = useNames();
  const [name, setName] = useState(item?.name ?? '');
  const [servings, setServings] = useState(item?.servings ?? 2);
  const [time, setTime] = useState(item?.time ?? 30);
  const [level, setLevel] = useState<1 | 2 | 3>(item?.level ?? 1);
  const [meal, setMeal] = useState<HealthMyRecipe['meal']>(item?.meal ?? ['lunch', 'dinner']);
  const [ing, setIng] = useState<[string, number][]>(item?.ing ?? []);
  const [steps, setSteps] = useState((item?.steps ?? []).join('\n'));
  const n = sumNutrients(lib.db, ing, lib.ing);
  const per = (v: number) => Math.round(v / Math.max(1, servings));
  const problem = kosherProblem({ ing }, lib.ing);
  const ok = name.trim() && ing.length > 0 && problem !== 'meat+dairy';
  const doSave = () => {
    if (!ok) return;
    save('health', {
      ...(item ?? { ...newMeta(), kind: 'myrecipe' as const }),
      visibility: 'private',
      name: name.trim(),
      servings: Math.max(1, servings),
      time: Math.max(1, time),
      level,
      meal,
      ing,
      steps: steps.split('\n').map((x) => x.trim()).filter(Boolean),
    } as HealthMyRecipe);
    onClose();
  };
  return (
    <Modal
      title={item ? t('ktMyRecipeEdit') : t('ktMyRecipeNew')}
      onClose={onClose}
      width={540}
      className="kt-win kt-my"
      footer={
        <>
          {item && (
            <Button variant="ghost" icon="trash" onClick={() => (del('health', item), onClose())}>
              {t('delete')}
            </Button>
          )}
          <span className="spacer" />
          <Button variant="ghost" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button variant="primary" disabled={!ok} onClick={doSave}>
            {t('save')}
          </Button>
        </>
      }
    >
      <label className="field">
        <span className="field-label">{t('ktRecipeName')}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="kt-my-row">
        <NumBox value={servings} onChange={(v) => v && setServings(Math.round(v))} min={1} max={20} step={1} label={t('ktServingsLabel')} unit={t('ktMeals')} />
        <NumBox value={time} onChange={(v) => v && setTime(Math.round(v))} min={1} max={600} step={5} label={t('ktTime')} unit={t('ktMinShort')} />
      </div>
      <Segmented value={level} onChange={(v) => setLevel(v)} label={t('ktLevel')} options={([1, 2, 3] as const).map((v) => ({ value: v, label: t(`ktLevel_${v}` as StringKey) }))} />
      <div className="kt-chips">
        {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((m) => (
          <button type="button" key={m} className={`kt-chip ${meal.includes(m) ? 'on' : ''}`} aria-pressed={meal.includes(m)} onClick={() => setMeal(meal.includes(m) ? meal.filter((x) => x !== m) : [...meal, m])}>
            {t(`ktF_${m}` as StringKey)}
          </button>
        ))}
      </div>
      <h3 className="kt-h">{t('ktIngredients')}</h3>
      <ul className="kt-ing">
        {ing.map(([id, g], idx) => (
          <li key={id}>
            <span className="kt-ing-name">{iname(lib.ing.get(id), id)}</span>
            <NumBox value={g} onChange={(v) => setIng(ing.map((x, j) => (j === idx ? [id, Math.max(0, v ?? 0)] : x)))} min={0} max={5000} step={5} label={iname(lib.ing.get(id), id)} unit={t('ktG')} />
            <IconButton icon="trash" label={t('delete')} onClick={() => setIng(ing.filter((_, j) => j !== idx))} />
          </li>
        ))}
      </ul>
      <IngredientSearch lib={lib} placeholder={t('ktAddIngredient')} exclude={ing.map(([id]) => id)} onPick={(i) => setIng([...ing, [i.id, i.piece ?? 100]])} />
      {problem === 'meat+dairy' && <p className="kt-warn small">{t('ktMeatDairy')}</p>}
      {ing.length > 0 && (
        <>
          <NutGrid n={{ ...n, kcal: per(n.kcal), protein: per(n.protein), carbs: per(n.carbs), fat: per(n.fat), fiber: per(n.fiber), sugars: per(n.sugars) }} sugars />
          <p className="muted small kt-per">{t('ktPerServing')}</p>
        </>
      )}
      <label className="field">
        <span className="field-label">{t('ktStepsHint')}</span>
        <textarea rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} />
      </label>
    </Modal>
  );
}

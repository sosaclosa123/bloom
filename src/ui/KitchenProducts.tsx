// The ⓘ brand window of a Kitchen ingredient (owner approved demo B, Dec
// 2026): the product this recipe uses, the healthier brand (only when it is
// at least 1 point better) with the real label differences and "Use it",
// every main brand as a tile (its meal calories and the change), the tapped
// brand's nutrition label exactly as printed + its ingredients, and the meal
// with it. "Use it" = that product in every recipe (Kitchen record `brand`,
// follows the account). Logic: src/shared/products.ts (tested).
import { useMemo, useState } from 'react';
import type { StringKey } from '../i18n/strings';
import type { Recipe } from '../data/recipes';
import { recipeNutrition } from '../shared/kitchen';
import { addsOf, gradeOf, healthierThan, listKnown, productFor, productName, productsOf, redOf, whyBetter, withProducts, type LabelN, type Product, type Why } from '../shared/products';
import { Button, Icon, Modal } from './common';
import { Tip } from './healthUi';
import { amountLabel, ProductArt, useKitchen, useNames, type Lib } from './kitchenCore';
import { useBloom } from './store';

type T = ReturnType<typeof useBloom>['t'];

/** "Per 100 g: 18 fewer kcal · less saturated fat (1.8 g vs 3.3 g) · same protein (11 g)" ("Per 100 g drained" for canned fish). */
export function whyText(t: T, why: Why[], locale: string, drained = false): string {
  const f = (v: number) => v.toLocaleString(locale);
  const parts = why.map((w) => {
    const key = `prWhy_${w.k}` as StringKey;
    if ('n' in w) return t(key, { n: f(w.n) });
    if ('b' in w) return t(key, { a: f(w.a), b: f(w.b) });
    if ('a' in w) return t(key, { a: f(w.a) });
    return t(key);
  });
  return parts.length ? t(drained ? 'prPer100WhyDr' : 'prPer100Why', { x: parts.join(' · ') }) : '';
}

/** Pack size "1000 g" / "1 kg" / "1 L" in the reader's language ("1000 גרם"; a bare "1000 g" turned into "g 1000" in Hebrew). */
export function sizeText(t: T, size: string): string {
  const m = /^(\d+(?:\.\d+)?) (g|kg|L|ml)$/.exec(size);
  if (!m) return size;
  const unit = m[2] === 'g' ? t('hlUnitG') : m[2] === 'kg' ? t('hlUnitKg') : m[2] === 'ml' ? t('hlUnitMl') : t('prUnitL');
  return `${m[1]} ${unit}`; // the number as printed on the pack ("1000", not "1,000")
}

/** Small chips: Nutri-Score letter, Israeli red labels, additives (only when the ingredient list is known). */
function ProductChips({ p, lib }: { p: Product; lib: Lib }) {
  const { t } = useBloom();
  const base = lib.baseIng.get(p.ing);
  if (!base) return null;
  const g = gradeOf(p, base);
  const red = redOf(p, base);
  const a = addsOf(p);
  const known = listKnown(p);
  const extra = a.other.length;
  return (
    <span className="pr-chips">
      {g && (
        <Tip text={t('prNutriTip')}>
          <span className={`pr-ns g-${g.grade}`}>{t('prNutri', { g: g.grade.toUpperCase() })}</span>
        </Tip>
      )}
      {red.map((r) => (
        <span key={r} className="hl-red">
          {t(`hlRed_${r}` as StringKey)}
        </span>
      ))}
      {known && p.adds.length === 0 && <span className="pr-chip good">{t('prNoAdds')}</span>}
      {known && a.colors.length > 0 && <span className="pr-chip warn" title={a.colors.join(', ')}>{t('prColors')}</span>}
      {known && a.sweeteners.length > 0 && <span className="pr-chip warn" title={a.sweeteners.join(', ')}>{t('prSweet')}</span>}
      {known && a.preservatives.length > 0 && <span className="pr-chip warn" title={a.preservatives.join(', ')}>{t('prPres')}</span>}
      {known && extra > 0 && <span className="pr-chip" title={a.other.join(', ')}>{extra === 1 ? t('prAdds1') : t('prAddsN', { n: extra })}</span>}
    </span>
  );
}

/** The product's nutrition label exactly as printed (per 100 g, or per 100 ml for drinks), its ingredients and where the numbers come from. */
function ProductLabel({ p, lib }: { p: Product; lib: Lib }) {
  const { t, locale } = useBloom();
  const { he } = useNames();
  const n = p.n;
  const f = (v: number) => (Math.round(v * 100) / 100).toLocaleString(locale); // as printed (3.25 stays 3.25)
  const gr = (v: number) => `${f(v)} ${t('hlGramsUnit')}`;
  const no = new Set(p.notPrinted ?? []);
  const rows: [string, string, boolean?, (keyof LabelN)?][] = [
    [t('hlLblProtein'), gr(n.protein), false, 'protein'],
    [t('hlLblCarbs'), gr(n.carbs), false, 'carbs'],
    [t('hlLblSugars'), gr(n.sugars), true, 'sugars'],
    [t('hlLblFat'), gr(n.fat), false, 'fat'],
    [t('hlLblSatFat'), gr(n.satFat), true, 'satFat'],
    [t('hlLblSodium'), t('prMg', { n: Math.round(n.sodium).toLocaleString(locale) }), false, 'sodium'],
    ...(n.fiber && !no.has('fiber') ? [[t('hlLblFiber'), gr(n.fiber)] as [string, string]] : []),
  ];
  const ingText = he ? p.ingHe : p.ingEn;
  return (
    <div className="hl-label pr-label">
      <div className="hl-label-head">
        <div>
          <b className="hl-label-name" dir="auto">
            {productName(p, lib.brands, he)}
          </b>
          <span className="hl-label-sub">{t(p.perMl ? 'hlLblPer100ml' : p.drained ? 'prLblPer100dr' : 'hlLblPer100')}</span>
        </div>
        {p.size && <span className="hl-label-amt">{sizeText(t, p.size)}</span>}
      </div>
      <div className="hl-label-cal">
        <span>{t('hlLblCalories')}</span>
        <b>{Math.round(n.kcal).toLocaleString(locale)}</b>
      </div>
      <dl className="hl-label-rows">
        {rows.map(([label, v, sub, key]) => (
          <div key={label} className={sub ? 'sub' : ''}>
            <dt>{label}</dt>
            {key && no.has(key) ? (
              <dd className="muted" title={t('prNotPrinted')}>
                —
              </dd>
            ) : (
              <dd>{v}</dd>
            )}
          </div>
        ))}
      </dl>
      <div className="hl-label-marks">
        <ProductChips p={p} lib={lib} />
      </div>
      <p className="pr-ing small">
        <b>{t('prIngredients')}</b> {ingText || <span className="muted">{t('prIngUnknown')}</span>}
      </p>
      <span className="hl-label-src">{t('prSource', { d: new Date(p.checked).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }), s: t(p.photos === 'gs1' ? 'prSrcGs1' : 'prSrcOff') })}</span>
    </div>
  );
}

/** The brand window for one ingredient of a recipe (`recipe` = the version on screen: my swaps + meals). */
export function ProductWindow({ lib, recipe, ingId, onClose }: { lib: Lib; recipe: Recipe; ingId: string; onClose: () => void }) {
  const { t, locale, toast } = useBloom();
  const { k, update } = useKitchen();
  const { he, iname } = useNames();
  const list = productsOf(lib.products, ingId);
  const base = lib.baseIng.get(ingId);
  const cur = productFor(lib.products, lib.defaults, lib.picks, ingId);
  const [sel, setSel] = useState(cur?.id ?? '');
  // The dish per meal with each brand (the rest of the dish stays as it is).
  const meal = useMemo(
    () => new Map(list.map((p) => [p.id, recipeNutrition(lib.db, recipe, withProducts(lib.baseIng, lib.products, lib.defaults, { ...lib.picks, [ingId]: p.id })).serving])),
    [list, lib, recipe, ingId],
  );
  if (!cur || !base) return null;
  const better = healthierThan(list, cur, base);
  const selP = list.find((p) => p.id === sel) ?? cur;
  const name = (p: Product) => productName(p, lib.brands, he);
  const brandOf = (p: Product) => lib.brands[p.brand]?.[he ? 'he' : 'en'] ?? p.brand;
  const ing = lib.ing.get(ingId);
  const g = recipe.ing.find(([x]) => x === ingId)?.[1] ?? 0;
  const per100 = (p: Product) => t(p.perMl ? 'prPer100ml' : p.drained ? 'prPer100dr' : 'prPer100', { kcal: Math.round(p.n.kcal).toLocaleString(locale), p: (Math.round(p.n.protein * 10) / 10).toLocaleString(locale) });
  const kcalOf = (p: Product) => Math.round(meal.get(p.id)?.kcal ?? 0);
  const use = (p: Product) => {
    const brand = { ...(k.brand ?? {}) };
    if (p.id === (lib.defaults[ingId] ?? list[0].id)) delete brand[ingId];
    else brand[ingId] = p.id;
    update({ brand });
    setSel(p.id);
    toast(t('prUsing', { x: name(p) }));
  };
  const m = meal.get(selP.id);
  const r0 = (v: number) => Math.round(v).toLocaleString(locale);
  const footer = (
    <>
      <span className="pr-meal">
        <span className="muted">{t('prMealWith', { x: name(selP) })}</span> <b>{t('hlKcal', { n: r0(m?.kcal ?? 0) })}</b>
        <span className="muted"> · {t('ktProtein', { n: r0(m?.protein ?? 0) })} · {t('ktCarbsG', { n: r0(m?.carbs ?? 0) })} · {t('ktFatG', { n: r0(m?.fat ?? 0) })}</span>
      </span>
      {selP.id === cur.id ? (
        <span className="pr-inuse">
          <Icon name="check" size={14} /> {t('prInUse')}
        </span>
      ) : (
        <Button size="sm" variant="primary" onClick={() => use(selP)}>
          {t('prUseIt')}
        </Button>
      )}
    </>
  );
  return (
    <Modal title={iname(ing, ingId)} onClose={onClose} width={620} className="pr-win" footer={footer}>
      <p className="muted small pr-sub">{t('prAmount', { a: amountLabel(t, ing, g, locale), b: amountLabel(t, ing, g / Math.max(1, recipe.servings), locale) })}</p>
      <div className="pr-cur">
        <ProductArt id={cur.id} size={84} />
        <div className="pr-cur-text">
          <span className="muted small">{t('prInRecipe')}</span>
          <b>{name(cur)}</b>
          <span className="muted small">{per100(cur)}</span>
          <ProductChips p={cur} lib={lib} />
        </div>
      </div>
      {better && (
        <div className="pr-better">
          <ProductArt id={better.id} size={56} />
          <div className="pr-better-text">
            <b>{t('prHealthier', { x: name(better) })}</b>
            <span className="small">{whyText(t, whyBetter(better, cur, base), locale, cur.drained)}</span>
          </div>
          <Button size="sm" variant="primary" onClick={() => use(better)}>
            {t('prUseIt')}
          </Button>
        </div>
      )}
      <p className="kt-menu-h pr-all">{t('prAllBrands')}</p>
      <div className="pr-tiles">
        {list.map((p) => {
          const d = kcalOf(p) - kcalOf(cur);
          return (
            <button type="button" key={p.id} className={`pr-tile${p.id === sel ? ' sel' : ''}`} aria-pressed={p.id === sel} onClick={() => setSel(p.id)}>
              {p.id === cur.id ? (
                <span className="pr-badge in">{t('prBadgeIn')}</span>
              ) : p.id === better?.id ? (
                <span className="pr-badge better">{t('prBadgeBetter')}</span>
              ) : null}
              <ProductArt id={p.id} size={58} />
              <b className="pr-tile-brand">{brandOf(p)}</b>
              <span className="pr-tile-name">{he ? p.he : p.en}</span>
              <span className="pr-tile-kcal">{t('hlKcal', { n: Math.round(p.n.kcal).toLocaleString(locale) })}</span>
              <span className="pr-tile-meal">
                {t('prMealKcal', { n: kcalOf(p).toLocaleString(locale) })}
                {d !== 0 && (
                  <span className="pr-diff">
                    {' '}
                    (<bdi dir="ltr">{d > 0 ? '+' : '−'}{Math.abs(d).toLocaleString(locale)}</bdi>)
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <ProductLabel p={selP} lib={lib} />
    </Modal>
  );
}

// The offline Israeli food list (Ministry of Health national nutrition
// database). It's large, so it's loaded only when Food or Kitchen needs it.
import type { FoodsIL } from '../shared/food';

let ilCache: Promise<FoodsIL> | null = null;
export function loadFoodsIL(): Promise<FoodsIL> {
  ilCache ??= import('../data/foods-il.json').then((m) => m.default as unknown as FoodsIL);
  return ilCache;
}

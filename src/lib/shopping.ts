// One recipe's shopping list: what you'd put in the trolley (whole packs) at each store, and the store with the lowest total.
// Same rules as the planner (src/pages/planner.astro): pantry things (oil, salt, spices) are listed but not counted.
import book from '../data/pricebook.json';
import { type Recipe } from './data';
import { states } from './stores';

type Book = { pack_slack: number; items: Record<string, { pantry: boolean; stores: Record<string, { product: string; pack_g: number; price: number; url: string }> }> };
const B = book as unknown as Book;

export type Line = { amount: string; label: string; item: string; optional: boolean; pantry: boolean; repeat: boolean };
export type StoreList = { id: string; total: number; items: Record<string, [price: number, packs: number]> };

export function shoppingList(r: Recipe): { lines: Line[]; stores: StoreList[] } {
  const need = new Map<string, number>();
  for (const i of r.ingredients) if (!i.optional) need.set(i.item, (need.get(i.item) ?? 0) + i.grams);
  const seen = new Set<string>();
  const lines = r.ingredients.map((i) => {
    const repeat = seen.has(i.item);
    seen.add(i.item);
    return { amount: i.amount, label: i.label, item: i.item, optional: i.optional, pantry: !!B.items[i.item]?.pantry, repeat };
  });
  const ids = states().flatMap((s) => s.ids).filter((id) => (r.stores as Record<string, unknown>)[id]);
  const stores = ids.map((id) => {
    const items: StoreList['items'] = {};
    let total = 0;
    for (const [item, grams] of need) {
      const b = B.items[item], p = b?.stores[id];
      if (!p || !p.price || b.pantry) continue;
      const packs = Math.max(1, Math.ceil(grams / p.pack_g - B.pack_slack));
      items[item] = [Math.round(packs * p.price * 100) / 100, packs];
      total += packs * p.price;
    }
    return { id, total: Math.round(total * 100) / 100, items };
  }).sort((a, b) => a.total - b.total);
  return { lines, stores };
}

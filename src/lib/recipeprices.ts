// $ per gram for the recipe calculator, for each store and for a typical one (the middle price). Build time only.
import { dayStores } from './dayprices';
import { pricesAt } from './basket';
import { foods } from './recipe';
const wanted = [...new Set(foods.map((f) => f.i).filter(Boolean))] as string[];
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
export const recipePrices: Record<string, Record<string, number>> = Object.fromEntries(dayStores.map((id) => {
  const at = pricesAt(id);
  return [id, Object.fromEntries(wanted.flatMap((i) => { const p = at.get(i); return p ? [[i, +(p.price / p.g).toFixed(6)]] : []; }))];
}));
recipePrices.typical = Object.fromEntries(wanted.map((i) => [i, dayStores.map((s) => recipePrices[s][i]).filter((x) => x !== undefined)] as const).filter(([, v]) => v.length >= 5).map(([i, v]) => [i, +med(v).toFixed(6)]));
export const missingItems = wanted.filter((i) => recipePrices.typical[i] === undefined);

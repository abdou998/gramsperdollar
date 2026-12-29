// Prices ($ per gram) and nutrition for dayplan.ts, from our own store prices. Build time only.
import fs from 'node:fs';
import path from 'node:path';
import { rankStores, storeRank } from './data';
import { UNITS, type DayFood } from './dayplan';
const nut = new Map(fs.readFileSync(path.join(process.cwd(), 'data', 'nutrition.csv'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).slice(1)
  .map((l) => l.split(',')).map((c) => [c[0], { p: Number(c[1]), kcal: Number(c[2]) }]));
export const dayFoods: DayFood[] = UNITS.map((u) => ({ ...u, ...nut.get(u.item)! }));
const items = new Set(UNITS.map((u) => u.item));
export const dayStores = rankStores().filter((id) => storeRank(id).length >= 10);
export const dayPrices: Record<string, Record<string, number>> = Object.fromEntries(dayStores.map((id) =>
  [id, Object.fromEntries(storeRank(id).filter((r) => items.has(r.item)).map((r) => [r.item, +(r.price / r.pack_g).toFixed(6)]))]));
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
/** The middle price of each food across the stores we track. */
dayPrices.typical = Object.fromEntries([...items].map((i) => [i, dayStores.map((s) => dayPrices[s][i]).filter(Boolean)] as const)
  .filter(([, v]) => v.length >= 5).map(([i, v]) => [i, +med(v).toFixed(6)]));

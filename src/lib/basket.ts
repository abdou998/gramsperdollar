// Whole-grocery price comparison between two stores in the SAME city (never across cities).
// Reads data/prices.csv at build time. Compares the price of the same amount, and leaves out pairs that aren't a fair match.
import fs from 'node:fs';
import path from 'node:path';
import book from '../data/pricebook.json';
import { storeInfo, checkedSpan } from './data';

type P = { item: string; product: string; g: number; price: number; checked: string; swap: boolean };
function parse(line: string): string[] {
  const out: string[] = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  return [...out, cur];
}
const [head, ...lines] = fs.readFileSync(path.join(process.cwd(), 'data', 'prices.csv'), 'utf8').trim().split(/\r?\n/).map(parse);
const col = (r: string[], k: string) => r[head.indexOf(k)] ?? '';
/** Every priced item at one store. */
export function pricesAt(id: string): Map<string, P> {
  const { store, market } = storeInfo(id);
  return new Map(lines.filter((r) => col(r, 'store') === store && col(r, 'market') === market).map((r) => [col(r, 'item'), {
    item: col(r, 'item'), product: col(r, 'product'), g: Number(col(r, 'pack_g')), price: Number(col(r, 'price_usd')), checked: col(r, 'checked'), swap: !!col(r, 'unranked').trim(),
  }]));
}

const NAMES: Record<string, string> = {
  'egg whole': 'Eggs', 'milk whole': 'Whole milk', 'lemon juice and zest': 'Lemons', 'tuna canned light drained': 'Canned light tuna', 'chicken canned': 'Canned chicken breast',
  'greek yogurt plain nonfat': 'Greek yogurt (nonfat)', 'butter salted': 'Salted butter', 'black beans dry': 'Black beans (dry)', 'black beans canned': 'Black beans (canned)',
  'chicken thigh boneless': 'Chicken thighs (boneless)', 'chicken breast': 'Chicken breast (boneless)', 'shrimp raw': 'Shrimp (frozen)', 'tofu firm': 'Tofu (extra firm)', 'ground turkey 93': 'Ground turkey 93/7',
  'diced tomatoes canned': 'Diced tomatoes (canned)', 'potatoes russet': 'Russet potatoes', 'mustard yellow': 'Yellow mustard', 'cumin ground': 'Ground cumin', 'cinnamon ground': 'Ground cinnamon',
  'spinach fresh': 'Spinach', 'cilantro fresh': 'Cilantro', 'parsley fresh': 'Parsley', 'mint fresh': 'Mint', 'rosemary fresh': 'Rosemary', 'parmesan grated': 'Grated parmesan', 'whole fish': 'Whole tilapia (frozen)',
  'pork loin': 'Pork loin', 'onion': 'Yellow onions', 'banana': 'Bananas', 'avocado': 'Avocados', 'tomato': 'Tomatoes', 'cucumber': 'Cucumbers', 'sweet potato': 'Sweet potatoes',
};
export const groceryName = (item: string) => NAMES[item] ?? item.charAt(0).toUpperCase() + item.slice(1);
const EACH = new Set(['cucumber', 'red bell pepper', 'yellow bell pepper', 'green bell pepper', 'avocado', 'garlic', 'lemon juice and zest', 'cilantro fresh', 'parsley fresh']);
const EACH_G: Record<string, number> = { cucumber: 300, avocado: 150, garlic: 40, 'lemon juice and zest': 50, 'cilantro fresh': 60, 'parsley fresh': 60 };
/** The amount a price is shown for: a dozen eggs, a gallon of milk, one pepper, an ounce of spice, otherwise a pound. */
function unit(item: string, aisle: string): [grams: number, label: string] {
  if (item === 'egg whole') return [600, 'dozen'];
  if (item === 'milk whole') return [3900, 'gallon'];
  if (item === 'olive oil') return [457, '17 fl oz'];
  if (EACH.has(item)) return [EACH_G[item] ?? 119, 'each'];
  if (/spice/i.test(aisle) || ['rosemary fresh', 'mint fresh', 'baking powder'].includes(item)) return [28.35, 'oz'];
  return [453.6, 'lb'];
}

const med = (a: number[]) => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export type BasketRow = { item: string; name: string; aisle: string; unit: string; a: number; b: number; ratio: number; winner: 'a' | 'b' | null; amount: number; saving: number; pa: P; pb: P };
/** skip: items that aren't the same thing at both stores (say why next to the call). */
export function compareBasket(a: string, b: string, skip: string[] = []) {
  const [A, B] = [pricesAt(a), pricesAt(b)];
  const items = book.items as Record<string, { aisle: string }>;
  const rows: BasketRow[] = [];
  let left = 0;
  for (const [item, x] of A) {
    const y = B.get(item);
    if (!y || !x.price || !y.price) continue;
    const note = `${x.product} | ${y.product}`;
    const unfair = x.swap || y.swap || skip.includes(item) || /swap|closest|no [^)]{0,30}at this store|instead|blend, not|no Great V/i.test(note)
      || /organic/i.test(x.product) !== /organic/i.test(y.product);
    if (unfair) { left++; continue; }
    const aisle = items[item]?.aisle ?? 'Other';
    const [g, label] = unit(item, aisle);
    const ua = x.price / x.g, ub = y.price / y.g, ratio = ua / ub;
    rows.push({ item, name: groceryName(item), aisle, unit: label, a: ua * g, b: ub * g, ratio, winner: ratio < 0.99 ? 'a' : ratio > 1.01 ? 'b' : null, amount: (x.g + y.g) / 2, saving: Math.abs(ua - ub) * (x.g + y.g) / 2, pa: x, pb: y });
  }
  const cost = (rs: BasketRow[], k: 'pa' | 'pb') => rs.reduce((t, r) => t + r[k].price / r[k].g * r.amount, 0);
  const aisles = (book.aisle_order as string[]).map((name) => {
    const rs = rows.filter((r) => r.aisle === name).sort((p, q) => p.name.localeCompare(q.name));
    return { name, rows: rs, a: cost(rs, 'pa'), b: cost(rs, 'pb') };
  }).filter((g) => g.rows.length);
  return {
    rows, aisles, left, typical: med(rows.map((r) => r.ratio)), total: { a: cost(rows, 'pa'), b: cost(rows, 'pb') },
    wins: { a: rows.filter((r) => r.winner === 'a').length, b: rows.filter((r) => r.winner === 'b').length, tie: rows.filter((r) => !r.winner).length },
    checked: { a: checkedSpan(rows.map((r) => r.pa.checked)), b: checkedSpan(rows.map((r) => r.pb.checked)) },
  };
}

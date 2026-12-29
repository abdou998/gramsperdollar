// The cheapest practical way to reach a protein target in one day. Used at build time (static answers) and in the browser (the calculator).
// Rule: take the food with the most protein per $1, in normal portions, up to a sensible daily limit, then the next one, until the target is met.
// The limits are our own judgment, so nobody is told to eat a pound of dry beans. Canned tuna and shrimp are left out: tuna isn't an every-day food (mercury).
export type Diet = 'any' | 'vegetarian' | 'vegan';
export type DayFood = { item: string; name: string; p: number; kcal: number; step: number; unit: string; per: number; max: number; veg: number; kind: 'meat' | 'dairy' | 'plant' };
export type DayRow = { item: string; name: string; amount: string; grams: number; protein: number; cost: number; kcal: number };
type Unit = Omit<DayFood, 'p' | 'kcal'>;
// step = grams in one step; per = units in one step (0.25 cup, 1 oz...); max / veg = most steps in a day (any diet / vegetarian and vegan). Cup weights: USDA.
export const UNITS: Unit[] = [
  { item: 'chicken breast', name: 'chicken breast, raw', step: 28.35, unit: 'oz', per: 1, max: 14, veg: 0, kind: 'meat' },
  { item: 'pork loin', name: 'pork loin, raw', step: 56.7, unit: 'oz', per: 2, max: 5, veg: 0, kind: 'meat' },
  { item: 'chicken thigh boneless', name: 'boneless chicken thighs, raw', step: 56.7, unit: 'oz', per: 2, max: 5, veg: 0, kind: 'meat' },
  { item: 'ground turkey 93', name: 'ground turkey, raw', step: 56.7, unit: 'oz', per: 2, max: 4, veg: 0, kind: 'meat' },
  { item: 'egg whole', name: 'large egg', step: 50, unit: '', per: 1, max: 4, veg: 4, kind: 'dairy' },
  { item: 'milk whole', name: 'whole milk', step: 122, unit: 'cup', per: 0.5, max: 4, veg: 4, kind: 'dairy' },
  { item: 'greek yogurt plain nonfat', name: 'nonfat Greek yogurt', step: 122.5, unit: 'cup', per: 0.5, max: 3, veg: 3, kind: 'dairy' },
  { item: 'cottage cheese', name: 'cottage cheese', step: 113, unit: 'cup', per: 0.5, max: 2, veg: 2, kind: 'dairy' },
  { item: 'whey protein isolate', name: 'whey isolate', step: 30, unit: 'scoop', per: 1, max: 2, veg: 2, kind: 'dairy' },
  { item: 'black beans dry', name: 'dry black beans', step: 48.5, unit: 'cup', per: 0.25, max: 1, veg: 3, kind: 'plant' },
  { item: 'red lentils', name: 'dry red lentils', step: 48, unit: 'cup', per: 0.25, max: 1, veg: 2, kind: 'plant' },
  { item: 'tofu firm', name: 'extra firm tofu', step: 99, unit: 'block', per: 0.25, max: 0, veg: 4, kind: 'plant' },
  { item: 'peanut butter', name: 'peanut butter', step: 16, unit: 'tbsp', per: 1, max: 0, veg: 3, kind: 'plant' },
  { item: 'rolled oats', name: 'rolled oats', step: 40.5, unit: 'cup', per: 0.5, max: 0, veg: 2, kind: 'plant' },
  { item: 'frozen peas', name: 'frozen peas', step: 67, unit: 'cup', per: 0.5, max: 0, veg: 2, kind: 'plant' },
];
const FR: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾' };
const qty = (n: number) => { const w = Math.floor(n), f = FR[String(n - w)] ?? ''; return w ? `${w}${f}` : f; };
const label = (f: DayFood, k: number) => { const n = k * f.per;
  return f.unit === '' ? `${n} ${f.name}${n > 1 ? 's' : ''}` : `${qty(n)} ${f.unit}${n > 1 && !['oz', 'tbsp'].includes(f.unit) ? 's' : ''} ${f.name}`; };

/** price: $ per gram of each food at the store. */
export function dayPlan(foods: DayFood[], price: Record<string, number>, target: number, diet: Diet = 'any') {
  const rows: DayRow[] = []; let got = 0;
  const ok = foods.filter((f) => price[f.item] && (diet === 'any' || f.kind === 'plant' || (diet === 'vegetarian' && f.kind === 'dairy')))
    .sort((a, b) => b.p / price[b.item] - a.p / price[a.item]);
  for (const f of ok) {
    if (got >= target - 0.5) break;
    const per = f.step / 100 * f.p, k = Math.min(diet === 'any' ? f.max : f.veg, Math.ceil((target - 0.5 - got) / per));
    if (k <= 0) continue;
    const grams = k * f.step; got += k * per;
    rows.push({ item: f.item, name: f.name, amount: label(f, k), grams: Math.round(grams), protein: k * per, cost: grams * price[f.item], kcal: grams / 100 * f.kcal });
  }
  const sum = (k: 'protein' | 'cost' | 'kcal') => rows.reduce((a, r) => a + r[k], 0);
  return { rows, protein: sum('protein'), cost: sum('cost'), kcal: sum('kcal'), short: got < target - 0.5 };
}

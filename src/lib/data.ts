import recipes from '../data/recipes.json';
import plans from '../data/plans.json';

export type Recipe = (typeof recipes)[number];
export type Plan = (typeof plans)[number];

import { DEFAULT_STORE, priceBasis, storeInfo as storeInfoShort } from './stores';
export { storeInfo, storeLabel, priceBasis, rankUrl, states, stateSlug, allStoreIds, DEFAULT_STORE } from './stores';
/** The store used where a page shows a single price (recipe cards, lists). */
export const STORE = DEFAULT_STORE;
export const PRICE_BASIS = priceBasis(DEFAULT_STORE);

export function getRecipe(slug: string): Recipe {
  const r = recipes.find((x) => x.slug === slug);
  if (!r) throw new Error(`Unknown recipe "${slug}". Add data/recipes/${slug}.toml and run tools/mealmath.py.`);
  return r;
}

export function getPlan(slug: string): Plan {
  const p = plans.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown plan "${slug}". Add data/plans/${slug}.toml and run tools/mealmath.py.`);
  return p;
}

export function allRecipes(): Recipe[] {
  return recipes;
}

type StoreStats = { cost_per_serving: number; protein_g_per_dollar: number | null; prices_checked: string | null; breakdown?: any[] };
/** The store a recipe is shown at by default: the one where it gives the most protein per $1
 *  (only stores that sell every ingredient). Same rule as the homepage leaderboard. */
export function homeStore(r: Recipe): string | undefined {
  const st = r.stores as Record<string, StoreStats>;
  return Object.keys(st).sort((a, b) => (st[b].protein_g_per_dollar ?? 0) - (st[a].protein_g_per_dollar ?? 0))[0];
}
/** Numbers for a recipe at one store. Without a store: at its home store (see homeStore). */
export function storeStats(r: Recipe, store?: string): StoreStats | undefined {
  const id = store ?? homeStore(r);
  return id ? (r.stores as Record<string, StoreStats>)[id] : undefined;
}
/** "Aldi, Houston" */
export const storeShort = (id: string) => `${storeInfoShort(id).store}, ${storeInfoShort(id).city}`;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-10" -> "October 2026" */
export function monthLabel(ym: string | null | undefined): string {
  if (!ym) return '';
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export const usd = (n: number) => `$${n.toFixed(2)}`;
export const num = (n: number) => n.toLocaleString('en-US');

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

// ---- Cheapest-protein rankings (built by tools/mealmath.py from data/protein_sources.csv) ----
import rank from '../data/protein_rank.json';
export type RankRow = (typeof rank)[keyof typeof rank][number];
export const rankStores = (): string[] => Object.keys(rank);
export const storeRank = (store: string): RankRow[] => (rank as Record<string, RankRow[]>)[store] ?? [];
/** Lean = at least half the calories come from protein. */
export function leanness(share: number | null): { key: 'lean' | 'balanced' | 'carbfat'; label: string } {
  if (share == null) return { key: 'balanced', label: '' };
  if (share >= 0.5) return { key: 'lean', label: 'Lean protein' };
  if (share >= 0.25) return { key: 'balanced', label: 'Protein plus fat or carbs' };
  return { key: 'carbfat', label: 'Mostly carbs or fat' };
}

// ---- Store filters (homepage): "All stores", each state with 2+ stores, each store ----
import { states as _states, storeInfo as _info } from './stores';
export type View = { key: string; label: string; ids: string[]; group?: string };
export function storeViews(): View[] {
  const st = _states().map((s) => ({ ...s, ids: s.ids.filter((id) => storeRank(id).length >= 10) })).filter((s) => s.ids.length);
  const all: View = { key: 'all', label: 'All stores', ids: st.flatMap((s) => s.ids) };
  return [all, ...st.flatMap((s) => [
    ...(s.ids.length > 1 ? [{ key: s.slug, label: `All ${s.state} stores`, ids: s.ids, group: s.state }] : []),
    ...s.ids.map((id) => ({ key: id, label: `${_info(id).store}, ${_info(id).city}`, ids: [id], group: s.state })),
  ])];
}
/** Best protein per dollar for each food across the given stores, with the store that has it. */
export function bestFoods(ids: string[]): (RankRow & { store: string })[] {
  const best = new Map<string, RankRow & { store: string }>();
  for (const id of ids) for (const r of storeRank(id)) {
    const cur = best.get(r.item);
    if (!cur || r.protein_per_dollar > cur.protein_per_dollar) best.set(r.item, { ...r, store: id });
  }
  return [...best.values()].sort((a, b) => b.protein_per_dollar - a.protein_per_dollar);
}
/** Each recipe at its best-value store among the given stores (only stores that sell every ingredient). */
export function bestRecipes(ids: string[]) {
  return allRecipes().flatMap((r) => {
    const opts = ids.map((id) => ({ id, s: storeStats(r, id) })).filter((x) => x.s?.protein_g_per_dollar);
    if (!opts.length) return [];
    const b = opts.sort((a, c) => c.s.protein_g_per_dollar! - a.s.protein_g_per_dollar!)[0];
    return [{ r, s: b.s, store: b.id }];
  }).sort((a, b) => b.s.protein_g_per_dollar! - a.s.protein_g_per_dollar!);
}

/** Foods ranked at 2+ of the given stores, with each store's protein per $1, best first.
 *  `winner` is the store id with the most protein per $1, or null on a tie. */
export function compareStores(ids: string[]) {
  const rows = new Map<string, { item: string; name: string; group: string; vals: Record<string, number>; winner: string | null }>();
  for (const id of ids) for (const r of storeRank(id)) {
    if (!rows.has(r.item)) rows.set(r.item, { item: r.item, name: r.name, group: r.group, vals: {}, winner: null });
    rows.get(r.item)!.vals[id] = r.protein_per_dollar;
  }
  const out = [...rows.values()].filter((x) => Object.keys(x.vals).length >= 2);
  for (const row of out) {
    const best = Math.max(...Object.values(row.vals));
    const top = Object.keys(row.vals).filter((k) => row.vals[k] === best);
    row.winner = top.length === 1 ? top[0] : null;
  }
  return out.sort((a, b) => Math.max(...Object.values(b.vals)) - Math.max(...Object.values(a.vals)));
}
/** How many foods each store wins, plus ties. */
export function compareTally(ids: string[]) {
  const rows = compareStores(ids);
  const wins = ids.map((id) => ({ id, n: rows.filter((r) => r.winner === id).length })).sort((a, b) => b.n - a.n);
  return { rows, wins, ties: rows.filter((r) => !r.winner).length };
}

/** The Google title for a recipe page: "<search name>: 50 g Protein for $1.55" (price at its best-value store),
 *  shortened to "<search name> (50 g Protein)" if that would pass 60 characters. */
export function recipeTitle(r: Recipe): string {
  const name = (r as any).seo_name ?? r.name;
  const p = Math.round(r.protein_g_per_serving);
  const s = storeStats(r);
  const full = s ? `${name}: ${p} g Protein for ${usd(s.cost_per_serving)}` : '';
  if (full && full.length <= 60) return full;
  const mid = `${name} (${p} g Protein)`;
  return mid.length <= 60 ? mid : name;
}

/** States with their own page (/cheapest-protein/<state>): 2+ stores with rankings, so there's a real comparison. */
export function statePages() {
  return _states().map((s) => ({ ...s, ids: s.ids.filter((id) => storeRank(id).length >= 10) })).filter((s) => s.ids.length >= 2);
}
/** Where a state links to: its own page when it has one, else the hub section. */
export const stateUrl = (slug: string) => statePages().some((s) => s.slug === slug) ? `/cheapest-protein/${slug}` : `/cheapest-protein#${slug}`;

// Store league table: for each store, the median of (its protein per $1 ÷ the median of other stores) over the foods
// nearly every store sells. 1.10 = 10% more protein per dollar than a typical store we track.
export function storeIndex() {
  const all = rankStores().filter((x) => storeRank(x).length >= 10);
  const maps = new Map(all.map((x) => [x, new Map(storeRank(x).map((r) => [r.item, r.protein_per_dollar]))]));
  const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  return all.map((id) => {
    const rs = [...maps.get(id)!.entries()].map(([item, v]) => {
      const o = all.filter((x) => x !== id).map((x) => maps.get(x)!.get(item)).filter((y): y is number => y != null);
      return o.length >= all.length - 2 ? v / med(o) : null;
    }).filter((x): x is number => x != null);
    return rs.length >= 8 ? { id, idx: med(rs), n: rs.length } : null;
  }).filter((x): x is { id: string; idx: number; n: number } => x != null).sort((a, b) => b.idx - a.idx);
}

/** Month range for a set of price checks: "November 2026", "October to December 2026". */
export function checkedSpan(months: (string | null | undefined)[]): string {
  const m = [...new Set(months.filter((x): x is string => !!x))].sort();
  if (!m.length) return '';
  const [a, b] = [monthLabel(m[0]), monthLabel(m.at(-1))];
  if (a === b) return a;
  const [am, ay] = a.split(' '), by = b.split(' ')[1];
  return ay === by ? `${am} to ${b}` : `${a} to ${b}`;
}

/** Every food across all the stores we price: the typical (median) store, plus the cheapest and dearest one.
 *  Only foods sold at 5+ stores. Best protein per $1 first. Used by /cheapest-protein-sources. */
export function typicalFoods() {
  const ids = rankStores().filter((x) => storeRank(x).length >= 10);
  const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const by = new Map<string, (RankRow & { store: string })[]>();
  for (const id of ids) for (const r of storeRank(id)) by.set(r.item, [...(by.get(r.item) ?? []), { ...r, store: id }]);
  return [...by.values()].filter((v) => v.length >= 5).map((v) => {
    const s = [...v].sort((a, b) => b.protein_per_dollar - a.protein_per_dollar);
    const ppd = med(s.map((r) => r.protein_per_dollar));
    const share = s[0].protein_share;
    return {
      item: s[0].item, name: s[0].name, group: s[0].group, share, stores: s.length,
      ppd, cost30: 30 / ppd, best: s[0], worst: s.at(-1)!,
      kcal30: share ? Math.round(120 / share / 10) * 10 : null, // 30 g of protein = 120 kcal of protein
    };
  }).sort((a, b) => b.ppd - a.ppd);
}

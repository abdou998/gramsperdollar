// What kind of dish a recipe is, for icons and browsing: the meal (breakfast, lunch...), the main protein
// (worked out from the price data: the ingredient that gives the most protein) and whether it's vegetarian.
import { storeStats, type Recipe } from './data';

export type Kind = { key: string; label: string; icon: string };

export const MEALS: Record<string, Kind> = {
  breakfast: { key: 'breakfast', label: 'Breakfast', icon: 'sunrise' },
  lunch: { key: 'lunch', label: 'Lunch', icon: 'sun' },
  dinner: { key: 'dinner', label: 'Dinner', icon: 'moon' },
  snack: { key: 'snack', label: 'Snack', icon: 'apple' },
};

// Order matters: the first match wins ("chicken broth" is chicken, "egg whites" is eggs).
const PROTEINS: (Kind & { match: RegExp })[] = [
  { key: 'chicken', label: 'Chicken', icon: 'drumstick', match: /chicken/ },
  { key: 'turkey', label: 'Turkey', icon: 'drumstick', match: /turkey/ },
  { key: 'beef', label: 'Beef', icon: 'beef', match: /beef|steak|sirloin|brisket/ },
  { key: 'pork', label: 'Pork', icon: 'ham', match: /pork|\bham\b|bacon|sausage/ },
  { key: 'shrimp', label: 'Shrimp', icon: 'shrimp', match: /shrimp|prawn/ },
  { key: 'fish', label: 'Fish', icon: 'fish', match: /salmon|tuna|\bcod\b|tilapia|pollock|sardine|fish/ },
  { key: 'protein-powder', label: 'Protein powder', icon: 'dumbbell', match: /whey|casein|protein powder/ },
  { key: 'eggs', label: 'Eggs', icon: 'egg', match: /\begg/ },
  { key: 'dairy', label: 'Dairy', icon: 'milk', match: /yogurt|cottage|skyr|quark|milk|cheese/ },
  { key: 'beans', label: 'Beans & lentils', icon: 'bean', match: /lentil|bean|chickpea|tofu|tempeh|edamame|seitan|pea protein/ },
];
export const PROTEIN_KINDS: Kind[] = PROTEINS.map(({ match, ...k }) => k);

/** The main protein: the priced ingredient that adds the most protein and matches a kind above. */
export function mainProtein(r: Recipe): Kind | undefined {
  const items = ((storeStats(r)?.breakdown ?? []) as { item: string; protein?: number }[])
    .slice().sort((a, b) => (b.protein ?? 0) - (a.protein ?? 0));
  for (const it of items) {
    const k = PROTEINS.find((p) => p.match.test(it.item));
    if (k) { const { match, ...kind } = k; return kind; }
  }
  return undefined;
}

// Anything here means the dish isn't vegetarian (stock, gelatin and Worcestershire included, to be safe).
const NOT_VEG = /chicken|turkey|beef|steak|pork|\bham\b|bacon|sausage|lamb|shrimp|prawn|salmon|tuna|\bcod\b|tilapia|pollock|sardine|anchov|fish|gelatin|broth|stock|lard|worcestershire|meat/;
/** Vegetarian: no meat or fish in any ingredient (eggs and dairy are fine). */
export const isVegetarian = (r: Recipe) => r.ingredients.every((i) => !NOT_VEG.test(i.item) && !NOT_VEG.test(i.label.toLowerCase()));
export const VEG: Kind = { key: 'vegetarian', label: 'Vegetarian', icon: 'leaf' };

/** Meal, main protein and vegetarian badge for one recipe, in display order. */
export function kindsOf(r: Recipe): Kind[] {
  const out: Kind[] = [];
  if (r.meal && MEALS[r.meal]) out.push(MEALS[r.meal]);
  const p = mainProtein(r);
  if (p) out.push(p);
  if (isVegetarian(r)) out.push(VEG);
  return out;
}

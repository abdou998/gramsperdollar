// Recipe categories ("facets"). Each one is written to match how people actually search,
// e.g. "30g protein breakfast" or "high protein meals under $2".
//
// SEO rule: a category page is only published once it lists MIN_RECIPES or more recipes.
// Thin 1–2 item pages drag the whole site down. Pages appear on their own as recipes are added,
// and once published they stay (a page that vanishes becomes a 404 in Search Console).
// A page that lists exactly the same recipes as /recipes points its canonical at /recipes,
// except store pages, which show that store's own prices and so are different pages.
import { allRecipes, storeStats, type Recipe } from './data';
import { storeInfo, slugify, storeSlug } from './stores';
import { mainProtein, isVegetarian } from './kinds';

export const MIN_RECIPES = 3;
// "Recipes at <store>" pages list the same recipes as each other with different prices. Until there are enough recipes
// for them to differ in a useful way, they stay out of Google's index (noindex, follow) and out of the sitemap.
// Keep in step with astro.config.mjs.
export const STORE_LISTS_INDEXED_FROM = 25;
// Short lists nobody searches for (3 to 5 recipes each). Still there for readers, but noindex + out of the sitemap until the
// site has STORE_LISTS_INDEXED_FROM recipes, so Google spends its visits on the strong pages. Keep in step with astro.config.mjs.
// Switched off (28 Dec 2026) until the owner agrees. Candidates: /recipes/cost/3-dollars-plus, /recipes/cost/under-3-dollars,
// /recipes/protein/20g, /recipes/style/single-serve.
export const LOW_DEMAND: string[] = [];

type Value = { value: string; label: string; title: string; description: string; store?: string; icon?: string };
type Facet = {
  key: string;          // URL segment: /recipes/{key}/{value}
  name: string;         // shown in filters
  values: (r: Recipe) => Value[];
};

const meals: Record<string, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack' };
const mealIcons: Record<string, string> = { breakfast: 'sunrise', lunch: 'sun', dinner: 'moon', snack: 'apple' };

// Main-protein pages, titled the way people search ("high protein chicken meal prep").
const mainTitles: Record<string, [string, string]> = {
  'chicken': ['High-Protein Chicken Meal Prep Recipes, Costed', 'Chicken meal prep recipes with protein per serving, cost per serving and protein per dollar.'],
  'turkey': ['High-Protein Turkey Meal Prep Recipes', 'Turkey recipes for meal prep, each costed at a real store.'],
  'beef': ['High-Protein Beef Meal Prep Recipes', 'Beef recipes for meal prep, each costed at a real store.'],
  'pork': ['High-Protein Pork Meal Prep Recipes', 'Pork recipes for meal prep, each costed at a real store.'],
  'shrimp': ['High-Protein Shrimp Meal Prep Recipes', 'Shrimp recipes for meal prep, each costed at a real store.'],
  'fish': ['High-Protein Fish Meal Prep Recipes', 'Fish recipes for meal prep, each costed at a real store.'],
  'whey-protein': ['Whey Protein Recipes, Costed per Serving', 'High-protein breakfasts and snacks made with whey protein powder, with cost per serving and protein per dollar at real stores.'],
  'eggs': ['High-Protein Egg Recipes for Meal Prep', 'Egg-based recipes for meal prep, each costed at a real store.'],
  'dairy': ['High-Protein Greek Yogurt and Dairy Recipes', 'Recipes where Greek yogurt, milk or cheese bring most of the protein, each costed at a real store.'],
  'beans': ['High-Protein Bean and Lentil Recipes', 'Recipes where beans or lentils bring most of the protein, each costed at a real store.'],
};

export const tagNames: Record<string, string> = {
  'one-pot': 'One-pot', 'freezer-friendly': 'Freezer-friendly', 'no-cook': 'No-cook', 'vegetarian': 'Vegetarian',
  'grilled': 'Grilled', 'low-carb': 'Low-carb', '5-minute': '5-minute', 'single-serve': 'Single-serve',
  'sheet-pan': 'Sheet-pan', 'slow-cooker': 'Slow cooker', 'air-fryer': 'Air fryer',
};
const tagLabel = (t: string) => tagNames[t] ?? t.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function proteinBand(g: number): Value {
  if (g >= 40) return { value: '40g-plus', label: '40 g+', title: '40 g Protein Meals for Meal Prep, Cheapest First', description: 'Meal prep recipes with at least 40 grams of protein a serving, each costed by the gram.' };
  if (g >= 30) return { value: '30g', label: '30–39 g', title: '30 g Protein Meals for Meal Prep', description: 'Recipes with 30 to 39 grams of protein a serving, with cost per serving and protein per dollar.' };
  return { value: '20g', label: '20–29 g', title: '20 g Protein Meals and Snacks', description: 'Recipes with 20 to 29 grams of protein a serving, with cost per serving and protein per dollar.' };
}

function costBand(c: number): Value {
  if (c < 2) return { value: 'under-2-dollars', label: 'Under $2', title: 'High-Protein Meals Under $2 a Serving', description: 'High-protein meal prep recipes that cost less than $2 a serving at the store.' };
  if (c < 3) return { value: 'under-3-dollars', label: '$2–3', title: 'High-Protein Meals for $2 to $3 a Serving', description: 'High-protein meal prep recipes that cost $2 to $3 a serving.' };
  return { value: '3-dollars-plus', label: '$3+', title: 'High-Protein Meals Over $3 a Serving', description: 'Higher-cost high-protein recipes, with protein per dollar so you can compare value.' };
}

export const FACETS: Facet[] = [
  {
    key: 'meal', name: 'Meal',
    values: (r) => r.meal ? [{
      value: r.meal, label: meals[r.meal] ?? r.meal, icon: mealIcons[r.meal],
      title: `High-Protein ${meals[r.meal] ?? r.meal} Meal Prep Recipes`,
      description: `High-protein ${r.meal} recipes for meal prep, with protein per serving, cost per serving and protein per dollar.`,
    }] : [],
  },
  { key: 'protein', name: 'Protein per serving', values: (r) => [proteinBand(r.protein_g_per_serving)] },
  {
    key: 'cost', name: 'Cost per serving',
    values: (r) => { const s = storeStats(r); return s ? [costBand(s.cost_per_serving)] : []; },
  },
  {
    key: 'store', name: 'Store',
    values: (r) => Object.keys(r.stores).map((id) => {
      const i = storeInfo(id);
      return {
        value: `${storeSlug(id)}-${slugify(i.state)}`, label: `${i.store} (${i.state})`, store: id,
        title: `${i.store} High-Protein Meal Prep in ${i.state}`,
        description: `High-protein meal prep recipes priced at ${i.store} in ${i.city}, ${i.market}, with cost per serving and protein per dollar.`,
      };
    }),
  },
  {
    key: 'main', name: 'Main protein',
    values: (r) => {
      const k = mainProtein(r);
      if (!k) return [];
      const [title, description] = mainTitles[k.key] ?? [`High-Protein ${k.label} Recipes`, `${k.label} recipes, each costed at a real store.`];
      return [{ value: k.key, label: k.label, icon: k.icon, title, description }];
    },
  },
  {
    key: 'style', name: 'Style',
    // Tags from the recipe file, plus "vegetarian" worked out from the ingredients.
    values: (r) => [...new Set([...((r.tags as string[] | undefined) ?? []), ...(isVegetarian(r) ? ['vegetarian'] : [])])].map((t) => ({
      value: t, label: tagLabel(t), icon: t === 'vegetarian' ? 'leaf' : undefined,
      title: `${tagLabel(t)} High-Protein Recipes`,
      description: t === 'vegetarian'
        ? 'Vegetarian high-protein recipes (no meat or fish; eggs, dairy and whey are in), each with cost per serving and protein per dollar.'
        : `${tagLabel(t)} high-protein recipes for meal prep, each with cost per serving and protein per dollar.`,
    })),
  },
];

export type Category = Value & { facet: string; facetName: string; url: string; recipes: Recipe[] };

/** Every category value with its recipes, published or not. */
export function allCategories(): Category[] {
  const map = new Map<string, Category>();
  for (const f of FACETS) {
    for (const r of allRecipes()) {
      for (const v of f.values(r)) {
        const id = `${f.key}/${v.value}`;
        if (!map.has(id)) map.set(id, { ...v, facet: f.key, facetName: f.name, url: `/recipes/${id}`, recipes: [] });
        map.get(id)!.recipes.push(r);
      }
    }
  }
  return [...map.values()];
}

/** Categories with their own page: enough recipes to be useful. */
export function publishedCategories(): Category[] {
  return allCategories().filter((c) => c.recipes.length >= MIN_RECIPES);
}

/** True when a (non-store) category lists every recipe, so it would duplicate /recipes. */
export function duplicatesAll(c: Category): boolean {
  return !c.store && c.recipes.length === allRecipes().length;
}

export function categoriesFor(r: Recipe): Category[] {
  return publishedCategories().filter((c) => !duplicatesAll(c) && c.recipes.some((x) => x.slug === r.slug));
}

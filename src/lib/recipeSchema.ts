// Recipe structured data (schema.org/Recipe). Rendered in <head> on recipe pages (Google rich results, Pinterest recipe Pins).
import { getImage } from 'astro:assets';
import { howToSteps, SITE_AUTHOR } from './schema';
import type { Recipe } from './data';
import { isVegetarian } from './kinds';

const images = import.meta.glob<{ default: ImageMetadata }>('../assets/images/*.{jpg,jpeg,png,webp}', { eager: true });

export async function recipeSchema(r: Recipe, site: URL) {
  const img = r.image ? images[`../assets/images/${r.image}`]?.default : undefined;
  const total = (r.prep_minutes ?? 0) + (r.cook_minutes ?? 0);
  // Google asks for the dish photo in 16:9, 4:3 and 1:1 (each at least 50,000 pixels). Cropped from the one photo, centred.
  const schemaImages = img
    ? await Promise.all([[1200, 675], [1200, 900], [1200, 1200]].map(async ([w, h]) => {
        const width = Math.floor(Math.min(w, img.width, img.height * w / h)); // never upscale
        const out = await getImage({ src: img, width, height: Math.round(width * h / w), fit: 'cover', format: 'jpg' });
        return new URL(out.src, site).href;
      }))
    : [];
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: r.name,
    description: r.description,
    recipeYield: `${r.servings} serving${r.servings > 1 ? 's' : ''}`,
    ...(r.prep_minutes ? { prepTime: `PT${r.prep_minutes}M` } : {}),
    ...(r.prep_minutes ? { cookTime: `PT${r.cook_minutes ?? 0}M` } : {}), // no-cook recipes: PT0M, so prep and cook always come as a pair
    ...(total ? { totalTime: `PT${total}M` } : {}),
    recipeIngredient: r.ingredients.map((i) => `${i.amount} ${i.label}`),
    recipeInstructions: howToSteps(r.steps ?? [], new URL(`/recipes/${r.slug}`, site).href),
    ...(r.cuisine ? { recipeCuisine: r.cuisine } : {}),
    author: r.author ? { '@type': 'Person', name: r.author } : SITE_AUTHOR,
    ...(r.meal ? { recipeCategory: r.meal } : {}),
    ...(isVegetarian(r) ? { suitableForDiet: 'https://schema.org/VegetarianDiet' } : {}),
    keywords: ['high protein', 'meal prep', ...(r.meal ? [r.meal] : []), ...((r.tags as string[] | undefined) ?? [])].join(', '),
    nutrition: {
      '@type': 'NutritionInformation',
      servingSize: '1 serving',
      calories: `${r.kcal_per_serving} calories`,
      proteinContent: `${r.protein_g_per_serving} g`,
    },
    ...(schemaImages.length ? { image: schemaImages } : {}),
    ...(r.published ? { datePublished: r.published } : {}),
  };
  return schema;
}

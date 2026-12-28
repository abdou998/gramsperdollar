// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import fs from 'node:fs';

// Last-modified dates for the sitemap, so Google knows which pages changed.
// Recipes: their publish date. Posts: updated or published date. Store rankings: the month prices were checked.
const SITE = 'https://gramsperdollar.com';
// Store recipe lists stay out of the sitemap until there are 25 recipes (see STORE_LISTS_INDEXED_FROM in src/lib/taxonomy.ts).
const nRecipes = JSON.parse(fs.readFileSync('./src/data/recipes.json', 'utf8')).length;
const hideStoreLists = nRecipes < 25;
// Same list as LOW_DEMAND in src/lib/taxonomy.ts.
const LOW_DEMAND = ['/recipes/cost/3-dollars-plus', '/recipes/cost/under-3-dollars', '/recipes/protein/20g', '/recipes/style/single-serve'];
const lastmod = new Map();
for (const r of JSON.parse(fs.readFileSync('./src/data/recipes.json', 'utf8'))) {
  if (r.published) lastmod.set(`/recipes/${r.slug}`, r.published);
}
const rank = JSON.parse(fs.readFileSync('./src/data/protein_rank.json', 'utf8'));
const newestPrices = Object.values(JSON.parse(fs.readFileSync('./src/data/protein_rank.json', 'utf8')))
  .flat().map((r) => r.checked).filter(Boolean).sort().at(-1) + '-01';
lastmod.set('/protein-price-index', newestPrices);
lastmod.set('/cheapest-grocery-store-for-protein-by-state', newestPrices);
for (const f of fs.readdirSync('./src/content/posts').filter((f) => /^[^_].*\.mdx?$/.test(f))) {
  const fm = fs.readFileSync(`./src/content/posts/${f}`, 'utf8').split('---')[1] ?? '';
  let d = (fm.match(/^updated:\s*(\S+)/m) ?? fm.match(/^published:\s*(\S+)/m))?.[1];
  // Data-live articles change when prices are refreshed.
  if (/^liveData:\s*true/m.test(fm) && d) {
    const only = fm.match(/^dataStores:\s*\[(.*)\]/m)?.[1].split(',').map((x) => x.trim());
    const newest = only ? Object.entries(rank).filter(([id]) => only.includes(id)).flatMap(([, rows]) => rows.map((r) => r.checked)).sort().at(-1) + '-01' : newestPrices;
    d = [d, newest].sort().at(-1);
  }
  if (d) lastmod.set(`/${f.replace(/\.mdx?$/, '')}`, d);
}
const stores = JSON.parse(fs.readFileSync('./src/data/stores.json', 'utf8'));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const [id, rows] of Object.entries(rank)) {
  const months = rows.map((r) => r.checked).filter(Boolean).sort();
  if (months.length && stores[id]) lastmod.set(`/cheapest-protein/${slug(stores[id].state)}/${slug(stores[id].store.replace(/['’-]/g, ''))}`, months.at(-1));
}

// `site` is your live address. Astro uses it for canonical URLs and the sitemap.
export default defineConfig({
  site: SITE,
  trailingSlash: 'never',
  build: { format: 'file' }, // /about instead of /about/ — one clean URL per page
  integrations: [mdx(), sitemap({
    filter: (page) => !page.includes('/write') && !page.includes('/404') && !/\/my\/?$/.test(page) && !(hideStoreLists && (page.includes('/recipes/store/') || LOW_DEMAND.some((p) => page.replace(/\/$/, '').endsWith(p)))),
    serialize(item) {
      const path = new URL(item.url).pathname.replace(/\/$/, '') || '/';
      const d = lastmod.get(path);
      return d ? { ...item, lastmod: d } : item;
    },
  })],
});

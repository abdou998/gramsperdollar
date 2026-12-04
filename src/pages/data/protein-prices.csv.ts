// Open data: every price we rank, as one CSV (free to reuse with a credit link; see /protein-price-index#use).
// Built at deploy time from the same rankings as the site, so it always matches the pages.
import type { APIRoute } from 'astro';
import { rankStores, storeRank, storeInfo } from '../../lib/data';

const cols = ['store', 'city', 'state', 'store_location', 'food', 'product', 'pack_g', 'price_usd', 'protein_g_per_pack',
  'protein_g_per_dollar', 'cost_of_30g_protein_usd', 'share_of_calories_from_protein', 'price_checked', 'product_url'];
const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET: APIRoute = () => {
  const lines = [cols.join(',')];
  for (const id of rankStores().filter((x) => storeRank(x).length >= 10)) {
    const i = storeInfo(id);
    for (const r of storeRank(id)) {
      lines.push([i.store, i.city, i.state, i.location, r.name, r.product, r.pack_g, r.price, r.protein_per_pack,
        r.protein_per_dollar, r.cost_per_30g, r.protein_share, r.checked, r.url].map(cell).join(','));
    }
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};

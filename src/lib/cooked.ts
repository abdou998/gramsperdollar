// Raw to cooked: cooked weight per 1 of raw weight, and protein per 100 g raw (data/nutrition.csv values, USDA FoodData Central).
// Yields: USDA Food Buying Guide for Child Nutrition Programs, Sections 1 and 4 (1 lb as purchased = X lb cooked), read 29 Dec 2026.
//   chicken tenderloins (boneless breast pieces) 0.73 · ground turkey 0.70 · spaghetti 2.37
//   ground beef 80/20: 0.67, crumbles browned and drained (USDA Table of Cooking Yields for Meat and Poultry, 12-22% fat, 4 samples, 63.7-71.6%).
//     Not the buying guide's 0.74: with 17.17 g protein raw and 27.0 g cooked (FDC 171799), 0.74 would mean more protein after cooking than before.
//   long-grain rice: 7 1/2 cups cooked per lb x 158 g a cup (FDC 168878) = 2.61
//   chicken thighs: the guide's figure includes trimming, so we use USDA protein instead: 19.66 g raw / 24.8 g roasted (FDC 172388) = 0.79
// Cross-check, USDA cooked protein per 100 g: breast roasted 31.0 (we get 30.8), ground turkey 27.1 (26.8), rice 2.69 (2.73).
import { storeRank, rankStores } from './data';
export type CookFood = { id: string; item: string; name: string; y: number; p: number; dry?: boolean; perLb: number };
const median = (a: number[]) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const perLb = (item: string) => {
  const v = rankStores().flatMap((id) => storeRank(id).filter((r) => r.item === item).map((r) => (r.price / r.pack_g) * 453.6));
  return v.length ? Math.round(median(v) * 100) / 100 : 0;
};
export const cookFoods: CookFood[] = [
  { id: 'chicken-breast', item: 'chicken breast', name: 'Chicken breast (boneless, skinless)', y: 0.73, p: 22.5 },
  { id: 'chicken-thigh', item: 'chicken thigh boneless', name: 'Chicken thighs (boneless, skinless)', y: 0.79, p: 19.66 },
  { id: 'ground-turkey', item: 'ground turkey 93', name: 'Ground turkey (93% lean)', y: 0.7, p: 18.73 },
  { id: 'ground-beef', item: 'ground beef 80/20', name: 'Ground beef (80/20)', y: 0.67, p: 17.17 },
  { id: 'white-rice', item: 'white rice', name: 'White rice (dry to cooked)', y: 2.61, p: 7.13, dry: true },
].map((f) => ({ ...f, perLb: perLb(f.item) }));
export const storesPriced = rankStores().length;

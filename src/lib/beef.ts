// Drained ground beef. Raw and cooked values per 100 g: USDA FoodData Central (SR Legacy), raw and "crumbles, cooked, pan-browned".
// FDC ids raw / cooked: 70/30 168652/169473 · 75/25 174037/174040 · 80/20 174036/171799 · 85/15 171796/174034 · 90/10 174030/171794 · 93/7 173110/174755 · 95/5 171790/174028
// y = weight left after browning and draining, fat = fat lost as a share of the raw weight: USDA Table of Cooking Yields for Meat and Poultry (2014), measured per fat class.
// FoodData Central's site can't be read from the workspace: values were read from two independent copies that agree (29 Dec 2026).
export const beef = [
  { id: '70-30', name: '70/30', raw: 332, rp: 14.3, k: 270, p: 25.6, y: 0.62, fat: 0.1257 },
  { id: '75-25', name: '75/25', raw: 293, rp: 15.7, k: 277, p: 26.2, y: 0.62, fat: 0.1257 },
  { id: '80-20', name: '80/20', raw: 254, rp: 17.17, k: 272, p: 27.0, y: 0.67, fat: 0.0532 },
  { id: '85-15', name: '85/15', raw: 215, rp: 18.5, k: 256, p: 27.7, y: 0.67, fat: 0.0532 },
  { id: '90-10', name: '90/10', raw: 176, rp: 20.0, k: 230, p: 28.5, y: 0.69, fat: 0.0139 },
  { id: '93-7', name: '93/7', raw: 152, rp: 20.8, k: 209, p: 28.9, y: 0.69, fat: 0.0139 },
  { id: '95-5', name: '95/5', raw: 137, rp: 21.3, k: 193, p: 29.2, y: 0.69, fat: 0.0139 },
];
export type Beef = (typeof beef)[number];
const near = (x: number, n = 10) => Math.round(x / n) * n;
// rp = protein per 100 g raw: cooking can't add protein, and USDA's averaged yields would otherwise overshoot by a few grams.
/** Everything for one raw weight in grams. `saves` is a range: USDA's measured fat loss x 9 calories, and raw total minus drained total. */
export function drained(b: Beef, rawG: number) {
  const cookedG = rawG * b.y, kcal = cookedG / 100 * b.k, rawK = rawG / 100 * b.raw;
  const s = [rawG * b.fat * 9, rawK - kcal].sort((x, y) => x - y);
  return { cookedG, kcal: near(kcal), rawK: near(rawK), protein: Math.round(Math.min(cookedG * b.p, rawG * b.rp) / 100), saves: [near(s[0]), near(s[1])] as [number, number] };
}

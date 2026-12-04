// How good a grams-of-protein-per-$1 number is, in words. Fixed thresholds so a label never changes
// just because another recipe was added. Same thresholds in src/lib/mybox.ts (client side).
export const TIERS = [
  { key: 'top', label: 'Top value', min: 25, blurb: '25 g or more per $1' },
  { key: 'good', label: 'Good value', min: 15, blurb: '15 to 25 g per $1' },
  { key: 'pricier', label: 'Pricier protein', min: 0, blurb: 'under 15 g per $1' },
] as const;
export const tier = (v: number) => TIERS.find((t) => v >= t.min)!;

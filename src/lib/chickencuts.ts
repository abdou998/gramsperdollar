// Cooked meat from 1 lb of chicken as bought: USDA Food Buying Guide for Child Nutrition Programs, Section 1 (read 29 Dec 2026).
// skin / meat = lb of cooked, boned chicken with the skin / without it.
export const boneIn = [
  { id: 'thighs', name: 'Thighs, bone-in, skin-on', skin: 0.52, meat: 0.43 },
  { id: 'breasts', name: 'Breasts, bone-in with ribs, skin-on', skin: 0.66, meat: 0.56 },
  { id: 'drumsticks', name: 'Drumsticks, skin-on', skin: 0.49, meat: 0.41 },
  { id: 'whole', name: 'Whole chicken', skin: 0.44, meat: 0.36 },
  { id: 'wings', name: 'Whole wings, skin-on', skin: 0.34, meat: 0.26 },
];
// Boneless thighs: 0.63 after trimming, or 0.63 / 0.88 = 0.72 if you cook them as they come.
export const boneless = [
  { id: 'thighs', item: 'chicken thigh boneless', name: 'Boneless, skinless thighs', meat: 0.63 },
  { id: 'breasts', item: 'chicken breast', name: 'Boneless, skinless breasts', meat: 0.73 },
];

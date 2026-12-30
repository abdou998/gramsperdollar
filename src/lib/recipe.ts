// Reads a pasted ingredient list and works out calories, protein, carbs, fat and cost. Used by the recipe calorie calculator, at build time and in the browser.
// Foods: src/data/recipe_foods.json (tools/make_foods.py). Rule: never guess silently. A line we can't place is left out and shown; one we're unsure of is marked `check`.
import data from '../data/recipe_foods.json';

export type Food = { n: string; a: string[]; s?: string; k: number; p: number; c: number; f: number; u?: Record<string, number>; sh?: number; e?: number; i?: string; net?: number };
export const foods = data as unknown as Food[];
export type Line = {
  text: string; status: 'ok' | 'check' | 'unknown' | 'noamount' | 'skip';
  food?: Food; grams: number; buy: number; why?: string; k: number; p: number; c: number; f: number; cost?: number;
  own?: boolean; // calories and protein typed from a label
};

const G: Record<string, number> = { g: 1, kg: 1000, oz: 28.35, lb: 453.6, mg: 0.001 };
const CUP: Record<string, number> = { cup: 1, tbsp: 1 / 16, tsp: 1 / 48, floz: 1 / 8, ml: 1 / 236.6, l: 4.227, pint: 2, quart: 4, gallon: 16, pinch: 1 / 768, dash: 1 / 384, drop: 1 / 4800, handful: 1 / 4 };
const WORDS: Record<string, string> = {
  g: 'g', gram: 'g', grams: 'g', gr: 'g', gm: 'g', kg: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg', mg: 'mg',
  oz: 'oz', ounce: 'oz', ounces: 'oz', lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  cup: 'cup', cups: 'cup', c: 'cup', tbsp: 'tbsp', tbsps: 'tbsp', tbs: 'tbsp', tb: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tablepoon: 'tbsp',
  tsp: 'tsp', tsps: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', ml: 'ml', milliliter: 'ml', milliliters: 'ml', millilitre: 'ml', millilitres: 'ml', l: 'l', liter: 'l', liters: 'l', litre: 'l', litres: 'l',
  pint: 'pint', pints: 'pint', pt: 'pint', quart: 'quart', quarts: 'quart', qt: 'quart', gallon: 'gallon', pinch: 'pinch', pinches: 'pinch', dash: 'dash', dashes: 'dash', drop: 'drop', drops: 'drop',
  handful: 'handful', handfuls: 'handful',
  can: 'can', cans: 'can', tin: 'can', tins: 'can', jar: 'jar', jars: 'jar', package: 'package', packages: 'package', pkg: 'package', pkgs: 'package', pack: 'package', packet: 'packet', packets: 'packet', envelope: 'envelope', envelopes: 'envelope',
  bag: 'package', bags: 'package', box: 'box', boxes: 'box', container: 'package', containers: 'package', carton: 'carton', cartons: 'carton', tub: 'tub', tubs: 'tub', bottle: 'bottle', bottles: 'bottle', block: 'block', blocks: 'block', tube: 'package',
  clove: 'clove', cloves: 'clove', slice: 'slice', slices: 'slice', stalk: 'stalk', stalks: 'stalk', rib: 'rib', ribs: 'rib', stick: 'stick', sticks: 'stick', scoop: 'scoop', scoops: 'scoop', head: 'head', heads: 'head', bulb: 'bulb',
  bunch: 'bunch', bunches: 'bunch', sprig: 'sprig', sprigs: 'sprig', leaf: 'leaf', leaves: 'leaf', strip: 'strip', strips: 'strip', link: 'link', links: 'link', fillet: 'fillet', fillets: 'fillet', filet: 'fillet', filets: 'fillet',
  piece: 'piece', pieces: 'piece', ear: 'ear', ears: 'ear', cube: 'cube', cubes: 'cube', knob: 'knob', inch: 'inch', square: 'square', squares: 'square', sheet: 'sheet', sheets: 'sheet', spear: 'spear', spears: 'spear', pat: 'pat', pats: 'pat', shot: 'shot', shots: 'shot', spray: 'spray', sprays: 'spray',
};
const BOX = new Set(['can', 'jar', 'package', 'packet', 'envelope', 'box', 'carton', 'tub', 'bottle', 'block']);
const COUNT: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12, half: 0.5, couple: 2 };
const FRAC: Record<string, string> = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5', '⅙': '1/6', '⅚': '5/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' };
const N = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d*\.\d+|\d+)`;
const num = (s: string) => s.trim().split(/\s+/).reduce((t, x) => { const [a, b] = x.split('/'); return t + (b ? +a / +b : +a); }, 0);

// Words that don't change what the food is.
const PLAIN = new Set(`fresh freshly frozen raw organic large medium small extra-large extra xl big jumbo thick thin thinly thickly finely coarsely roughly lightly well chopped diced minced sliced shredded grated crushed cubed
cut into bite-size bite-sized bitesize pieces piece chunks chunk cubes strips strip halved quartered halves half peeled deveined trimmed cored seeded deseeded pitted drained rinsed washed dried dry patted cooked uncooked prepared leftover melted softened
room temperature cold warm hot boiling chilled packed heaping heaped level scant about approximately approx around roughly plus more less extra optional divided for to taste of the a an and or as needed your favorite any store-bought homemade low-sodium low sodium reduced-sodium reduced
no-salt-added salt added unsalted salted boneless skinless skin-on bone-in skin bone on in with without lean center-cut thick-cut thin-cut ripe whole natural plain unsweetened pure good quality high-quality real regular original classic style baby young mature
ground cracked toasted roasted grilled baked boiled steamed sauteed rotisserie shelled unshelled hulled kernels florets floret crowns leaves leaf stems stem stalks stalk head heads bunch cloves clove clean cleaned removed discarded cooled packed separated beaten whisked lightly sifted spooned leveled
canned can tin jar jarred bottled package packaged bag box each total weight weighed yellow white red green brown purple orange black golden colored mixed new old old-fashioned quick instant long short grain long-grain medium-grain short-grain thawed defrosted
fire-roasted no added sugar all purpose all-purpose creamy smooth crunchy chunky light dark mild medium sharp aged block fat full full-fat free-range cage-free pasture-raised grass-fed wild wild-caught farmed fillet fillets filet filets steak steaks breast loin cutlets tender tenders
matchsticks wedges rings rounds coins ribbons spears tips tops ends crumbled flaked mashed pureed puréed juiced zested squeezed fried pan-fried seasoned per person serving servings size sized inch inches from juice zest if using such not into then them it
gluten-free gf vegan-friendly kosher non-gmo dash pinch handful drizzle splash spray garnish serving topping sprinkle loosely tightly san marzano jumbo thumb`.split(/\s+/));
// Words that make it a different food: without a match of its own, we don't count it.
const OTHER = new Set(`oat cashew hazelnut macadamia pea hemp goat goats sheep slider mini vegan plant-based plantbased dairy-free imitation veggie vegetarian meatless beyond impossible sugar-free sugarfree keto low-carb zero-calorie carb-balance cassava semolina rye buckwheat spelt teff coconut almond
sunflower pumpkin cookie apple apricot mango chocolate caramel vanilla strawberry maple candied sweetened condensed evaporated powdered freeze-dried dehydrated smoked pickled fermented cured corned stuffed breaded battered marinated flavored lentil chickpea edamame protein collagen casein pudding duck goose quail bison venison elk turkey chicken beef pork lamb
cauliflower zucchini konjac shirataki sorghum pistachio walnut pecan peanut tomato onion garlic egg cheese honey lemon lime orange butter milk cream rice corn potato bean soy tofu`.split(/\s+/));
const COOKED = /\b(cooked|leftover|rotisserie|roasted|grilled|baked|boiled|steamed|poached|smoked)\b/, NOTCOOKED = /\b(uncooked|raw|dry|dried|to cook|before cooking)\b/;

type Hit = { food: Food; alias: string; at: number };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
type Entry = { food: Food; alias: string; re: RegExp; i: number };
let index: Entry[] | undefined; // built on first use: a page that only shows its example never pays for it
const names = (): Entry[] => (index ??= foods.flatMap((food, i) => food.a.map((alias) => ({ food, alias, i, re: new RegExp(`(?:^|[^a-z0-9é%/-])${esc(alias)}(?![a-z0-9é-])`, 'g') })))
  .sort((a, b) => b.alias.split(' ').length - a.alias.split(' ').length || b.alias.length - a.alias.length));

function match(t: string, want: string, volume: boolean): Hit | undefined {
  // Longest name in the phrase wins, then the one nearest the end ("tomato sauce", "chicken broth"), then the right state (dry, cooked, canned).
  let best: Hit | undefined, len = 0;
  const all: (Hit & { words: number; i: number })[] = [];
  for (const x of names()) {
    const words = x.alias.split(' ').length;
    if (len && words < len) break;
    x.re.lastIndex = 0;
    let m: RegExpExecArray | null, at = -1;
    while ((m = x.re.exec(t))) at = m.index + m[0].length - x.alias.length;
    if (at < 0) continue;
    len = words;
    all.push({ food: x.food, alias: x.alias, at, words, i: x.i });
  }
  if (!all.length) return;
  const end = Math.max(...all.map((h) => h.at + h.alias.length));
  const near = all.filter((h) => h.at + h.alias.length === end);
  const longest = Math.max(...near.map((h) => h.alias.length));
  const same = near.filter((h) => h.alias.length === longest);
  const score = (f: Food) => (want && f.s === want ? 4 : 0) + (volume && f.u?.cup ? 1 : 0) - (want && f.s && f.s !== want ? 1 : 0);
  best = same.sort((a, b) => score(b.food) - score(a.food) || a.i - b.i)[0];
  return best;
}

const blank = (text: string, status: Line['status'], why?: string): Line => ({ text, status, why, grams: 0, buy: 0, k: 0, p: 0, c: 0, f: 0 });
/** Fill in nutrition for a food and an eaten weight. */
export function weigh(l: Line, food: Food, grams: number, buy = grams): Line {
  const x = (grams * (food.e ?? 1)) / 100;
  return { ...l, food, grams, buy, k: food.k * x, p: food.p * x, c: food.c * x, f: food.f * x };
}

export function parseLine(raw: string): Line {
  const text = raw.trim();
  let t = text.toLowerCase().replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (x) => ` ${FRAC[x]} `).replace(/⁄/g, '/').replace(/[–—]/g, '-').replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
    .replace(/^[\s*•·▢☐□✓\-–]+/, '').replace(/^\[\s?[x ]?\]\s*/, '').replace(/^\d+[.)]\s+(?=[\da-z])/, '').replace(/(\d)\s*-\s*(\d+\/\d+)/g, '$1 $2').replace(/(\d),(\d{3})/g, '$1$2').replace(/\*+/g, '').replace(/\b(sugar|dairy|gluten) free\b/g, '$1-free').replace(/\b(low|zero) (carb|calorie)\b/g, '$1-$2').replace(/\bplant based\b/g, 'plant-based').replace(/\s+/g, ' ').trim()
    .replace(/^(?:optional|to serve|for serving|garnish|toppings?)\s*:\s*/, '').replace(/^(an?|one|two|three|four|five|six)\s+(?=\d)/, (_, w) => `${COUNT[w]} `)
    // "juice of 1 lime", "zest of 1 lemon", "handful of spinach", "2 x 400g tins", "200g/7oz", "1T", "1 c."
    .replace(/^(?:the )?(?:freshly squeezed )?(juice|zest|grated zest) (?:of|from) (.+)$/, (_, w, r) => `${/^[\d]|^(an?|one|two|half) /.test(r) ? '' : '1 '}${r.replace(/s\b(?=\W*$)/, '')} ${w.replace('grated ', '')}`)
    .replace(/^(handful|pinch|dash|splash|drizzle|bunch|knob|can|tin|jar|stick|scoop|block|slice|clove|sprig)\b/, '1 $1').replace(/^(\d+)\s*[x×]\s*(?=\d)/, '$1 ')
    .replace(/^(\d+(?:\.\d+)?\s*(?:g|kg|ml|oz|lbs?|cups?|tbsp|tsp))\s*\/\s*\d+(?:\.\d+)?(?: \d\/\d)?\s*(?:fl )?(?:g|kg|ml|oz|lbs?|cups?|tbsp|tsp)\b/, '$1').replace(/^([\d./ ]+)c\.?\s/, '$1 cup ');
  // Amount last: "chicken breast 500g", "eggs, 3", "rice - 1 cup", "2% milk, 1 cup".
  const last = t.match(new RegExp(`^((?:\\d%\\s)?[a-z][^\\d]*?)[\\s,:-]+(${N}\\s*[a-z]*)\\.?$`)); if (last && (!/\s[a-z]+$/.test(last[2]) || WORDS[last[2].split(/\s+/).pop()!] || /\d[a-z]+$/.test(last[2]))) t = `${last[2]} ${last[1]}`;
  if (/^\s*[*•-]?\s*[\d ½⅓⅔¼¾/.]+\s?T\b/.test(text)) t = t.replace(/^([\d./ ]+)t\b/, '$1 tbsp');
  if (!t || /:$/.test(t) || /^(ingredients|instructions|directions|method|notes?|for the [a-z ]+|toppings?|optional|garnish|sauce|dressing|marinade|topping)$/.test(t)) return blank(text, 'skip');

  // 1. Weights in brackets: "1 (15 oz) can", "1⅓ lb (600 g)", "2 breasts (8 oz each)".
  let note = 0, each = false, aside = '', noteRaw = false;
  const units = 'kilograms?|kg|grams?|gr|g|ounces?|oz|pounds?|lbs?|milliliters?|ml';
  t = t.replace(/\(([^)]*)\)/g, (_, inside: string) => {
    const m = inside.match(new RegExp(`(${N})\\s*-?\\s*(${units})\\b`));
    if (m && !note && !/fl\.? ?oz|fluid/.test(inside)) { const u = WORDS[m[2]]; if (u === 'ml') return ' '; note = num(m[1]) * G[u]; each = /each|apiece|per /.test(inside); noteRaw = /\b(raw|uncooked)\b/.test(inside); return ' @ '; }
    aside += ` ${inside}`; return ' ';
  });
  if (new RegExp(`^(?:${N}|an?|one|two|three|four)\\s*@`).test(t.trim())) each = true;
  // Lean beef and turkey: "ground beef (93/7)", "lean (90%) ground beef", "ground turkey, 99% lean".
  const lean = /\bground (beef|turkey)\b/.exec(t), pct = /\b([6-9]\d)\s*(?:%|\/|-\s?\d\d?\b)/.exec(`${t} ${aside}`);
  if (lean && pct) {
    const have = lean[1] === 'beef' ? [70, 75, 80, 85, 90, 93, 95] : [85, 93, 99], a = have.reduce((x, y) => (Math.abs(y - +pct[1]) < Math.abs(x - +pct[1]) ? y : x));
    t = t.replace(/\(?\b[6-9]\d\s*(?:%|\/)\s*(?:lean|\d+%?)?\s*(?:\/?\s*\d+%?\s*fat)?/g, ' ').replace(/\b(?:extra[- ])?lean\b/g, ' ').replace(/ground (beef|turkey)/, `${a}/${100 - a} ground $1`);
  }
  // "2 14-oz cans", "1 8 oz package"
  t = t.replace(new RegExp(`(^|\\s)(${N}\\s+)?(${N})\\s*-?\\s*(ounces?|oz|grams?|g|pounds?|lbs?)\\.?-?\\s+(cans?|tins?|jars?|packages?|pkgs?|packs?|bags?|box(?:es)?|containers?|cartons?|tubs?|bottles?|blocks?|steaks?|fillets?|filets?)\\b`), (all, s, n, w, u, box) => {
    if (note) return all; note = num(w) * G[WORDS[u]]; each = true; return `${s}${n || '1 '}@ ${box}`;
  });
  // "1 3-lb pork shoulder"
  t = t.replace(new RegExp(`^(\\d+)\\s+(${N})\\s*-?\\s*(ounces?|oz|grams?|g|pounds?|lbs?)\\b`), (all, n, w, u) => { if (note || /\//.test(w)) return all; note = num(w) * G[WORDS[u]]; each = true; return `${n} @`; });
  t = t.replace(new RegExp(`^(${N})-(ounces?|oz|grams?|g|pounds?|lbs?)\\b`), '$1 $2').replace(/\s+/g, ' ').trim();

  // 2. Amount and unit at the start, adding up "1 cup + 2 tbsp".
  let qty = 0, unit = '', size = '', cups = 0, grams = 0, found = false;
  const lead = t.match(/^(?:about|approximately|approx\.?|around|~|heaping|scant|generous)\s+(.*)$/); if (lead) t = lead[1];
  const take = (): boolean => {
    let m = t.match(new RegExp(`^(${N})(?:\\s*(?:-|to|or)\\s*(${N}))?\\s*`)), q: number;
    if (m) { q = m[2] ? (num(m[1]) + num(m[2])) / 2 : num(m[1]); t = t.slice(m[0].length); if (/^dozen\b/.test(t)) { q *= 12; t = t.slice(5).trim(); } }
    else { const w = t.match(/^(a couple of|a few|half an?|an?|one|two|three|four|five|six|seven|eight|nine|ten|half|couple|dozen)\s+/); if (!w) return false; q = w[1] === 'a few' ? 3 : w[1].startsWith('half') ? 0.5 : COUNT[w[1].replace(/^a | of$/g, '')] ?? 1; t = t.slice(w[0].length); if (/^dozen\s/.test(t)) { q *= 12; t = t.slice(6); } }
    t = t.replace(/^@\s*/, '').replace(/^(?:heaping|heaped|scant|level|generous|rounded|packed|big|good)\s+/, '');
    const s = t.match(/^(extra[- ]large|xl|small|medium|large|jumbo)(?:[- ]size[d]?)?\s+(?:to (?:large|medium) )?/); if (s) { size = s[1].replace(/extra-large|xl/, 'extra large'); t = t.slice(s[0].length); }
    const fl = t.match(/^(?:fl\.?|fluid)\s*(?:oz|ounces?)\.?\s+/), u = t.match(/^([a-z]+)\.?(?=\s|$|,|;|@)/);
    let un = '';
    if (fl) { un = 'floz'; t = t.slice(fl[0].length); }
    else if (u && WORDS[u[1]] && !(u[1] === 'c' && !/^c\.?\s/.test(t))) { un = WORDS[u[1]]; t = t.slice(u[0].length).trim(); }
    if (un in G) grams += q * G[un]; else if (un in CUP) cups += q * CUP[un]; else { qty += q; unit = un || unit; }
    found = true; return true;
  };
  if (take()) { let m: RegExpMatchArray | null; while ((m = t.match(/^(?:\+|plus|and)\s+(?=[\d]|an? )/))) { const keep = t; t = t.slice(m[0].length); if (!take()) { t = keep; break; } } }
  t = t.replace(/^(?:of|@)\s+/, '');

  // 3. The food. First the part before the comma, then the whole line.
  const whole = t.replace(/[@"]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!whole) return blank(text, 'unknown', "We can't see a food on this line.");
  const first = t.split(/,| - |@$| (?:mixed|whisked|dissolved|combined) (?:with|in|into) | for (?:the |serving|garnish|frying|topping|dusting|greasing|drizzling)/)[0].replace(/[@"]/g, ' ').replace(/\s+/g, ' ').trim();
  const canned = unit === 'can' || /\bcanned\b|\btinned\b/.test(whole), state = `${whole} ${aside}`;
  const want = canned ? 'canned' : noteRaw && !grams ? 'raw' : COOKED.test(state) && !NOTCOOKED.test(state) ? 'cooked' : /\b(dry|dried|uncooked)\b/.test(state) ? 'dry' : '';
  const vol = cups > 0 && !note;
  const alt = first.split(/ or | \/ /)[0];
  let part = alt, loose = false, hit = match(alt, want, vol) ?? (alt !== first ? match(first, want, vol) : undefined);
  if (hit && !alt.includes(hit.alias)) part = first;
  if (!hit) { part = whole; loose = true; hit = match(whole, want, vol); }
  if (!hit) return { ...blank(text, 'unknown', "Not counted: we don't know this one."), grams: grams || note };
  let food = hit.food, check = '';
  // A cup of chicken or beef only makes sense cooked.
  if (vol && !food.u?.cup) { const alsoCooked = foods.find((f) => f.s === 'cooked' && f.u?.cup && f.a.includes(hit!.alias)); if (alsoCooked) { food = alsoCooked; } }
  const start = part.indexOf(hit.alias), rest = [...part.slice(0, start).split(/[^a-z0-9%é'-]+/), '|', ...part.slice(start + hit.alias.length).split(/[^a-z0-9%é'-]+/)].filter(Boolean);
  const bar = rest.indexOf('|'), kin = new Set(food.a.flatMap((a) => a.split(' '))), strange = (w: string) => !PLAIN.has(w) && !kin.has(w) && !/^\d/.test(w) && w.length > 1;
  const before = rest.slice(0, bar), after = rest.slice(bar + 1);
  // A new word after the food ("chicken nuggets") makes it something else. Describing words ("tightly packed") don't.
  const noun = (w: string) => strange(w) && !/(ed|ly|ing|en)$/.test(w);
  if (!loose && (before.some((w) => OTHER.has(w)) || after.some((w) => OTHER.has(w) || noun(w)))) return { ...blank(text, 'unknown', "Not counted: we're not sure what this is."), grams: grams || note };
  if (before.some(strange)) check = `Counted as ${food.n.toLowerCase()}.`;
  if (want === 'cooked' && food.s === 'raw') check = `We only have this raw, so the count is a bit low for cooked weight.`;

  // 4. Weight.
  const u = food.u ?? {}, boxed = BOX.has(unit);
  let w = grams, buy = 0;
  if (cups) { if (u.cup) w += cups * u.cup; else { w += cups * 236.6; check = 'We guessed the weight of a cup. Type the grams if you know them.'; } }
  if (qty) {
    if (note && (each || boxed)) w += qty * note;
    else if (note) w = note;
    else {
      const byUnit = unit && u[unit], bySize = size && (u[size] ?? (size === 'extra large' || size === 'jumbo' ? u.large : 0));
      const one = byUnit || (!unit || !boxed ? bySize || u.piece || u.medium : 0) || (unit === 'can' && u.can) || 0;
      if (one) { w += qty * one; if (unit && !byUnit && unit !== 'piece') check = check || `We counted ${one} g for one. Type the grams if you know them.`; }
      else return { ...blank(text, 'unknown', `How much does ${boxed ? `the ${unit}` : 'it'} weigh? Type the grams.`), food };
    }
  } else if (note && !each && !grams) w = note;
  if (!found && !w) return { ...blank(text, 'noamount', 'No amount, so not counted.'), food };
  if (canned && food.sh && (boxed || /\bcan\b/.test(text.toLowerCase())) && !cups) { buy = food.net ? w : 0; w *= food.sh; }
  else if (food.net && food.sh) buy = w / food.sh;
  if (food.e) check = check || 'Counted without the bones.';
  if (/chicken breast, raw|chicken thighs|pork chops/i.test(food.n) && qty && !note) check = check || `Sizes vary a lot. We counted ${Math.round(w / qty)} g each.`;
  if (/\boptional\b/.test(state) && w) check = check || 'Marked optional. Delete the line if you skip it.';
  return { ...weigh(blank(text, check ? 'check' : 'ok', check || undefined), food, w, buy || w) };
}

/** Escapes text for HTML. */
export const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export type Total = { k: number; p: number; c: number; f: number; cost: number; lines: Line[] };
/** Adds up a recipe. Prices are $ per gram by price item; a line without a price keeps cost undefined. */
export function total(lines: Line[], prices: Record<string, number>): Total {
  const t: Total = { k: 0, p: 0, c: 0, f: 0, cost: 0, lines };
  for (const l of lines) {
    t.k += l.k; t.p += l.p; t.c += l.c; t.f += l.f;
    const $ = l.food?.i ? prices[l.food.i] : undefined;
    l.cost = $ === undefined ? undefined : $ * l.buy; t.cost += l.cost ?? 0;
  }
  return t;
}
/** One line per ingredient. "2 eggs + 3 egg whites" counts as two; "1 cup + 2 tbsp flour" as one. */
export const readRecipe = (text: string) => text.split(/\n|\r|;|\|/).flatMap((l) => { const h = l.split(/\s(?:\+|plus|&)\s(?=[\d½¼¾⅓⅔])/); return h.length > 1 && h.every((x) => parseLine(x).food) ? h : [l]; }).map(parseLine).filter((l) => l.status !== 'skip');

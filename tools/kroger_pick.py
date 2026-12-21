#!/usr/bin/env python3
"""Turn a Kroger API fetch (data/kroger/<locationId>.json) into a price TSV for tools/add_prices.py.

  python3 tools/kroger_pick.py <locationId> <store id> [--review]

Rules (same as hand pricing): regular price (promo noted), Kroger's own brands first and the cheaper per kg
of those, otherwise the cheapest per kg; produce sold by weight is priced per lb.
data/kroger/picks.csv pins a productId per item when the automatic choice is wrong (item,productId[,pack_g]).
"""
import csv, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
D = ROOT / 'data'
# everyday own brands (organic / premium own brands don't count: the rule is the store's everyday brand)
OWN = {'kroger', 'simple truth', 'smart way', 'heritage farm', 'harris teeter', 'ht traders', 'ralphs', 'fred meyer', 'king soopers',
       "fry's", 'qfc', 'dillons', "smith's", "mariano's", "pick 'n save", 'city market', 'food 4 less', 'foods co', 'jay c', 'pay less', 'bakers', 'gerbes', 'metro market'}
OZ, LB = 28.35, 453.6
# Items priced by drained weight: the label size is the net weight (fish + water). A 5 oz can drains to about 113 g,
# the figure Walmart, H-E-B and Aldi rows use, so Kroger rows must match or Kroger tuna looks 25% better than it is.
DRAINED = {'tuna canned light drained': 113 / 141.75}
PRODUCE = {'banana', 'lemon juice and zest', 'garlic', 'rosemary fresh', 'mint fresh', 'parsley fresh', 'yellow squash', 'green beans', 'carrots',
           'red bell pepper', 'yellow bell pepper', 'green bell pepper', 'onion', 'romaine lettuce', 'spinach fresh', 'avocado', 'tomato',
           'cucumber', 'blueberries', 'blackberries', 'sweet potato', 'potatoes russet', 'whole fish', 'cilantro fresh', 'cherry tomatoes'}
SKIP = ['sparkling', 'seltzer', 'water,', 'beverage', 'drink', 'toddler', 'baby food', 'puffs', 'dental', 'cleanser', 'rinse', 'antiseptic', 'dog', 'cat food', 'wipe', 'body wash', 'shampoo', 'lotion', 'soap', 'deodorant', 'toothpaste', 'mouthwash', 'face', 'candle', 'big deal', 'trail mix', 'sauce', 'coffee', 'burger', 'patties', 'chops', 'crumbs', 'syrup', 'ice cream', 'dressing',
        'dishwashing', 'dish soap', 'detergent', 'cleaner', 'scent', 'aromatherapy', 'mist', 'essential oil', 'air freshener', 'salsa', 'marinade', 'gerber', '2nd foods', 'stage 2', 'pouch', 'happy baby', 'months', 'puree', 'toddler']
# item: (words that must all appear in the description, extra words that rule a product out)
MATCH = {
 'whey protein isolate': ('whey', ['clear whey', 'lemonade', 'dragonfruit', 'fruit', 'juice', 'bar', 'drink', 'shake']), 'egg whole': ('large egg', []), 'milk whole': ('whole milk gallon', ['buttermilk', 'cultured', 'chocolate', 'strawberry', 'lactose', 'ultra', 'a2', 'goat']),
 'banana': ('banana', ['organic', 'red', 'plantain', 'chips']), 'butter salted': ('salted butter', ['unsalted']),
 'baking powder': ('baking powder', []), 'cinnamon ground': ('ground cinnamon', []),
 'chicken breast': ('boneless skinless chicken breast', ['frozen', 'tenderloin', 'thin']), 'olive oil': ('extra virgin olive oil', ['spray']),
 'lemon juice and zest': ('lemon', ['juice', 'organic', 'lime', 'soda', 'tea', 'pepper', 'snaps', 'cookie', 'wafer', 'cake', 'curd', 'candy', 'drop', 'yogurt', 'bar']), 'garlic': ('garlic', ['minced', 'powder', 'salt', 'peeled', 'organic', 'toast', 'bread', 'supplement', 'supports', 'capsule', 'frozen', 'butter', 'sauce', 'cheese', 'chicken', 'pork',
                                      'potato', 'mashed', 'knots', 'texas', 'paste', 'diced', 'chopped', 'elephant', 'tube', 'onion', 'herb']),
 'rosemary fresh': ('rosemary', ['ground', 'leaves', 'dried', 'pork', 'chicken', 'roast', 'turkey', 'bread', 'crackers', 'oil', 'cheese', 'wine', 'salt']), 'kosher salt': ('kosher salt', []),
 'black pepper': ('ground black pepper', []), 'yellow squash': ('squash', ['butternut', 'spaghetti', 'acorn', 'organic', 'zucchini']),
 'green beans': ('green beans', ['canned', 'french style', 'frozen', 'cut green']), 'carrots': ('carrots', ['baby', 'shredded', 'chips', 'organic']),
 'red bell pepper': ('red bell pepper', ['organic', 'roasted', 'corn', 'mix']), 'yellow bell pepper': ('yellow bell pepper', ['organic']),
 'white rice': ('long grain white rice', ['instant', 'microwav', 'boil']), 'red lentils': ('red lentils', ['protein', 'pasta']),
 'onion': ('yellow onion', ['organic']), 'diced tomatoes canned': ('diced tomatoes', ['green chil', 'fire roasted', 'organic']),
 'frozen peas': ('peas', ['snap', 'snow', 'carrots', 'organic', 'canned']), 'cumin ground': ('ground cumin', []),
 'smoked paprika': ('smoked paprika', []), 'greek yogurt plain nonfat': ('plain nonfat greek yogurt', []),
 'rolled oats': ('old fashioned oats', []), 'walnuts': ('walnut', ['candied', 'glazed']), 'chia seeds': ('chia seeds', ['rice', 'quinoa', 'bar', 'pudding']),
 'honey': ('honey', ['graham', 'mustard', 'roasted', 'granola']), 'mint fresh': ('mint', ['chocolate', 'gum', 'tea', 'mouthwash', 'breath', 'tooth', 'floss', 'candy', 'lamb', 'ice cream', 'mints', 'cookie']),
 'shrimp raw': ('raw shrimp', ['cooked']), 'paprika': ('paprika', ['smoked']), 'italian seasoning': ('italian seasoning', []),
 'tuna canned light drained': ('chunk light tuna in water', ['pouch']), 'chicken canned': ('chicken breast', ['soup', 'salad', 'fresh', 'frozen', 'strips', 'grilled']),
 'black beans dry': ('black beans', ['can', 'refried', 'seasoned']), 'black beans canned': ('black bean', ['dry', 'refried', 'seasoned', 'organic']),
 'ground turkey 93': ('ground turkey', []), 'ground beef 80/20': ('ground beef', ['grass']),
 'chicken thigh boneless': ('boneless skinless chicken thigh', []), 'pork loin': ('pork loin', ['tenderloin', 'marinated', 'ribs', 'filet', 'seasoned', 'garlic', 'lemon']),
 'tofu firm': ('firm tofu', []), 'cottage cheese': ('cottage cheese', []), 'peanut butter': ('creamy peanut butter', ['reduced', 'natural']),
 'quinoa': ('quinoa', ['protein', 'rice', 'blend', 'microwav']), 'romaine lettuce': ('romaine', ['salad kit', 'caesar']),
 'spinach fresh': ('spinach', ['frozen', 'blend', 'kale', 'dip', 'wheels', 'pasta', 'wrap', 'artichoke']), 'avocado': ('avocado', ['organic', 'oil', 'guacamole', 'mini', 'frozen', 'diced', 'squeeze', 'tray', 'dressing', 'chips', 'straws', 'kettle', 'salad', 'ranch', 'verde', 'dip']),
 'tomato': ('roma tomato', ['crushed', 'canned', 'paste', 'diced', 'can']), 'cucumber': ('cucumber', ['organic', 'mini', 'english', 'baby', 'water', 'lacroix', 'sparkling', 'salad', 'yogurt', 'lotion']), 'feta cheese': ('feta', ['dairy free', 'vegan', 'plant']),
 'mustard yellow': ('yellow mustard', []), 'blueberries': ('blueberries', ['frozen', 'dried', 'organic']),
 'blackberries': ('blackberries', ['frozen', 'organic', 'strawberr']), 'pumpkin seeds': ('pepitas|pumpkin seeds', []),
 'granola': ('granola', ['bar', 'bites']), 'sweet potato': ('sweet potato', ['cut', 'fries', 'chips', 'organic', 'mashed', 'frozen', 'wedge', 'maple', 'pecan']),
 'cheddar cheese': ('cheddar', ['cracker', 'crackers', 'popcorn']), 'potatoes russet': ('russet potato', ['shredded', 'organic', 'mashed']),
 'green bell pepper': ('green bell pepper', ['organic']), 'parsley fresh': ('parsley', ['flakes', 'dried', 'potato', 'mashed', 'butter', 'pasta', 'seasoning', 'soup', 'rice', 'noodle', 'salt', 'garlic', 'chicken', 'cheese', 'bread']),
 'chocolate chips': ('chocolate chips', ['cookie']),
 'whole fish': ('whole branzino|whole tilapia|whole red snapper|whole snapper|whole sea bream|whole porgy|whole sea bass|whole striped bass|whole fish',
                ['fillet', 'smoked', 'canned', 'steak', 'catfish', 'cat food', 'dog', 'nugget', 'shrimp', 'whole foods']),
 'cilantro fresh': ('cilantro', ['dried', 'flakes', 'lime', 'rice', 'salsa', 'paste', 'seasoning', 'chutney', 'hummus', 'dip', 'recaito', 'cooking base', 'queso', 'verde', 'cheese', 'goya', 'chopped', 'freeze']),
 'spaghetti': ('spaghetti', ['squash', 'rings', 'canned', 'meatball', 'gluten', 'whole wheat', 'protein', 'thin', 'angel', 'organic', 'kit', 'dinner']),
 'cherry tomatoes': ('cherry tomatoes|grape tomatoes', ['canned', 'organic', 'dried', 'sun', 'roasted', 'heirloom', 'mutti', 'ciliegini', 'cento', 'san marzano', 'sauce', 'can ']),
 'parmesan grated': ('grated parmesan|parmesan grated', ['shredded', 'romano', 'blend', 'organic', 'crisps', 'plant', 'vegan', 'garlic', 'bread', 'fresh', 'pepper', 'flakes', 'herb']),
 'tomato paste': ('tomato paste', ['organic', 'tube', 'double', 'basil', 'garlic', 'italian']),
 'garlic powder': ('garlic powder', ['salt', 'pepper', 'onion', 'parsley', 'organic']),
 'corn canned drained': ('whole kernel corn|sweet corn', ['cream', 'frozen', 'organic', 'mexican', 'fiesta', 'white', 'baby', 'cob', 'meal', 'starch', 'tortilla', 'chip', 'pop', 'syrup', 'bread', 'muffin', 'dog', 'flake', 'nugget', 'salsa', 'bean', 'pepper', 'shoepeg']),
 'mushrooms white': ('white mushrooms|mushrooms', ['canned', 'jar', 'soup', 'dried', 'organic', 'portabella', 'portobello', 'bella', 'brown', 'cremini', 'shiitake', 'oyster', 'enoki', 'gravy', 'sauce', 'stems', 'pieces', 'frozen', 'cream', 'blend', 'medley', 'maitake', 'lion', 'supplement', 'coffee', 'capsule', 'stuffed']),
}


def relevant(item, desc):
    d = re.sub(r'[®™]', '', (desc or '').lower())
    if any(w in d for w in SKIP):
        return False
    need, bad = MATCH.get(item, (item, []))
    ok = any(all(w in d for w in alt.split()) for alt in need.split('|'))
    return ok and not any(w in d for w in bad)


EACH_G = {'lemon juice and zest': 50, 'garlic': 40, 'cucumber': 300, 'avocado': 150, 'red bell pepper': 164, 'yellow bell pepper': 164,
          'green bell pepper': 164, 'parsley fresh': 60, 'mint fresh': 30, 'rosemary fresh': 15, 'romaine lettuce': 170, 'onion': 150,
          'sweet potato': 200, 'potatoes russet': 250, 'tomato': 100, 'banana': 120, 'yellow squash': 200, 'tofu firm': 397,
          'cilantro fresh': 60}


def ref_pack(item):
    """Weight of one 'each' unit."""
    return EACH_G.get(item)


def ref_perkg():
    """Median $/kg per item at the stores we price by hand (Walmart, Aldi, H-E-B): the sanity range for API picks."""
    by = {}
    for r in csv.DictReader(l for l in open(D / 'prices.csv') if not l.startswith('#')):
        if r['store'] in ('Walmart', 'Aldi', 'H-E-B') and float(r['pack_g'] or 0) > 0:
            by.setdefault(r['item'], []).append(float(r['price_usd']) / float(r['pack_g']) * 1000)
    return {k: sorted(v)[len(v) // 2] for k, v in by.items()}


def grams(size, item, density):
    s = (size or '').lower().replace('fl. oz', 'fl oz').replace('ounce', 'oz')
    m = re.findall(r'(\d+(?:\.\d+)?(?:/\d+)?)\s*(fl oz|ounce|oz|lb|lbs|gal|ct|count|ea|each|g|kg|qt|pt)\b', s)
    if not m:
        return None
    n, u = m[-1] if not any(x[1] in ('oz', 'lb', 'lbs', 'g', 'kg', 'fl oz') for x in m) else [x for x in m if x[1] in ('oz', 'lb', 'lbs', 'g', 'kg', 'fl oz')][-1]
    n = eval(n) if '/' in n else float(n)  # "1/2 gal"
    pk = re.search(r'/\s*(\d+)\s*pk\b|^(\d+)\s*pk\b|^([2-4])\s*ct\s*/', s) if 'canned' in item else re.search(r'/\s*(\d+)\s*pk\b|^(\d+)\s*pk\b', s)
    mult = int([g for g in pk.groups() if g][0]) if pk else 1
    if u == 'oz': g = n * OZ
    elif u in ('lb', 'lbs'): g = n * LB
    elif u == 'g': g = n
    elif u == 'kg': g = n * 1000
    elif u == 'fl oz': g = n * 29.57 * density
    elif u == 'gal': g = n * 3900
    elif u == 'qt': g = n * 975
    elif u == 'pt': g = n * 487
    elif u in ('ct', 'count'): g = n * 50 if item == 'egg whole' else (ref_pack(item) or 0) * n
    else: g = (ref_pack(item) or 0) * n
    return g * mult if g else None


def main():
    loc, sid = sys.argv[1], sys.argv[2]
    data = json.load(open(D / 'kroger' / f'{loc}.json'))
    ref = ref_perkg()
    pins = {}
    pf = D / 'kroger' / 'picks.csv'
    if pf.exists():
        for r in csv.DictReader(l for l in open(pf) if not l.startswith('#')):
            pins[r['item']] = r
    out = open(D / 'todo' / f'{sid}.tsv', 'w')
    out.write('item\tproduct\tpack_g\tprice\turl\tunranked\n')
    for item, v in data.items():
        density = 0.92 if 'oil' in item else 1.0
        cands = []
        for r in v['results']:
            if not r.get('regular') or not relevant(item, r.get('desc')):
                continue
            if r.get('soldBy') == 'WEIGHT':
                g = LB
            else:
                g = grams(r.get('size'), item, density)
            if not g:
                continue
            if item in PRODUCE and re.match(r'\s*(\d+)\s*ct', r.get('size') or '') and int(re.match(r'\s*(\d+)', r['size']).group(1)) > 6 and r['regular'] < 3:
                continue
            perkg = r['regular'] / g * 1000
            if item in ref and not (ref[item] / 3 <= perkg <= ref[item] * 4):
                continue
            cands.append({**r, 'g': g, 'perkg': r['regular'] / g * 1000, 'own': (r.get('brand') or '').lower() in OWN and 'organic' not in (r.get('desc') or '').lower()})
        pick = None
        if item in pins:
            pick = next((c for c in cands if c['id'] == pins[item]['productId']), None)
            if pick and pins[item].get('pack_g'):
                pick['g'] = float(pins[item]['pack_g'])
        if not pick and cands:
            own = [c for c in cands if c['own']]
            pick = min(cands if item in PRODUCE else (own or cands), key=lambda c: c['perkg'])
        if '--review' in sys.argv:
            print(f"{item[:22]:22} -> " + (f"{pick['brand']}|{pick['desc'][:50]}|{pick['size']}|${pick['regular']}|{pick['g']:.0f}g|${pick['perkg']:.2f}/kg" if pick else 'NONE'))
        if not pick:
            continue
        if item in DRAINED:
            pick['g'] = pick['g'] * DRAINED[item]
        name = re.sub(r'[®™]', '', pick['desc']).strip()
        note = f" {pick['size']}" if pick.get('size') and pick.get('soldBy') != 'WEIGHT' else ' (sold by weight, per lb)'
        if pick.get('promo') and pick['promo'] < pick['regular']:
            note += f" (regular price - on sale at ${pick['promo']:.2f})"
        out.write('\t'.join([item, name + note, f"{pick['g']:.1f}", f"{pick['regular']:.2f}",
                             f"https://www.kroger.com/p/x/{pick['id']}", '']) + '\n')


main()

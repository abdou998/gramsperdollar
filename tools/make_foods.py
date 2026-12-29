"""Builds the recipe calculator's food data from USDA SR28.

  npm pack fda-nutrient-database      (public domain USDA data: ABBREV.txt and FOOD_DES.txt)
  python3 tools/make_foods.py <folder with ABBREV.txt and FOOD_DES.txt>

Writes src/data/recipe_foods.json (foods matched by name, from data/recipe_foods.psv) and public/data/usda-foods.json (all foods but baby food, loaded only when someone searches).
"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
src = Path(sys.argv[1])
strip = lambda l: [x.strip('~') for x in l.rstrip('\r\n').split('^')]
desc = {c[0]: c[2] for c in map(strip, open(src / 'FOOD_DES.txt', encoding='latin-1'))}
rows = {c[0]: c for c in map(strip, open(src / 'ABBREV.txt', encoding='latin-1'))}
num = lambda x: float(x) if x else 0.0
r1 = lambda x: int(x) if float(x) == int(x) else round(x, 2)

def cup_of(c):
    """Grams in a US cup, from the food's own measures. Cup beats tablespoon beats teaspoon; whipped, melted, puréed and yield measures don't count."""
    best = {}
    for w, m in ((c[48], c[49]), (c[50], c[51])):
        m = m.strip()
        x = re.match(r'(\d*\.?\d+)\s*(cup|tbsp|tablespoons?|tsp|teaspoons?|fl oz)\b', m)
        if not w or not x or re.search(r'whipped,|melted|yield|pureed|ground|sifted|hulls|in shell|with pits', m.replace('unsifted', '')):
            if not (x and 'fluid' in m): continue
        n, u = float(x[1]), x[2]
        k = {'c': 1, 'f': 8}.get(u[0]) or (16 if u.startswith('tb') or u.startswith('table') else 48)
        rank = {1: 0, 8: 1, 16: 2, 48: 3}[k]
        if rank not in best: best[rank] = float(w) / n * k
    return round(best[min(best)], 1) if best else 0

out, bad = [], []
for l in open(ROOT / 'data/recipe_foods.psv', encoding='utf-8'):
    if l.startswith('#') or not l.strip(): continue
    ndb, name, words, state, extra, item = [x.strip() for x in l.rstrip('\n').split('|')]
    c = rows.get(ndb)
    if not c: bad.append(l); continue
    u = {k.strip(): float(v) for k, v in (x.split('=') for x in extra.split(',') if x)}
    f = {'n': name, 'a': [w.strip().lower() for w in words.split(',')], 'k': r1(num(c[3])), 'p': r1(num(c[4])), 'c': r1(num(c[7])), 'f': r1(num(c[5]))}
    if state: f['s'] = state
    if 'cup' not in u and 'tbsp' not in u and 'tsp' not in u:
        cup = cup_of(c)
        if cup: u['cup'] = cup
    if 'tbsp' in u and 'cup' not in u: u['cup'] = u.pop('tbsp') * 16
    if 'tsp' in u and 'cup' not in u: u['cup'] = u.pop('tsp') * 48
    for k, key in (('share', 'sh'), ('edible', 'e')):
        if k in u: f[key] = u.pop(k)
    if u: f['u'] = {k: r1(v) for k, v in u.items()}
    if item:
        if item.endswith('+'): f['net'] = 1
        f['i'] = item.rstrip('+*')
    out.append(f)
if bad: sys.exit('No such food:\n' + ''.join(bad))
(ROOT / 'src/data/recipe_foods.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
every = [[desc[i], r1(num(c[3])), r1(num(c[4])), r1(num(c[7])), r1(num(c[5])), cup_of(c)] for i, c in sorted(rows.items(), key=lambda t: desc[t[0]]) if c[3] and not re.match(r'Babyfood|Infant formula|Child formula', desc[i])]
(ROOT / 'public/data').mkdir(exist_ok=True)
(ROOT / 'public/data/usda-foods.json').write_text(json.dumps(every, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(out), 'named foods,', len(every), 'USDA foods')
nocup = [f['n'] for f in out if 'cup' not in f.get('u', {})]
print('no cup weight:', ', '.join(nocup))

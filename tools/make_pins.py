# Pinterest pin images (1000x1500) for every priced recipe -> public/pins/<slug>.jpg.
# Run after mealmath: python3 tools/make_pins.py  (needs Python Playwright + Chromium and node_modules for the fonts).
# Three designs: <slug>.jpg (A: photo + tag + name), <slug>-b.jpg (B: big price headline) and <slug>-c.jpg (C: what it costs
# at different stores), so a recipe can get fresh Pins over time (Pinterest favours new images).
# Stock photos are labelled "stock photo" on the pin; Sanae's are not.
import json, sys, pathlib, html
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'pins'; OUT.mkdir(parents=True, exist_ok=True)
F = ROOT / 'node_modules/@fontsource-variable'
recipes = json.load(open(ROOT / 'src/data/recipes.json'))
stores = json.load(open(ROOT / 'src/data/stores.json'))

def best(r):
    st = r['stores']; k = max(st, key=lambda s: st[s]['protein_g_per_dollar'] or 0); return k, st[k]

def page(r):
    sid, s = best(r)
    total = (r.get('prep_minutes') or 0) + (r.get('cook_minutes') or 0)
    name = r.get('seo_name') or r['name']
    img = (ROOT / 'src/assets/images' / r['image']).as_uri()
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: B; src: url({(F/'bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2').as_uri()}) format('woff2'); font-weight: 200 800; }}
@font-face {{ font-family: S; src: url({(F/'source-serif-4/files/source-serif-4-latin-opsz-normal.woff2').as_uri()}) format('woff2'); font-weight: 200 900; }}
* {{ box-sizing: border-box; margin: 0; }}
body {{ width: 1000px; height: 1500px; background: #f2f4ec; font-family: B; color: #1d2b20; overflow: hidden; }}
.ph {{ position: absolute; left: 40px; top: 40px; width: 920px; height: 860px; border-radius: 90px 22px 90px 22px; overflow: hidden; }}
.ph img {{ width: 100%; height: 100%; object-fit: cover; }}
.tag {{ position: absolute; left: 70px; top: 810px; background: #ffd23f; border-radius: 14px; padding: 18px 28px 20px; box-shadow: inset 0 -8px 0 rgba(0,0,0,.12); display: flex; align-items: flex-end; gap: 14px; }}
.tag b {{ font-size: 104px; font-weight: 800; letter-spacing: -3px; line-height: .9; }}
.tag span {{ font-size: 30px; font-weight: 650; line-height: 1.05; padding-bottom: 8px; }}
.txt {{ position: absolute; left: 70px; right: 70px; top: 990px; }}
h1 {{ font-size: {78 if len(name) < 30 else 66}px; line-height: 1.02; letter-spacing: -2.5px; font-weight: 800; }}
.facts {{ margin-top: 28px; display: flex; gap: 34px; font-size: 38px; font-weight: 650; color: #3d6b35; }}
.foot {{ position: absolute; left: 70px; right: 70px; bottom: 50px; font-family: S; font-size: 30px; color: #566454; display: flex; justify-content: space-between; }}
.foot strong {{ font-family: B; color: #1d2b20; }}
</style></head><body>
<div class="ph"><img src="{img}"></div>
<div class="tag"><b>{s['protein_g_per_dollar']:.1f}</b><span>g protein<br>per $1</span></div>
<div class="txt"><h1>{html.escape(name)}</h1>
<div class="facts"><span>{round(r['protein_g_per_serving'])} g protein</span><span>${s['cost_per_serving']:.2f} a serving</span>{f'<span>{total} min</span>' if total else ''}</div></div>
<div class="foot"><span>Priced at {stores[sid]['store']}, {stores[sid]['city']}{'' if 'Sanae' in (r.get('image_credit') or '') else ' · stock photo'}</span><strong>gramsperdollar.com</strong></div>
</body></html>'''

def page_b(r):
    sid, s = best(r)
    total = (r.get('prep_minutes') or 0) + (r.get('cook_minutes') or 0)
    name = r.get('seo_name') or r['name']
    img = (ROOT / 'src/assets/images' / r['image']).as_uri()
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: B; src: url({(F/'bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2').as_uri()}) format('woff2'); font-weight: 200 800; }}
@font-face {{ font-family: S; src: url({(F/'source-serif-4/files/source-serif-4-latin-opsz-normal.woff2').as_uri()}) format('woff2'); font-weight: 200 900; }}
* {{ box-sizing: border-box; margin: 0; }}
body {{ width: 1000px; height: 1500px; background: #3d6b35; font-family: B; color: #fff; overflow: hidden; }}
.top {{ padding: 70px 70px 0; }}
.kick {{ font-size: 36px; font-weight: 650; color: #ffd23f; letter-spacing: .5px; }}
h1 {{ margin-top: 14px; font-size: 112px; line-height: .95; letter-spacing: -4px; font-weight: 800; }}
h2 {{ margin-top: 22px; font-family: S; font-weight: 500; font-size: 44px; line-height: 1.15; color: #e8efe3; }}
.ph {{ position: absolute; left: 40px; right: 40px; bottom: 120px; height: 720px; border-radius: 22px 90px 22px 90px; overflow: hidden; }}
.ph img {{ width: 100%; height: 100%; object-fit: cover; }}
.tag {{ position: absolute; right: 70px; bottom: 150px; background: #ffd23f; color: #1d2b20; border-radius: 14px; padding: 14px 22px 16px; box-shadow: inset 0 -8px 0 rgba(0,0,0,.12); display: flex; align-items: flex-end; gap: 12px; }}
.tag b {{ font-size: 80px; font-weight: 800; letter-spacing: -2px; line-height: .9; }}
.tag span {{ font-size: 26px; font-weight: 650; line-height: 1.05; padding-bottom: 6px; }}
.foot {{ position: absolute; left: 70px; right: 70px; bottom: 45px; font-family: S; font-size: 30px; color: #e8efe3; display: flex; justify-content: space-between; }}
.foot strong {{ font-family: B; color: #fff; }}
</style></head><body>
<div class="top"><div class="kick">HIGH-PROTEIN MEAL PREP{f' · {total} MIN' if total else ''}</div>
<h1>{round(r['protein_g_per_serving'])} g protein for ${s['cost_per_serving']:.2f}</h1>
<h2>{html.escape(name)}</h2></div>
<div class="ph"><img src="{img}"></div>
<div class="tag"><b>{s['protein_g_per_dollar']:.1f}</b><span>g protein<br>per $1</span></div>
<div class="foot"><span>Priced at {stores[sid]['store']}, {stores[sid]['city']}{'' if 'Sanae' in (r.get('image_credit') or '') else ' · stock photo'}</span><strong>gramsperdollar.com</strong></div>
</body></html>'''

def page_c(r):
    st = sorted(((k, v) for k, v in r['stores'].items() if v.get('cost_per_serving')), key=lambda kv: kv[1]['cost_per_serving'])
    rows = st[:3] + ([st[-1]] if len(st) > 3 else [])
    name = r.get('seo_name') or r['name']
    img = (ROOT / 'src/assets/images' / r['image']).as_uri()
    trs = ''.join(f"<tr class='{'win' if i == 0 else ''}'><td>{stores[k]['store']}, {stores[k]['city']}</td><td>${v['cost_per_serving']:.2f}</td></tr>"
                  + ("<tr class='gap'><td>…</td><td></td></tr>" if len(st) > 4 and i == 2 else '') for i, (k, v) in enumerate(rows))
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: B; src: url({(F/'bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2').as_uri()}) format('woff2'); font-weight: 200 800; }}
@font-face {{ font-family: S; src: url({(F/'source-serif-4/files/source-serif-4-latin-opsz-normal.woff2').as_uri()}) format('woff2'); font-weight: 200 900; }}
* {{ box-sizing: border-box; margin: 0; }}
body {{ width: 1000px; height: 1500px; background: #f2f4ec; font-family: B; color: #1d2b20; overflow: hidden; }}
.ph {{ position: absolute; left: 0; top: 0; width: 1000px; height: 780px; overflow: hidden; }}
.ph img {{ width: 100%; height: 100%; object-fit: cover; }}
.box {{ position: absolute; left: 50px; right: 50px; top: 700px; background: #fff; border-radius: 28px; padding: 44px 50px 36px; box-shadow: 0 10px 30px rgba(0,0,0,.08); }}
.kick {{ font-size: 30px; font-weight: 700; color: #3d6b35; letter-spacing: 1px; }}
h1 {{ margin-top: 10px; font-size: {68 if len(name) < 32 else 56}px; line-height: 1.02; letter-spacing: -2px; font-weight: 800; }}
h2 {{ margin-top: 18px; font-size: 36px; font-weight: 650; }}
table {{ margin-top: 22px; width: 100%; border-collapse: collapse; font-size: 36px; }}
td {{ padding: 14px 6px; border-top: 2px solid #e4ead8; }}
td:last-child {{ text-align: right; font-weight: 800; }}
tr.win td {{ background: #ffd23f; }}
tr.win td:first-child {{ border-radius: 12px 0 0 12px; padding-left: 16px; }} tr.win td:last-child {{ border-radius: 0 12px 12px 0; padding-right: 16px; }}
tr.gap td {{ color: #566454; padding: 2px 6px; border: 0; }}
.foot {{ position: absolute; left: 70px; right: 70px; bottom: 44px; font-family: S; font-size: 30px; color: #566454; display: flex; justify-content: space-between; }}
.foot strong {{ font-family: B; color: #1d2b20; }}
</style></head><body>
<div class="ph"><img src="{img}"></div>
<div class="box"><div class="kick">SAME RECIPE, DIFFERENT STORES</div><h1>{html.escape(name)}</h1>
<h2>{round(r['protein_g_per_serving'])} g protein a serving. What it costs:</h2>
<table>{trs}</table></div>
<div class="foot"><span>Real shelf prices, {len(st)} stores{'' if 'Sanae' in (r.get('image_credit') or '') else ' · stock photo'}</span><strong>gramsperdollar.com</strong></div>
</body></html>'''

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1000, 'height': 1500})
    for r in recipes:
        f = pathlib.Path('/tmp') / f"{r['slug']}.html"; f.write_text(page(r))
        pg.goto(f.as_uri()); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / f"{r['slug']}.jpg"), type='jpeg', quality=86)
        f.write_text(page_b(r)); pg.goto(f.as_uri()); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / f"{r['slug']}-b.jpg"), type='jpeg', quality=86)
        f.write_text(page_c(r)); pg.goto(f.as_uri()); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / f"{r['slug']}-c.jpg"), type='jpeg', quality=86)
        print(r['slug'])
    b.close()

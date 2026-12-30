#!/usr/bin/env python3
"""make_og.py — 1200x675 share images (Google Discover, social previews) drawn from our own price data.

Each data page gets a picture of its own numbers instead of the generic logo card: a bar chart with a headline.
Writes public/og/*.png. Run after mealmath.py and protein_index.py (the monthly Kroger Action does).
Needs Pillow only (pip install pillow). Font: Bricolage Grotesque (SIL OFL, tools/fonts).

  python3 tools/make_og.py
"""
from __future__ import annotations

import json
import re
import statistics
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
OUT = ROOT / "public" / "og"
FONTS = ROOT / "tools" / "fonts"
W, H = 1200, 675
PAPER, INK, MUTED, BASIL, TAG, RULE, SURFACE = "#f2f4ec", "#1d2b20", "#566454", "#3d6b35", "#ffd23f", "#cfd8c2", "#e4ead8"
MONTHS = "January February March April May June July August September October November December".split()


def font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONTS / f"BricolageGrotesque-{'Bold' if bold else 'Regular'}.ttf"), size)


def month_label(ym: str) -> str:
    y, m = ym.split("-")
    return f"{MONTHS[int(m) - 1]} {y}"


def slug(s: str) -> str:
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", s.lower()))


def store_slug(name: str) -> str:
    return slug(re.sub(r"['’-]", "", name))


def plain(n: str) -> str:
    return re.sub(r"\s*\([^)]*\)", "", n)


def wrap(d: ImageDraw.ImageDraw, text: str, f, width: int) -> list[str]:
    lines, cur = [], ""
    for w in text.split():
        t = f"{cur} {w}".strip()
        if d.textlength(t, font=f) <= width or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    return lines + [cur] if cur else lines


def card(name: str, kicker: str, title: str, bars: list[tuple[str, float, str]], unit_note: str, best: str = "max", size: tuple[int, int] = (1200, 675), out: Path | None = None, text_w: int = 120) -> None:
    """bars: (label, value, value text). best: which bar is highlighted yellow ('max' or 'min').
    size: (1200, 675) share card, or (1000, 1500) for a Pinterest pin; out: folder (default public/og)."""
    W, H = size
    tall = H > W
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    x0 = 64
    d.text((x0, 48), kicker.upper(), font=font(34 if tall else 24), fill=BASIL)
    tf = font(74 if tall else 54)
    lines = wrap(d, title, tf, W - 2 * x0)
    if len(lines) > 2:
        tf = font(60 if tall else 44)
        lines = wrap(d, title, tf, W - 2 * x0)[:3]
    y = 104 if tall else 86
    for ln in lines:
        d.text((x0, y), ln, font=tf, fill=INK)
        y += int(tf.size * 1.08)
    # chart
    top, bottom = y + 22, H - 78
    n = max(1, len(bars))
    row = min(110 if tall else 52, (bottom - top) / n)
    bh = row * 0.68
    fs = 36 if tall else 26
    lf, vf = font(int(min(fs, row * 0.55)), False), font(int(min(fs, row * 0.55)))
    label_w = max(d.textlength(b[0], font=lf) for b in bars) + 18 if bars else 0
    label_w = min(label_w, 470 if tall else 430)
    vmax = max(b[1] for b in bars) or 1
    pick = max(bars, key=lambda b: b[1]) if best == "max" else min(bars, key=lambda b: b[1])
    span = W - x0 - label_w - x0 - text_w
    for i, (lab, v, vt) in enumerate(bars):
        yy = top + i * row
        cy = yy + row / 2
        while d.textlength(lab, font=lf) > label_w - 18 and len(lab) > 4:
            lab = lab[:-2].rstrip() + "…" if not lab.endswith("…") else lab[:-2].rstrip() + "…"
        d.text((x0 + label_w - 18, cy), lab, font=lf, fill=INK, anchor="rm")
        bw = max(6, span * v / vmax)
        bx = x0 + label_w
        d.rounded_rectangle((bx, cy - bh / 2, bx + bw, cy + bh / 2), radius=6, fill=TAG if (lab, v, vt) == pick or (v == pick[1] and vt == pick[2]) else BASIL)
        d.text((bx + bw + 12, cy), vt, font=vf, fill=INK, anchor="lm")
    # footer
    d.line((x0, H - 62, W - x0, H - 62), fill=RULE, width=2)
    d.rounded_rectangle((x0, H - 50, x0 + 58, H - 16), radius=8, fill=TAG)
    d.text((x0 + 29, H - 33), "g/$", font=font(22), fill=INK, anchor="mm")
    d.text((x0 + 72, H - 33), "gramsperdollar.com", font=font(30 if tall else 26), fill=INK, anchor="lm")
    d.text((W - x0, H - 33), unit_note, font=font(26 if tall else 22, False), fill=MUTED, anchor="rm")
    dest = out or OUT
    dest.mkdir(parents=True, exist_ok=True)
    im.save(dest / f"{name}.png")


def main() -> None:
    stores = json.loads((DATA / "stores.json").read_text())
    rank = {k: v for k, v in json.loads((DATA / "protein_rank.json").read_text()).items() if len(v) >= 10 and k in stores}
    idx = json.loads((DATA / "protein_index.json").read_text())["stores"]
    where = lambda i: f"{stores[i]['store']}, {stores[i]['city']}"
    latest = max(r["checked"] for rows in rank.values() for r in rows)
    mon = month_label(latest)
    basket = sorted(((i, e[-1]["cost"]) for i, e in idx.items() if i in rank), key=lambda x: x[1])
    typical = statistics.median(c for _, c in basket)

    # Index + hub: 300 g basket per store, cheapest first.
    bars = [(where(i), c, f"${c:.2f}") for i, c in basket]
    card("protein-price-index", f"Protein Price Index · {mon}", f"300 g of protein costs ${basket[0][1]:.2f} at {where(basket[0][0])}, ${typical:.2f} at a typical store",
         bars, "30 g of protein from 10 everyday foods", best="min")
    card("cheapest-protein", f"Cheapest protein · {mon}", f"{len(rank)} US supermarkets ranked by what 300 g of protein costs",
         bars, "Real shelf prices, store brands", best="min")

    # By state: the cheapest store we price in each state.
    by_state: dict[str, list[str]] = {}
    for i in rank:
        by_state.setdefault(stores[i]["state"], []).append(i)
    cost = dict(basket)
    st_bars = sorted(((f"{s}: {stores[min(ids, key=lambda i: cost.get(i, 1e9))]['store']}", min(cost.get(i, 1e9) for i in ids)) for s, ids in by_state.items()), key=lambda x: x[1])
    card("cheapest-grocery-store-for-protein-by-state", f"State by state · {mon}", "The cheapest grocery store for protein in every state we track",
         [(l, c, f"${c:.2f}") for l, c in st_bars], "Cost of 300 g of protein, cheapest store", best="min")

    # Each state with 2+ stores: its stores by basket cost.
    for s, ids in by_state.items():
        if len(ids) >= 2:
            sb = sorted(((where(i), cost[i]) for i in ids if i in cost), key=lambda x: x[1])
            card(f"state-{slug(s)}", f"{s} · {mon}", f"Cheapest grocery store in {s} for protein: {sb[0][0].split(',')[0]}",
                 [(l, c, f"${c:.2f}") for l, c in sb], "Cost of 300 g of protein", best="min")

    # Each store: its 6 best-value foods, grams of protein per $1.
    for i, rows in rank.items():
        top = rows[:6]
        card(f"store-{slug(stores[i]['state'])}-{store_slug(stores[i]['store'])}", f"{where(i)} · {month_label(max(r['checked'] for r in rows))}",
             f"Cheapest protein at {stores[i]['store']}: {plain(rows[0]['name']).lower()} leads {len(rows)} foods",
             [(plain(r["name"]), r["protein_per_dollar"], f"{r['protein_per_dollar']:.1f} g") for r in top], "Grams of protein per $1")

    # Walmart guide: Houston Walmart's best-value foods.
    if "walmart-tx" in rank:
        rows = rank["walmart-tx"]
        card("cheapest-protein-at-walmart", f"Walmart · {mon}", f"Cheapest protein at Walmart: {len(rows)} foods ranked by protein per $1",
             [(plain(r["name"]), r["protein_per_dollar"], f"{r['protein_per_dollar']:.1f} g") for r in rows[:6]], "Grams of protein per $1, Walmart Houston")

    # Aldi guide: same card as the Walmart one.
    if "aldi-tx" in rank:
        rows = rank["aldi-tx"]
        card("cheapest-protein-at-aldi", f"Aldi · {month_label(max(r['checked'] for r in rows))}", f"Cheapest protein at Aldi: {len(rows)} foods ranked by protein per $1",
             [(plain(r["name"]), r["protein_per_dollar"], f"{r['protein_per_dollar']:.1f} g") for r in rows[:6]], "Grams of protein per $1, Aldi Houston")

    # Protein per dollar chart: the typical (median) store, foods sold at 5+ stores. Same rule as typicalFoods() in src/lib/data.ts.
    foods: dict[str, list[dict]] = {}
    for rows in rank.values():
        for r in rows:
            foods.setdefault(r["item"], []).append(r)
    typical_foods = sorted(((statistics.median(x["protein_per_dollar"] for x in v), re.sub(r"\s*\((boneless|nonfat|extra firm|frozen raw)\)", "", v[0]["name"]))
                            for v in foods.values() if len(v) >= 5), reverse=True)
    chart = [(n, v, f"{v:.1f} g") for v, n in typical_foods]
    card("cheapest-protein-sources", f"Protein per dollar chart · {mon}", f"The cheapest protein sources at {len(rank)} US supermarkets",
         chart[:7], "Grams of protein per $1, typical store")
    card("data-protein-per-dollar-chart", f"Protein per dollar chart · {mon}", "How much protein does $1 buy?",
         chart, f"Typical price at {len(rank)} supermarkets", size=(1000, 1500), out=ROOT / "public" / "pins")

    # Houston head-to-head article.
    hou = [i for i in ("aldi-tx", "heb-tx", "walmart-tx") if i in cost]
    if len(hou) == 3:
        hb = sorted(((stores[i]["store"], cost[i]) for i in hou), key=lambda x: x[1])
        card("aldi-vs-heb-vs-walmart-houston", f"Houston · {month_label(max(r['checked'] for i in hou for r in rank[i]))}", f"Aldi vs H-E-B vs Walmart: {hb[0][0]} is cheapest for protein",
             [(l, c, f"${c:.2f}") for l, c in hb], "Cost of 300 g of protein", best="min")

    # Calculator: the best prices we've found, as a teaser.
    best: dict[str, tuple[float, str]] = {}
    for i, rows in rank.items():
        for r in rows:
            if r["item"] not in best or r["protein_per_dollar"] > best[r["item"]][0]:
                best[r["item"]] = (r["protein_per_dollar"], plain(r["name"]))
    tb = sorted(best.values(), reverse=True)[:6]
    card("protein-per-dollar-calculator", "Free calculator", "How much protein does $1 buy? Check any food in seconds",
         [(n, v, f"{v:.1f} g") for v, n in tb], "Best prices we've found, g protein per $1")
    # Raw to cooked chicken breast: same figures as src/lib/cooked.ts (USDA cooking yield 0.73, 22.5 g protein per 100 g raw).
    cooked = lambda ounces: [(f"{oz} oz raw", oz * 0.73, f"{oz * 0.73:.1f} oz, {oz * 28.3495 * 0.225:.0f} g protein") for oz in ounces]
    for nm, kw in (("raw-to-cooked-chicken-calculator", {}), ("data-raw-to-cooked-chicken", dict(size=(1000, 1500), out=ROOT / "public" / "pins"))):
        card(nm, "Raw to cooked chart", "How much does chicken breast weigh once it's cooked?", cooked((4, 5, 6, 7, 8, 10, 12, 14, 16) if kw else (4, 6, 8, 12, 16)), "USDA cooking yields", text_w=390 if kw else 270, **kw)
    # The other small tools: same figures as src/lib/beef.ts, src/lib/chickencuts.ts and data/nutrition.csv.
    beef = [(n, k * 0.85, f"{k * 0.85:.0f}") for n, k in (("70/30", 270), ("80/20", 272), ("85/15", 256), ("90/10", 230), ("93/7", 209), ("95/5", 193))]
    cuts = [("Boneless breasts", 0.73), ("Boneless thighs", 0.63), ("Bone-in breasts", 0.56), ("Bone-in thighs", 0.43), ("Drumsticks", 0.41), ("Whole chicken", 0.36), ("Whole wings", 0.26)]
    meat = [(n, v, f"{v * 16:.1f} oz") for n, v in cuts]
    nut = {l.split(",")[0]: l.split(",") for l in (ROOT / "data" / "nutrition.csv").read_text().splitlines()[1:]}
    show = [("Canned light tuna", "tuna canned light drained"), ("Shrimp", "shrimp raw"), ("Chicken breast", "chicken breast"), ("Greek yogurt", "greek yogurt plain nonfat"),
            ("Ground turkey 93/7", "ground turkey 93"), ("Tofu", "tofu firm"), ("Cottage cheese", "cottage cheese"), ("Eggs", "egg whole"), ("Ground beef 80/20", "ground beef 80/20"), ("Black beans", "black beans dry"), ("Whole milk", "milk whole")]
    ratio = [(n, float(nut[i][2]) / float(nut[i][1]), f"{float(nut[i][2]) / float(nut[i][1]):.1f}") for n, i in show]
    for tall_pin in (False, True):
        kw = dict(size=(1000, 1500), out=ROOT / "public" / "pins") if tall_pin else {}
        nm = lambda a, b: b if tall_pin else a
        card(nm("ground-beef-calories-calculator", "data-drained-ground-beef-calories"), "Ground beef calories", "Calories in 3 oz of cooked, drained ground beef", beef, "USDA FoodData Central", best="min", **kw)
        card(nm("bone-in-vs-boneless-chicken-calculator", "data-meat-from-1-lb-chicken"), "Bone-in vs boneless", "How much cooked meat do you get from 1 lb of chicken?", meat, "USDA, meat without skin", **kw)
        card(nm("protein-to-calorie-ratio-calculator", "data-protein-to-calorie-ratio"), "The 10 to 1 protein rule", "Calories per gram of protein: under 10 passes", ratio if tall_pin else [ratio[i] for i in (0, 2, 3, 4, 6, 7, 8)], "Lower is better", best="min", **kw)
    # Recipe calorie calculator: calories in everyday recipe amounts, from the same file the calculator uses.
    named = {f["n"]: f for f in json.loads((DATA / "recipe_foods.json").read_text())}
    amounts = [("1 cup dry rice", "White rice, dry", "cup", 1), ("1 cup shredded cheddar", "Cheddar cheese", "cup", 1), ("¼ cup peanut butter", "Peanut butter", "cup", 0.25), ("1 cup rolled oats", "Oats, dry", "cup", 1),
               ("1 avocado", "Avocado", "piece", 1), ("2 tbsp mayo", "Mayonnaise", "cup", 0.125), ("2 large eggs", "Egg, whole", "large", 2), ("1 tbsp olive oil", "Olive oil", "cup", 1 / 16), ("1 tbsp butter", "Butter, salted", "cup", 1 / 16), ("1 cup broccoli", "Broccoli", "cup", 1)]
    kc = sorted(((lab, named[n]["k"] / 100 * named[n]["u"][u] * q) for lab, n, u, q in amounts), key=lambda x: -x[1])
    kb = [(lab, v, f"{v:.0f}") for lab, v in kc]
    card("recipe-calorie-calculator", "Free calculator", "Paste a recipe, get the calories, protein and cost per serving", [kb[i] for i in (0, 1, 2, 4, 7, 9)], "Calories, USDA food data")
    card("data-calories-in-recipe-ingredients", "Calorie chart", "The calories in everyday recipe ingredients", kb, "USDA food data", size=(1000, 1500), out=ROOT / "public" / "pins")
    # Tall versions for Pinterest (public/pins/data-*.png).
    PINS = ROOT / "public" / "pins"
    tall = dict(size=(1000, 1500), out=PINS)
    card("data-protein-price-index", f"Protein Price Index · {mon}", f"What 300 g of protein costs at {len(basket)} US supermarkets",
         bars, "30 g protein from each of 10 foods", best="min", **tall)
    card("data-cheapest-store-by-state", f"State by state · {mon}", "The cheapest grocery store for protein in every state we track",
         [(l, c, f"${c:.2f}") for l, c in st_bars], "Cost of 300 g of protein", best="min", **tall)
    cheap30 = {}
    for i, rows in rank.items():
        for r in rows:
            c30 = 30 / r["protein_per_dollar"]
            if (r.get("protein_share") or 0) < 0.15:
                continue  # rice, oats etc. are cheap but mostly carbs
            if r["item"] not in cheap30 or c30 < cheap30[r["item"]][0]:
                cheap30[r["item"]] = (c30, plain(r["name"]))
    cb = sorted(cheap30.values())[:8]
    card("data-cheapest-protein-foods", f"Cheap high-protein grocery list · {mon}", "The cheapest ways to buy 30g of protein in the US right now",
         [(n, c, f"${c:.2f}") for c, n in cb], "Cost of 30 g protein, best store", best="min", **tall)
    card("data-protein-calculator", "Free calculator", "How much protein does $1 buy? Check any food in seconds",
         [(n, v, f"{v:.1f} g") for v, n in tb], "Best price found, g protein per $1", **tall)
    print(f"wrote {len(list(OUT.glob('*.png')))} images to {OUT.relative_to(ROOT)} + 5 tall pins")


if __name__ == "__main__":
    main()

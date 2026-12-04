#!/usr/bin/env python3
"""protein_index.py — the monthly Protein Price Index.

What 300 g of protein costs at each store: 30 g of protein from each of 10 everyday foods that every store sells
(the "basket"). Reads src/data/protein_rank.json (built by mealmath.py) and keeps a monthly history per store in
src/data/protein_index.json. A store's month is the month most of its basket prices were checked; a store only gets a
new entry when its basket was re-priced, so unchanged prices never show up as "no change this month".

  python3 tools/protein_index.py              # add/refresh this month's entries from the current rankings
  python3 tools/protein_index.py --backfill   # rebuild the history from every committed version of the rankings (git)

Run after mealmath.py (the monthly Kroger Action does).
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RANK = ROOT / "src" / "data" / "protein_rank.json"
OUT = ROOT / "src" / "data" / "protein_index.json"
STORES = ROOT / "src" / "data" / "stores.json"

# Every store we price sells all of these. Change the list and the history has to be rebuilt (--backfill).
BASKET = [
    "chicken breast", "chicken thigh boneless", "ground beef 80/20", "egg whole", "milk whole",
    "greek yogurt plain nonfat", "cottage cheese", "tuna canned light drained", "black beans canned", "peanut butter",
]


def snapshot(rank: dict) -> dict[str, dict]:
    """{store: {month, cost, items: {item: cost of 30 g protein}}} for stores that sell the whole basket."""
    out = {}
    for store, rows in rank.items():
        by = {r["item"]: r for r in rows}
        if not all(i in by and by[i].get("protein_per_dollar") for i in BASKET):
            continue
        months = Counter(by[i].get("checked") for i in BASKET if by[i].get("checked"))
        if not months:
            continue
        items = {i: round(30 / by[i]["protein_per_dollar"], 4) for i in BASKET}
        # The product itself (our notes in brackets dropped), so a pack or brand switch isn't reported as a price move.
        products = {i: re.sub(r"\s*\([^)]*\)", "", by[i].get("product") or "").strip() for i in BASKET}
        out[store] = {"month": months.most_common(1)[0][0], "cost": round(sum(items.values()), 2), "items": items, "products": products}
    return out


def merge(hist: dict, snap: dict) -> None:
    for store, s in snap.items():
        entries = [e for e in hist.setdefault(store, []) if e["month"] != s["month"]]
        entries.append(s)
        hist[store] = sorted(entries, key=lambda e: e["month"])


def load() -> dict:
    if OUT.exists():
        data = json.loads(OUT.read_text())
        if data.get("basket") == BASKET:
            return data["stores"]
        print("Basket changed: starting a new history (run --backfill to rebuild it).", file=sys.stderr)
    return {}


def save(hist: dict) -> None:
    known = json.loads(STORES.read_text())  # old store ids from early commits are dropped
    hist = {k: v for k, v in hist.items() if k in known}
    OUT.write_text(json.dumps({"basket": BASKET, "grams_each": 30, "stores": hist}, indent=1) + "\n")


def backfill() -> dict:
    rel = RANK.relative_to(ROOT).as_posix()
    shas = subprocess.run(["git", "log", "--reverse", "--format=%H", "--", rel], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
    hist: dict = {}
    for sha in shas:
        try:
            old = json.loads(subprocess.run(["git", "show", f"{sha}:{rel}"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
        except (subprocess.CalledProcessError, json.JSONDecodeError):
            continue
        merge(hist, snapshot(old))  # later commits in the same month replace earlier ones
    merge(hist, snapshot(json.loads(RANK.read_text())))  # and the working copy last
    return hist


def main() -> None:
    hist = backfill() if "--backfill" in sys.argv else load()
    if "--backfill" not in sys.argv:
        merge(hist, snapshot(json.loads(RANK.read_text())))
    save(hist)
    hist = json.loads(OUT.read_text())["stores"]
    for store, entries in sorted(hist.items()):
        print(f"{store:18} " + "  ".join(f"{e['month']}: ${e['cost']:.2f}" for e in entries))


if __name__ == "__main__":
    main()

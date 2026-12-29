# Article queue (weekly scheduled article)

One article a week, written from our own price data. The weekly run takes the **first unchecked** topic, writes it,
publishes it, then ticks it here with the date and URL. Add topics at the bottom; reorder freely.

## Rules (every article)
- Answer the search question in the first 2 sentences, with real numbers from the data.
- Every number comes live from `src/lib/data.ts` helpers inside the MDX (like `cheapest-protein-at-walmart.mdx`), never typed by hand,
  so articles update when prices refresh. Say which month prices were checked.
- Real data only: no estimates, no "approximately" prices for stores we don't price, no invented tests, quotes or ratings.
- Compare stores across cities carefully: say each store's city; within one city/state is the fair comparison.
- Title under 60 characters, matching the search; description under 155. Link to the relevant store pages, the league table
  (`/cheapest-protein`) and 3–4 recipes (`<RecipeList>`). Add a link to the new article from the related store pages if natural.
- **One page per search.** Before writing, check that no existing page (store ranking, state page, article) already answers the same search.
  If one does, improve that page instead. Prefer topics Google's autocomplete suggests for the whole US over single-store ones.
- Build must pass with no broken internal links. Check the rendered text reads naturally (no "0%", no broken grammar).

## Queue
- [x] Cheapest Protein at Walmart: 21 foods ranked (2 Dec 2026) → /cheapest-protein-at-walmart
- [x] Cheapest grocery store for protein, state by state (4 Dec 2026) → /cheapest-grocery-store-for-protein-by-state (updates itself as states are added)
- [x] Cheap high-protein meal plan for a January cut: 7 days, cost per day at every store, shopping list at the cheapest store, cheapest lean proteins (7 Dec 2026) → /cheap-high-protein-meal-plan-for-cutting (plan: data/plans/january-cut.toml)
- [x] Cheapest high-protein grocery list: the 10 best-value protein foods at each store we price, cost of 30 g each, lean ones marked (14 Dec 2026) → /cheap-high-protein-grocery-list (every store ranking page links to its section)
- [x] ~~Aldi vs Walmart~~ SKIPPED (21 Dec 2026): already covered by /aldi-vs-heb-vs-walmart-houston (same Houston Aldi + Walmart, food by food + meal plan), and we only price one Aldi, so a separate article would compete with that one. Revisit if we add an Aldi in another state.
- [x] Kroger vs Walmart for protein, Houston (21 Dec 2026) → /kroger-vs-walmart-protein (linked from the Kroger and Walmart Houston ranking pages)
- [x] Cheapest protein at Aldi: foods ranked (28 Dec 2026) → /cheapest-protein-at-aldi (Houston Aldi vs H-E-B/Walmart/Kroger; linked from the Aldi ranking page)
- [x] Cheapest protein sources: protein per dollar chart (28 Dec 2026) → /cheapest-protein-sources (national page, all stores; the main page for "protein per dollar" and "cheapest protein sources")
- [x] H-E-B vs Walmart prices, all groceries (29 Dec 2026) → /heb-vs-walmart-prices (`compareBasket()` in src/lib/basket.ts + `BasketTable`)
- [x] Is Aldi cheaper than H-E-B? all groceries (29 Dec 2026) → /is-aldi-cheaper-than-heb
- [ ] High-protein meal prep under 600 calories (Google suggests "high protein meal prep under 600 calories" and "under 400"). Our recipes with 30 g+ protein and under 600 kcal, cheapest first, with cost, calories and one shopping list. Say plainly how many are under 400.
- [x] 100 or 150 grams of protein a day, cheaply (29 Dec 2026) → /cheapest-way-to-get-protein (a calculator, not an article: target, store and diet in, shopping list and cost out). Don't write a separate article on it.
- [x] Raw to cooked chicken weight and protein (29 Dec 2026) → /raw-to-cooked-chicken-calculator
- [ ] Cheap high-protein breakfasts: our breakfasts plus no-recipe combos (eggs, oats, Greek yogurt, milk, cottage cheese) with cost and protein.
- [ ] Walmart vs Aldi prices for a week of high-protein food: only if it can be made clearly different from /aldi-vs-heb-vs-walmart-houston; otherwise skip.

### Store vs store, all groceries (Google suggests "is <store> cheaper than <store>" for the whole US)
Same city only. Read every product pair first and list the unfair ones in `skip` with the reason. One page per pair, only where the answer is worth reading.
- [x] Is Aldi cheaper than Walmart (29 Dec 2026; 6,600 US searches a month in Ubersuggest) → /is-aldi-cheaper-than-walmart
- H-E-B vs Kroger, Aldi vs Kroger, Kroger vs Walmart prices: ON HOLD until the owner has read Kroger's API terms (developer.kroger.com/terms).

### Tools next (researched 29 Dec 2026; built in live sessions, not by the weekly article run)
- Done 29 Dec 2026: /ground-beef-calories-calculator, /protein-to-calorie-ratio-calculator (the one page for "10:1 rule" and "protein per 100 calories"), /bone-in-vs-boneless-chicken-calculator
- Next: a protein in food calculator (eggs by number, chicken and beef by weight). "Protein in food calculator" gets 2,400 US searches a month and a site with almost no authority ranks 6th.
- Dropped: how much chicken for meal prep (under 90 searches a month)

### Waiting for prices (don't write until the data is in)
- Cheapest protein at Costco: the top "cheapest protein at ..." suggestion on Google, and we don't price Costco yet.
- Cheapest protein powder per gram of protein: price 10+ tubs, including big ones (Google suggests it "per gram of protein", "per serving" and "per dollar").
- Protein per dollar at fast food (McDonald's, Taco Bell, Chipotle): price one named location per chain, protein from their own nutrition pages.

### Dropped (28 Dec 2026 audit)
- Cheapest protein at H-E-B / at Kroger, Harris Teeter vs the rest: the store ranking pages already answer these, so an article would compete with our own page, and Google suggests no such searches.
- Cheapest lean protein; is chicken breast still cheapest: now sections of /cheapest-protein-sources.

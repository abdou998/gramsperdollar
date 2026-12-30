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

### Food page rules (new, 29 Dec 2026)
One page per food. Each must hold something a nutrition database doesn't: what that protein costs at the stores we price.
1. First line: the number people searched for, with its amount and state (raw or cooked, drained or not).
2. A short table by amount (the amounts people type: 1, 2, 3 eggs; 4, 6, 8 oz; per 100 g). Use US amounts first.
3. Price: cheapest store, cost of 30 g of protein from it, and its rank in our list (live from `src/lib/data.ts`).
4. Two or three of our recipes that use it.
- Nutrition only from `data/nutrition.csv`, or USDA with the FDC number written in the page's sources. Never from memory. Cooked weights from `src/lib/cooked.ts`.
- Link to the matching calculator instead of repeating its table. No health claims, no diet targets.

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
- [ ] **Low-calorie high-protein meal prep** ("low calorie high protein meal prep", 2,900 US searches a month, difficulty 21). Our recipes with 30 g+ protein and under 600 kcal, cheapest first, with cost, calories and one shopping list. Say plainly how many are under 400. Use the search's words in the title and H1. (Was "under 600 calories", which has almost no searches.)
- [ ] **Chicken thigh calories and protein** ("chicken thigh calories" 33,100, difficulty 23; "chicken thigh protein" 18,100, difficulty 17). First food page: follow the food page rules below.
- [ ] **Chicken breast calories** ("chicken breast calories" 27,100, difficulty 21; "4 oz of chicken breast calories" 9,900). Food page. Protein from raw to cooked stays on /raw-to-cooked-chicken-calculator: link to it, don't repeat its table.
- [ ] **Tofu protein** (22,200, difficulty 23). Food page: firm, extra firm, silken; per 100 g, per block, per dollar.
- [ ] **How much protein in one egg** (22,200, difficulty 23). Food page: by number (1, 2, 3, 6) and by size.
- [ ] **How much protein in cottage cheese** (9,900, difficulty 20). Food page: per half cup, per cup, per tub.
- [ ] **How much protein in a can of tuna** ("how much protein in a tuna can" 8,100, difficulty 28). Food page: per can, drained.
- [ ] **How much protein in peanut butter** (4,400, difficulty 14). Food page: per tablespoon, per 2 tablespoons.
- [ ] **How much protein in Greek yogurt** (5,400, difficulty 29). Food page.
- [ ] **How much protein in black beans** (4,400, difficulty 19). Food page: dry, canned, cooked.
- [x] 100 or 150 grams of protein a day, cheaply (29 Dec 2026) → /cheapest-way-to-get-protein (a calculator, not an article: target, store and diet in, shopping list and cost out). Don't write a separate article on it.
- [x] Raw to cooked chicken weight and protein (29 Dec 2026) → /raw-to-cooked-chicken-calculator
- Not an article: high-protein breakfasts, lunches, chicken meal prep and budget meals. We already have list pages for them (/recipes/meal/breakfast, /recipes/meal/lunch, /recipes/main/chicken, /recipes/cost/under-2-dollars), so those pages get improved in live sessions. An article would compete with them.
- Dropped: Walmart vs Aldi for a week of high-protein food. /is-aldi-cheaper-than-walmart now covers it.

### Store vs store, all groceries (Google suggests "is <store> cheaper than <store>" for the whole US)
Same city only. Read every product pair first and list the unfair ones in `skip` with the reason. One page per pair, only where the answer is worth reading.
- [x] Is Aldi cheaper than Walmart (29 Dec 2026; 6,600 US searches a month in Ubersuggest) → /is-aldi-cheaper-than-walmart
- H-E-B vs Kroger, Aldi vs Kroger, Kroger vs Walmart prices: ON HOLD until the owner has read Kroger's API terms (developer.kroger.com/terms).

### Tools next (researched 29 Dec 2026; built in live sessions, not by the weekly article run)
- Done 29 Dec 2026: /ground-beef-calories-calculator, /protein-to-calorie-ratio-calculator (the one page for "10:1 rule" and "protein per 100 calories"), /bone-in-vs-boneless-chicken-calculator
- Live since 30 Dec 2026: /recipe-calorie-calculator ("recipe calorie calculator" 22,200, difficulty 21; sites with authority 10 and 13 on page one).
- Next: protein calculator to lose weight or build muscle ("protein calculator to lose weight" 12,100, difficulty 25; sites with authority 8, 10, 11 and 22 on page one). Body weight and goal in, daily grams out from named published guidance, then the cheapest foods for it (hand over to /cheapest-way-to-get-protein, don't repeat it). Say who should ask a doctor first.
- Then: grocery budget calculator (2,900, difficulty 8; USDA monthly food plans), protein in food calculator (2,400, difficulty 12; also "protein calculator for food" 1,900, difficulty 9), macro calculator from calories (3,600, difficulty 13).
- Not doing: food stamps / SNAP calculators ("snap food stamps calculator" 8,100, difficulty 19). The rules differ by state and change, and a wrong answer could cost someone their benefits.
- The full 12-week plan with dates is a sheet the owner has ("Grams per Dollar publishing plan 2027").
- Dropped: how much chicken for meal prep (under 90 searches a month)

### Waiting for prices (don't write until the data is in)
- Cheapest protein at Costco: the top "cheapest protein at ..." suggestion on Google, and we don't price Costco yet.
- Cheapest protein powder per gram of protein: price 10+ tubs, including big ones (Google suggests it "per gram of protein", "per serving" and "per dollar").
- Protein per dollar at fast food (McDonald's, Taco Bell, Chipotle): price one named location per chain, protein from their own nutrition pages. Aim it at "low calorie high protein fast food" (5,400, difficulty 24).

### Dropped (28 Dec 2026 audit)
- Cheapest protein at H-E-B / at Kroger, Harris Teeter vs the rest: the store ranking pages already answer these, so an article would compete with our own page, and Google suggests no such searches.
- Cheapest lean protein; is chicken breast still cheapest: now sections of /cheapest-protein-sources.

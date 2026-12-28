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
- Build must pass with no broken internal links. Check the rendered text reads naturally (no "0%", no broken grammar).

## Queue
- [x] Cheapest Protein at Walmart: 21 foods ranked (2 Dec 2026) → /cheapest-protein-at-walmart
- [x] Cheapest grocery store for protein, state by state (4 Dec 2026) → /cheapest-grocery-store-for-protein-by-state (updates itself as states are added)
- [x] Cheap high-protein meal plan for a January cut: 7 days, cost per day at every store, shopping list at the cheapest store, cheapest lean proteins (7 Dec 2026) → /cheap-high-protein-meal-plan-for-cutting (plan: data/plans/january-cut.toml)
- [x] Cheapest high-protein grocery list: the 10 best-value protein foods at each store we price, cost of 30 g each, lean ones marked (14 Dec 2026) → /cheap-high-protein-grocery-list (every store ranking page links to its section)
- [x] ~~Aldi vs Walmart~~ SKIPPED (21 Dec 2026): already covered by /aldi-vs-heb-vs-walmart-houston (same Houston Aldi + Walmart, food by food + meal plan), and we only price one Aldi, so a separate article would compete with that one. Revisit if we add an Aldi in another state.
- [x] Kroger vs Walmart for protein, Houston (21 Dec 2026) → /kroger-vs-walmart-protein (linked from the Kroger and Walmart Houston ranking pages)
- [x] Cheapest protein at Aldi: foods ranked (28 Dec 2026) → /cheapest-protein-at-aldi (Houston Aldi vs H-E-B/Walmart/Kroger; linked from the Aldi ranking page)
- [ ] Cheapest protein at H-E-B: foods ranked (heb-tx) ("heb high protein" is a Texas search)
- [ ] Cheapest protein at Kroger (Kroger-family stores across states: Kroger, Ralphs, King Soopers, Fry's, Fred Meyer, Harris Teeter). Angle: does the same company charge different prices by state/banner? Don't repeat the state-by-state article; link to it.
- [ ] Harris Teeter vs the rest: how much more you pay for protein in Charlotte
- [ ] Cheapest lean protein: 30 g of protein for under $1 (all stores)
- [ ] Is chicken breast still the cheapest lean protein? (chicken breast vs thighs vs turkey vs tuna vs Greek yogurt, every store)

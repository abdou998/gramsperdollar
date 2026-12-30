# Grams per Dollar — Handover

_Last updated: 16 Oct 2026. This repo is **public**, so nothing private goes in here (accounts,
emails, personal history). Private notes live in the owner's Claude project "side hustle"._

## 1. What this is

**gramsperdollar.com** is a small static site about **high-protein meal prep on a budget**. Every
recipe shows protein per serving, cost per serving and **grams of protein per dollar**, priced at
real US stores with the month the prices were checked.

### Goals (in priority order)
1. **Learn SEO by doing.** Success = impressions and clicks in Google Search Console, and
   understanding *why* they happened. Revenue is secondary.
2. Build reusable skills (research, site setup, writing for search, reading GSC) for future niche sites.
3. Later: modest income from affiliates (kitchen gear, food). Not AdSense (see Challenges).

### Owner constraints
- 2–3 hours/week. ~$100 total budget (only the domain costs money).
- Faceless: no face or voice.
- Free tools only: Google Search Console, Keyword Planner, Google Trends, Ahrefs Webmaster Tools.
- Owner is based outside the US; the audience is English-speaking, mainly US.

## 2. Key decisions and why

| Decision | Why |
|---|---|
| Niche: high-protein meal prep (constraint-based: budget, cooking for one, no-cook, freezer) | Google Trends (US, 5 yrs): "high protein meal prep" grew ~6x since 2021, peaks every January. Weak results on long-tail queries (Reddit, Lemon8, Substack, Gumroad pages ranking). Recipes are not health advice → lower YMYL risk. |
| One site only for now | 2–3 h/week can't support two. A second site (minimal-equipment home workouts) is parked until Search Console data justifies it. |
| Store pages are a **side cluster**, not the core | Store-specific terms are small on Trends (Costco > Walmart > Trader Joe's > Aldi), prices vary by region, and retailers' own pages rank for "[store] high protein meal prep". Comparison pages ("cheapest store for high-protein meal prep") are fine — retailers won't publish those. |
| Recipes, not diet prescriptions | No weight-loss claims, no "X g protein a day" plans, no supplement stacks. Protein and cost per serving only. |
| No scraping of Walmart/Costco/Aldi | Their terms forbid automated access and they block bots. Prices are looked up manually (like a shopper) and refreshed quarterly. Kroger has an official developer API — an option for automation later. |
| Static site (Astro) on Cloudflare | Free hosting, fast pages, auto-deploy on every push. |

Full research trail: owner's Claude project docs `seo-niche-decision-2026-10-13.md` and
`meal-prep-site-first-10-articles.md`.

## 3. Architecture

```
GitHub (abdou998/gramsperdollar, public)
   │  push to main
   ▼
Cloudflare Worker "gramsperdollar" (static assets, free plan)
   │  build: npm run build   deploy: npx wrangler deploy
   ▼
https://gramsperdollar.com  →  Google Search Console (domain property)
```

- **Framework:** Astro 7, fully static. `astro.config.mjs` sets `site`, clean URLs (`/about`, not `/about.html`) and the sitemap.
- **Hosting config:** `wrangler.jsonc` serves `dist/` as static assets. Only `/api/*` runs code (`worker/index.ts`), for the private writing page. workers.dev URLs are **disabled** (avoids duplicate copies of the site).
- **SEO basics in place:** per-page title and meta description, canonical URLs (`src/layouts/Base.astro`), `public/robots.txt`, auto sitemap at `/sitemap-index.xml` (submitted to Search Console).
- **Domain:** registered at Cloudflare Registrar, auto-renew on. Search Console verified through Cloudflare DNS — **don't delete that TXT record**.

- **Private writing page:** `/write` (noindex, not in the sitemap). Password login → recipe + photos are committed to
  `submissions/<date>-<slug>/` in one commit through the GitHub API. Each one goes live straight away as a "not priced
  yet" recipe page (`src/lib/unpriced.ts`, `UnpricedRecipe.astro`); pricing it later keeps the same URL
  (steps in `submissions/README.md`). Needs two Worker secrets set in the Cloudflare dashboard:
  `WRITER_PASSWORD` and `GITHUB_TOKEN` (fine-grained, this repo only, Contents read/write; expires, renew it).
  Local testing: `.dev.vars` (git-ignored) + `npx wrangler dev`.

## 4. Repo map

| Path | What |
|---|---|
| `src/pages/` | `index.astro` (home), `about.astro`, `[slug].astro` (posts), `recipes/index.astro` (all recipes by meal), `recipes/[slug].astro` (one page per recipe, Recipe + Breadcrumb schema), `recipes/[facet]/[value].astro` (category pages). |
| `worker/index.ts` | The small server for `/api/*`: login, session cookie, and committing submissions to GitHub. |
| `submissions/` | Recipes sent from `/write`, waiting to be priced. Not read by the site. |
| `src/content/posts/` | Posts as `.md` (plain) or `.mdx` (can embed components). File name = URL. `_template.md` is never published. |
| `src/components/` | `ShelfTag` (yellow g/$ tag), `RecipeCard` (full recipe + Recipe schema), `Leaderboard`, `PlanSummary` (week table + shopping list). |
| `src/lib/taxonomy.ts` | Category rules (meal, protein band, cost band, store, style). A category page only exists once it has 3+ recipes and differs from /recipes — avoids thin pages. |
| `src/styles/global.css` | Design tokens: colours, type scale, the shelf tag. |
| `docs/WRITING.md` | How to write and publish a post without coding. |
| `src/layouts/Base.astro` | Shared layout + SEO tags. |
| `src/assets/images/` | Images + `CREDITS.md` (every stock photo needs a visible credit caption). |
| `src/data/recipes.json` | **Generated** by `tools/mealmath.py`. Pages read recipe numbers from here. |
| `data/nutrition.csv` | Protein + kcal per 100 g (USDA FoodData Central; whey from the product label). |
| `data/prices.csv` | One row per ingredient per store: pack size, price, month checked, URL. |
| `data/recipes/*.toml` | One file per recipe: servings, grams + display amount per ingredient, steps, storage, tip, image. |
| `data/plans/*.toml` | Multi-day plans (which recipes, how many servings). Produces day totals + a shopping list. |
| `data/pantry.txt`, `data/aisles.csv` | Pantry staples kept out of checkout totals; store aisle for each item. |
| `tools/mealmath.py` | Calculates per-serving protein/kcal/cost and protein per dollar per store. |
| `drafts/` | Unpublished writing (outside `src/pages`, so never deployed). |

### Daily workflow
```
python tools/mealmath.py --print   # recompute numbers after editing data/
npm run build                      # check the site builds
git push                           # Cloudflare deploys in ~40 seconds
```

## 5. Current status (16 Oct 2026)

- ✅ Site live on Cloudflare, Search Console verified, sitemap submitted ("Success").
- ✅ **Pages:** home, About, article #1 `/high-protein-meal-prep-for-one`, `/recipes`, one page per recipe, private `/write`.
- ✅ **Priced recipes** (Walmart, Oct 2026, Sacramento CA default store):

| Recipe | Protein/serving | Cost/serving | Protein per $ |
|---|---|---|---|
| One-pot spiced chicken, red lentils & rice | 49.7 g | $1.80 | 27.6 g |
| 31 g protein pancake | 31.8 g | $2.17 | 14.7 g |
| Banana oat Greek yogurt protein bowl (by Sanae) | 57 g | $3.53 | 16.2 g |
| Lemon-rosemary chicken with grilled squash | 48.7 g | $3.59 | 13.6 g |
| Garlic paprika shrimp and rice bowl (by Sanae, own photo) | 21 g | $2.58 | 8.2 g |

- ✅ **Unpriced:** none right now. Sanae's yogurt bowl (16 Oct) and shrimp bowl (17 Oct) are priced.
- ✅ **Contributor flow:** `/write` (password) → `submissions/` commit → live in ~1 min as unpriced → priced weekly in a batch.
- ✅ **Photos:** all 5 recipes have one (the shrimp bowl is Sanae's own; the rest are stock, credited in captions and `src/assets/images/CREDITS.md`). Replace with
  real photos when the dishes are cooked.
- ✅ **Recipe structured data:** Search Console shows 0 invalid. Added author, step name/url, category, keywords, cuisine
  (only where true). Validation started 16 Oct for those 6. 17 Oct email: 'Missing image' (critical) came from the
  one-pot being crawled before its photo was added; 'Missing nutrition' from the unpriced shrimp bowl. Both fixed. Unpriced
  recipes without a photo now output no Recipe schema at all, so they can't trigger a critical error. See decision 7 in Next steps for the 3 left on purpose.
- ✅ **Indexed (16 Oct):** the article and `/recipes` are on Google. New pages get found through the sitemap and internal links.
- ✅ **Stores by state** (17 Oct): every price belongs to one store in one state (`data/stores.csv`, ids like `walmart-ca`).
  `/cheapest-protein` = hub with a state dropdown (remembered on the device), store cards and, once a state has 2+ stores, a
  side-by-side protein-per-$ table. Ranking pages at `/cheapest-protein/<state>/<store>`; old `/cheapest-protein/walmart`
  301-redirects (`public/_redirects`). Recipes show "What it costs at each store"; the planner has a store picker.
  Priced: **Walmart, California** (Sacramento Gerber Rd) and **Aldi, Texas** (ROS 18, 3618 Old Spanish Trail, Houston; aldi.us
  in-store mode, Instacart-run, may differ from shelf). Aldi has no dry red lentils (one-pot not priced there) and its whey is
  a blend (priced for recipes, kept off the ranking: labels disagree).
  **Walmart, Texas** priced 17 Oct (S Wayside Dr Supercenter #5612, 77023). Texas hub shows Aldi vs Walmart: Aldi wins 17 of
  19 staples. Walmart online prices are nearly national (CA ≈ TX) except milk ($2.53 TX vs $3.68 CA).
  Walmart shows a "Robot or human?" check if pages are opened too fast: never bypass it — the owner clears it himself; then
  go slowly (~10 s between pages, one normal page load at a time, no background fetches).
- ✅ **Cheapest protein at Walmart** (`/cheapest-protein/california/walmart`, 17 Oct): 21 staples ranked by g protein per $1 (whole pack,
  shelf price), with cost of 30 g protein and % of calories from protein (lean filter). Built from `data/protein_sources.csv`;
  one page per store with 10+ ranked items. Linked from the main menu and the homepage.
- ✅ **"Where the money goes"** on every priced recipe: per-ingredient cost, share and protein (`MoneyBreakdown.astro`).
- ✅ **Weekly meal planner** (`/planner`, 17 Oct): steppers per recipe + days → protein/kcal/cost per day and one shopping
  list by aisle with the checkout total (same pack maths as `mealmath.py`; reads `src/data/pricebook.json`). Saved in
  localStorage (`gpd-plan`) and in the URL (`#d=4&r=slug:4,...`) for sharing; copy list / copy link. "Add to my week" button
  on every priced recipe. Checked against the 4-day plan: identical totals.
- ✅ First category page live: `/recipes/protein/40g-plus` (3 recipes). Others unlock at 3+ recipes each.
- 📋 First 10 articles planned (owner's project doc `meal-prep-site-first-10-articles.md`).

### Site structure (hub and spokes)
- Posts (hubs) link to recipe pages (spokes) via `RecipeList`; recipe pages link back ("Part of") and to related recipes.
- One full recipe per page, so Recipe structured data is unambiguous.
- Category pages unlock automatically as recipes are added (`MIN_RECIPES = 3`).

## 6. Content rules (non-negotiable)

1. **First-hand or nothing.** A recipe isn't published until the owner has cooked it and added real notes.
2. **No lazy AI content.** No mass-produced pages, no templated "[store] + [recipe]" page farms (Google's scaled-content policy).
3. **No placeholder or thin pages.** Only publish pages that are useful on their own.
4. **Prices as approximate ranges** with "checked [month year]" and the store/location basis.
5. **No health claims.** Not medical, dietary or supplement advice.
6. **Images:** own photos preferred. Stock photos only with a visible credit, never presented as our cooking.
7. Every article gets one original element: cost table, protein-per-dollar table, printable list or prep timeline.

## 7. Challenges and risks

| Risk | Mitigation |
|---|---|
| **AI Overviews** answer generic meal-plan queries on the results page | Target long-tail, constraint-based queries; publish things summaries can't replace (cost tables, shopping lists, prep timelines). |
| **Price upkeep** from outside the US | ~30 reused staples, quarterly refresh (~30–45 min). Dates on every page. One data file feeds every page. |
| **Regional price differences** in the US | State the store and location basis; use ranges; avoid cent-exact claims. |
| **Competition** from big recipe publishers on head terms | Write hardest queries last (e.g. "7 day high protein meal prep"); win long-tail first. |
| **Owner's time** (2–3 h/week) | One article per week max; data system does the maths. |
| **Monetisation** | AdSense is not an option (details in private notes). Plan: affiliates and other ad networks once there's traffic. |
| **New-site sandbox** | Expect little or no Search Console data for weeks. Normal. |

## 8. Migration and portability

Everything is plain files, so nothing is locked in.

- **To another host (Netlify, Vercel, GitHub Pages, a VPS):** run `npm run build` and serve the `dist/` folder. Then point DNS at the new host. Keep the same URLs (they're in the sitemap) so rankings carry over.
- **To a Linux VPS (owner's long-term plan to host several projects):** build in CI or on the box, serve `dist/` with Caddy or Nginx, keep Cloudflare in front for DNS/SSL. Remove `wrangler.jsonc` only after the new host is live.
- **Domain transfer away from Cloudflare:** possible after the 60-day lock from registration. Search Console verification is DNS-based, so re-add the TXT record at the new DNS provider *before* switching.
- **If URLs ever change:** add 301 redirects (Cloudflare or a `_redirects`-style rule) from old to new, then resubmit the sitemap.
- **Data:** `data/*.csv` and `data/recipes/*.toml` are tool-agnostic. `mealmath.py` uses only the Python standard library (3.11+).
- **To a new Claude/AI session:** read this file first, then the owner's project docs (niche decision, first-10 plan, setup record, learning log).

## 9. Accounts and access (no secrets here)

| Service | Used for | Notes |
|---|---|---|
| GitHub | Code | Claude GitHub App has push access to this repo only. |
| Cloudflare | Domain + hosting | Cloudflare's GitHub app is scoped to this repo only. |
| Google Search Console | Search data | Domain property, verified via Cloudflare DNS. |
| Cloudflare Worker secrets | `/write` | `WRITER_PASSWORD` and `GITHUB_TOKEN` (fine-grained, this repo only, Contents read/write, **expires Oct 2027**: renew it and re-add the secret). |

## 10. Next steps

1. **Weekly batch (Claude):** "price new recipes": `git pull`, price every `status: unpriced` submission (see
   `submissions/README.md`), push. Then a Search Console check-in (impressions, queries, pages indexed, Recipes report:
   only act if **Invalid > 0**).
2. Owner: only use "Request indexing" for a brand-new or heavily changed page Google hasn't picked up after a few days.
3. Sanae: 2–3 recipes a week via `/write`. Ask for grams where possible and real phone photos.
4. Articles from the 10-article plan, each linking its recipes (hub and spokes).
5. Quarterly: refresh `data/prices.csv`.
6. **More stores (owner wants the big US chains):** Kroger (official free price API), Costco, Sam's Club, Aldi, H-E-B, Target.
   Each needs the ~25 ranked staples + recipe ingredients priced. Then: a `/cheapest-protein` hub comparing stores,
   "cheapest at X" on every recipe, store category pages unlock. Caveats: Costco/Sam's online prices differ from
   warehouse prices and need membership; Aldi online goes through Instacart (marked up) — label the source honestly.
   Next: look & feel
   (warmer palette, recipe prev/next, filter chips). Affiliate links once there's traffic.
7. Recipe schema, decided 16 Oct: **no videos, ever** (the 'video' and step image/video suggestions in Search Console stay
   unfixed on purpose and can't be dismissed). **Star ratings (`aggregateRating`) only once real readers arrive**: add a
   simple 1–5 rating on recipe pages and output it in the schema only when a recipe has real votes. Never invent ratings.
   Revisit when Search Console shows steady clicks.

## Update 17 Oct 2026
- H-E-B Gulfgate (Houston 77087) priced: 46 items, id `heb-tx`. Texas now has Aldi, Walmart and H-E-B. Aldi wins 16 of 21 foods, H-E-B 3, Walmart 1, 1 tie. The 4-day plan is cheapest at H-E-B ($6.89 a day).
- Homepage is no longer California-only: it defaults to "All stores" (each food and recipe at its best store), with a "Where do you shop?" filter (all / state / store). Helpers `storeViews`, `bestFoods` and `bestRecipes` are in src/lib/data.ts. Leaderboard takes an `ids` prop.
- Store ids are now letters only plus the state (`heb-tx`). The URL slug is the id minus the state (`/cheapest-protein/texas/heb`).
- **Cheaper pricing workflow: see docs/PRICING.md** (price_todo.py → browser extractor → add_prices.py).
- Next: write the article "Aldi vs H-E-B vs Walmart: cheapest protein in Houston"; then Kroger Houston; then a new state.

## Update 19 Oct 2026
- Search Console started collecting impressions on 17 Oct (first impressions).
- New article `/aldi-vs-heb-vs-walmart-houston` (src/content/posts/aldi-vs-heb-vs-walmart-houston.mdx). All numbers come live from the data
  (`compareTally`, plan costs), so a price refresh updates the article; re-read the prose claims after each refresh (who wins, ties, "about X%").
- New shared helpers `compareStores` / `compareTally` (src/lib/data.ts) and components `StoreCompare` (protein per $1 table, used by the hub
  and posts) and `RecipeStoreCosts` (recipe cost per serving by store). The Texas hub links to the article.
- Recipes 'Missing nutrition' validation (19 Oct email): still failing because Sanae's unpriced quinoa salad (18 Oct) has a photo, so it
  outputs Recipe schema without nutrition. Fix = price it (submissions/README.md).

## Update 19 Oct 2026 (later): redesign, SEO pass, quinoa salad
- **Look:** "market garden" palette (leaf-white paper, sage panels, forest ink, leaf-green accent); the yellow shelf tag stays the
  only loud element. Display font is now Bricolage Grotesque (Archivo removed). One organic shape token, `--leaf`
  (two round corners, two tight), on photos and panels. Pickers and buttons are pills (`select`, `.btn` in global.css).
- **Menu:** Recipes, Cheapest protein, Meal planner, Guides. New `/guides` page lists all posts. Footer has site-wide links.
- **Homepage:** hero (headline + store picker) with a "cheapest protein right now" shelf beside it; best-value recipes as photo
  cards; planner call-out; guides; compare stores by state; new submissions; "how the numbers work".
- **Recipes default to their best-value store** (`homeStore()` in src/lib/data.ts), named next to the cost. Walmart CA is no longer
  the hidden default (plan articles still pass `STORE` explicitly for their plan totals).
- **SEO:** WebSite + Organization schema on the homepage; CollectionPage on /guides; breadcrumbs on posts; og:image on every
  page (recipe photo or `public/og-default.png`); titles drop the brand suffix when it would push past ~62 characters;
  About page lists every store we price.
- **Quinoa & chicken salad** (Sanae, 18 Oct) priced at H-E-B as `/recipes/quinoa-chicken-salad-honey-mustard`; the old typo URL
  301s to it. New items: quinoa, romaine, spinach, avocado, tomato, cucumber, feta, yellow mustard (nutrition + search terms).
  Still to price at Aldi TX, Walmart TX and Walmart CA (`tools/price_todo.py <id>`).

## Update 26 Oct 2026: 404s from vanishing category pages
- Cause: category pages were dropped when they listed the same recipes as /recipes. Once the quinoa salad was priced at
  every store, `/recipes/store/walmart-california` and `/walmart-texas` vanished, so Google got 404s.
- Fix: a category page now stays once it has 3+ recipes. Store pages list recipes at that store's own prices (so they
  differ from /recipes). Any other category that lists every recipe keeps its page but points its canonical at /recipes
  and isn't linked. New page: `/recipes/store/heb-texas`.
- 301s added for the old unpriced yogurt-bowl URL, `/cheapest-protein/texas|california` and `/cheapest-protein/texas/h-e-b`.

## Update 26 Oct 2026 (afternoon): SEO pass, ratings, state pages
- Recipe pages: Google title "<seo_name>: 50 g Protein for $1.55" (`recipeTitle()`; `seo_name` in each TOML), schema images in
  16:9 / 4:3 / 1:1, `datePublished` (mealmath stamps `published` into a new TOML the first time it runs: /write submission
  date, else today), h2 sections, hero photo loads first, photo alt text everywhere.
- Category pages: intro + description written from the data. 404 page (wrangler `not_found_handling`). Sitemap lastmod.
  PNG icons + web manifest.
- **Star ratings:** widget on recipe pages, `/api/rating` + `/api/rate` in the Worker, one vote per visitor. The Worker adds
  `aggregateRating` to the Recipe JSON-LD only when real votes exist. Switched off until a KV namespace is bound as `RATINGS`
  in wrangler.jsonc (owner creates it; id is not secret).
- **State pages** `/cheapest-protein/<state>` for states with 2+ ranked stores (Texas now). Trends (Oct 2026): "what is the
  cheapest grocery store in texas" rising; in Texas "heb high protein" > "cheapest grocery store". Nationally "cheapest protein"
  and "high protein meal prep" dwarf state queries; "walmart high protein" and "costco high protein" are the big chain terms.

## Update 20 Nov 2026
- Priced Sanae's November recipes at all 4 stores (stuffed sweet potatoes, chicken brochettes [slug chicken-brochettes-rice-potatoes,
  old slug 301s; weights for chicken/potatoes assumed], PB protein oat cookies [10 cookies, serving = 2, whey counted]).
- CTR pass: recipe meta descriptions lead with "X g protein, $Y a serving, Z minutes"; store rankings titled
  "Cheapest Protein at H-E-B (TX): 21 Foods Ranked, Oct 2026"; titles matched to GSC queries (40 g meals, whey pancakes, 4-day meal prep).
- **Pinterest:** `tools/make_pins.py` renders pins to `public/pins/<slug>.jpg` (served at /pins/…). Bulk-upload CSV made for the
  owner (boards: "High-Protein Meal Prep on a Budget", "High-Protein Breakfast & Snacks"; one pin a day).
- **Bot checks:** Walmart blocks the Claude built-in browser pane; use the owner's Chrome (Claude in Chrome) for Walmart.
  H-E-B blocks background fetch() after ~9 product pages: refresh prices with normal page loads, ~8 s apart.

## 20 Nov 2026 (evening): Kroger via official API
- Kroger Public API keys live in GitHub repo secrets (KROGER_CLIENT_ID / KROGER_CLIENT_SECRET). The workspace can't reach api.kroger.com, so everything runs in `.github/workflows/kroger.yml`.
- Monthly (1st, 06:17 UTC) the Action prices every store in `data/kroger/stores.csv`: `kroger_fetch.py` → `kroger_pick.py` (relevance rules + own-brand/produce rules; pins in `data/kroger/picks.csv`) → `add_prices.py` → `mealmath.py` → commits → deploys.
- New Kroger store in any state: put `locations <zip>` in `data/kroger/run.txt` and push → read `data/kroger/locations-<zip>.json` → add the store to `data/stores.csv` + `data/kroger/stores.csv` → put `products` in run.txt and push. Review the first pick list by hand.
- Kroger Houston = Polk St 03400223 (77023), store id `kroger-tx`.

## Update 28 Dec 2026: SEO audit
- **New main page** `/cheapest-protein-sources` (protein per dollar chart, median of all stores via `typicalFoods()`; `ProteinChart` component).
  It targets "protein per dollar chart/list/foods" and "cheapest protein sources", which no page answered before. Linked from the homepage,
  footer, hub, calculator and every store page. `make_og.py` also draws its share card and a tall chart image.
- **One page per search:** Walmart and Aldi store pages are now titled "… Protein Prices" so they don't compete with the
  "Cheapest Protein at …" guides. New rule and a new topic list in `docs/ARTICLE_QUEUE.md`.
- **Dates:** pages show the real range prices were checked (`checkedSpan()`), not the oldest month or "updated monthly".
- **Homepage:** the other stores' lists sit in `<template>` until picked (main text 3,750 → 1,390 words). Fonts preloaded: layout shift is now 0.
- **IndexNow** now also runs after the monthly price job (bot pushes don't trigger workflows, so Bing never heard about price updates).

## Update 28 Dec 2026: clean redesign
Owner's brief: "clean, easy on the eye, recipes first, a simple to-do shopping list and the cheapest store for it". Keep it that way:
**before adding anything to a page, take something out.**
- **Homepage:** headline, store picker, eight recipes. Below: cheapest protein, prices by state, guides. No explainer box above the food.
- **Recipe page:** title, one line of facts, photo, **shopping list** (`ShoppingList.astro`, sums in `src/lib/shopping.ts`), method. Everything else is a
  folded row. The list doubles as the ingredients: tick what you have, the total drops, and it names the store with the lowest checkout total
  (whole packs; oil, salt and spices not counted). Ticks are saved on the device (`gpd-ticks`). Cost per serving in the header is the best store's ("From").
- **Shopping list (/planner):** same idea for a week: tick-off list, cheapest store, Switch button. Follows the cheapest store until the reader picks one.
- **Recipe cards:** one component, `RecipeTile.astro`: photo, name, price, protein. Nothing else.
- **Look:** Bricolage headings, Figtree text (replaced Source Serif), one 14px corner, near-white background, yellow only on photo tags and small marks.
- **Rankings** use `ProteinChart` in articles; store pages open straight on the list.
- Removed: TagKey, value pills on cards, recipe-by-store links under recipes.
- `LOW_DEMAND` (hide four short recipe lists from Google) is built but switched off: ask the owner first.
- Not added on purpose: pop-ups, autoplay video, a search box (15 recipes), invented ratings.

## Update 29 Dec 2026: store vs store, all groceries
- Google suggests "is Aldi / H-E-B / Walmart cheaper than ..." nationwide, and results for the H-E-B pairs are weak (spam pages, one honest 38-item check from 2022).
- `src/lib/basket.ts` compares every item in `data/prices.csv` at two stores in the same city: same amount, swaps and organic mismatches left out automatically,
  other unfair pairs listed by hand in `skip`. `BasketTable.astro` shows it by aisle. Pages: `/heb-vs-walmart-prices`, `/is-aldi-cheaper-than-heb`.
- Aisles tidied in `data/aisles.csv` (no more "Pantry"/"Other"), which also groups the weekly shopping list better.
- Homepage `WebSite` schema has `alternateName`: Google "corrected" gramsperdollar to the unit "grams per dollar". `favicon.ico` added for Bing.
- Whey pancake retitled "(No Flour)", a search Google suggests and the recipe answers.

## Update 29 Dec 2026: small tools
Idea: be the thing a person or an AI assistant hands over when someone asks a small question. So each tool (1) is named after the question, (2) has the answer
in the HTML without JavaScript, (3) needs no sign-up, and (4) can be linked with the numbers already filled in (plain `?key=value`; the canonical is always the bare page).
- `/cheapest-way-to-get-protein`: daily target + store + diet → shopping list and cost. Logic in `src/lib/dayplan.ts` (shared by build and browser), prices in `src/lib/dayprices.ts`.
  Daily limits per food are our judgment. Canned tuna and shrimp are left out on purpose. `?protein=120&store=aldi-tx&diet=vegetarian`
- `/raw-to-cooked-chicken-calculator`: raw weight, cooked weight or protein wanted → the others plus cost. Yields and sources in `src/lib/cooked.ts`.
  `?food=chicken-breast&raw=1&unit=lb`, `&cooked=200&unit=g`, `&protein=30`
- `/protein-per-dollar-calculator`: rebuilt cleaner; says if a price is good against the stores we track. `?price=39.99&servings=30&protein=25`, `?price=8.99&size=3&unit=lb&food=chicken-breast`
- `/tools` lists them all. New Pinterest chart: `public/pins/data-raw-to-cooked-chicken.png`.
- Whether AI assistants pick them up can't be promised or measured directly: watch Search Console (AI Overview impressions) and Cloudflare referrers.
- Cloudflare AI bot settings: confirmed 29 Dec 2026 (Search, Training and Agents on Allow; Bot fight mode and AI Labyrinth off). Done, no need to ask the owner again.

## Update 29 Dec 2026 (evening): three more tools
- `/ground-beef-calories-calculator` (data and sources in `src/lib/beef.ts`), `/protein-to-calorie-ratio-calculator` (reads `data/nutrition.csv`),
  `/bone-in-vs-boneless-chicken-calculator` (USDA yields in `src/lib/chickencuts.ts`; the reader types the bone-in price because we don't track it).
- They share `src/components/ToolPage.astro` (frame, schema, copy-link button, styles). Use it for any new tool.
- Raw to cooked: ground beef yield corrected from 74% to 67% (drained crumbles).
- `make_og.py` also draws their share cards and three tall Pinterest charts (`public/pins/data-*.png`).

## Update 29 Dec 2026 (night): pages re-aimed with real search volumes (Ubersuggest, US)
Titles and headings now use the words people type. Check volume first; autocomplete alone misled us ("drained ground beef calories" = 30 a month, "ground beef calories" = 14,800).
- `/protein-to-calorie-ratio-calculator`: "protein to calorie ratio" 2,400, "best protein to calorie ratio" 1,000. Sites with authority 3 to 11 are on page one: best chance we have.
- `/cheapest-way-to-get-protein`: now titled "How to Get 100, 150 or 200 Grams of Protein a Day".
- `/raw-to-cooked-chicken-calculator`: now titled "Chicken Protein Calculator" (880) and answers "100g cooked chicken breast protein" (2,400).
- `/ground-beef-calories-calculator`: renamed from `/drained-...` (redirect in place), raw figures first.
- New: `/is-aldi-cheaper-than-walmart` (6,600).

## Update 29 Dec 2026 (late): 12-week plan from search volumes
- Two sites like ours show what works. grocerychop.com (authority 16): about 71,000 visits a month in November, 60% from a homepage aimed at one big search. mealprepmanual.com (authority 17): about 322,000, most of it from its homepage. (Ubersuggest estimates.)
- So: homepage aimed at "high protein meal prep" (18,100, difficulty 26), `/recipes` keeps "high protein meal prep recipes" (5,400). One page per food. Price pages kept fresh.
- Don't copy their links: about 155 of grocerychop's 224 linking sites are spam-like. The real ones came from seasonal price studies (ConsumerAffairs linked their holiday baking study), store comparisons and app lists.
  Our version: one short price study a month with a news reason (New Year, Super Bowl on 14 February, Easter on 28 March).
- List pages (`/recipes/meal/*`, `/recipes/main/*`, `/recipes/cost/*`) only have 160 to 240 words each. Improve those before writing articles on the same searches.

## Update 29 Dec 2026 (late): recipe calorie calculator, tofu fix
- `/recipe-calorie-calculator`: paste a recipe, get calories, protein, carbs, fat and cost per serving. Main search "recipe calorie calculator" (22,200 US searches a month).
  `?recipe=2 eggs;1 cup milk&servings=2&store=aldi-tx`
- Foods it knows by name: `data/recipe_foods.psv` → `tools/make_foods.py` → `src/data/recipe_foods.json`, plus `public/data/usda-foods.json` (8,440 foods, loaded only when someone searches).
  To add a food or another word for one, edit the .psv and run the script (needs the USDA files: `npm pack fda-nutrient-database`).
- Reading a line: `src/lib/recipe.ts`. **Never guess silently:** unknown foods are left out and shown, doubtful ones carry a note. Tested on about 330 ingredient lines and against our own recipes (within 5% once optional ingredients are matched).
- **Tofu was wrong.** `data/nutrition.csv` had 17.3 g of protein per 100 g (a denser tofu in USDA). The packs we price say 9 g per 85 g, so it's now 10.6 g. Tofu drops from about 7th to 14th at most stores. The Protein Price Index doesn't use tofu, so it's unchanged.

## Update 30 Dec 2026: calculator live, new ideas
- `/recipe-calorie-calculator` and the tofu fix went live on 30 Dec 2026 (checked on the live site).
- Second Ubersuggest round: new tool idea "protein calculator to lose weight" (12,100, difficulty 25), now first in "Tools next" in `docs/ARTICLE_QUEUE.md`. The "Under $2" page should aim at "high protein low cost meals" (3,600, difficulty 14).
- Ubersuggest's difficulty is unreliable for phrases in an odd word order: "recipe high protein pasta" shows 10, "high protein pasta recipes" shows 30. Always check the natural wording and who is on page one.

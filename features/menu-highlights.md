---
slug: menu-highlights
title: Menu highlights
kind: feature
domain: catalog
status: active
summary: Menu shows today's specials, featured items and ranked best sellers below the full list.
aliases: []
entry:
  - screen /products
files:
  - src/pages/Products.tsx
  - src/services/catalogService.ts
  - src/theme/app.css
tests:
  - src/services/catalogService.test.ts
data: [highlights]
config: []
connections:
  - catalog-browse: highlights sit below the paginated product list on the same screen.
  - hub-best-sellers: backend ranks completed-order sales with ProductReportService::bestSellers.
hubs:
  - hub-api-client: getHighlights uses request with auth disabled and unwraps the envelope.
  - hub-ui-components: highlight strips reuse ProductCard; best-seller rows use plain Ionic items.
  - hub-theme: highlight strip and rank chip classes live in app.css.
updated: 2026-12-07
---

# Menu highlights

## Summary

The Menu screen ends with three compact sections sourced from one public endpoint: Today's specials,
Featured drinks & bites and Best sellers. Each highlighted product can be opened or added to the cart
using the same handlers as the full menu.

## Example use

http://localhost:8100/products

`npm run test:unit -- src/services/catalogService.test.ts`

## Entry points

| Entry | Handler (Symbol) | Kind / access | Note |
|---|---|---|---|
| screen /products | `Products` highlight sections | public endpoint | Rendered below the paginated menu list when no filter is active. |

## Chain

- entry: `src/App.tsx` renders `Products` on `/products`.
- logic: `getHighlights()` returns the three lists; no client-side filtering of a partial page.
- data: `GET /api/products/highlights` from the backend's product controller.
- presentation: horizontal `ProductCard` strips and a ranked best-seller list.
- config: `VITE_API_BASE_URL` selects the API host.

## Flow

1. `Products.load()` fetches highlights, the first menu page and favorites in parallel.
2. Search results render first; highlights are hidden while a query, category, price or sort filter is active.
3. Specials and featured products render as horizontal strips using `ProductCard`.
4. Best sellers render with a product image or cup placeholder, `#1..#5` rank chips and units sold, or `No completed orders yet.` when empty.
5. Signed-in users can pull to refresh the three requests through the same loader.
6. Add and heart actions reuse the menu screen's existing handlers.

## Gotchas

- The endpoint is public; favorites are still loaded with the bearer token.
- Specials and featured lists are server-filtered and capped at eight, so they are not derived from the
  first menu page.
- Best sellers count only completed orders for active products; the API supplies `image_url`, resolved through `assetUrl` with a cup fallback when null.
- An empty best-seller list still renders the web-style section with `No completed orders yet.`
- Highlights are unfiltered by design, so they stay hidden during any catalog filter to avoid mixing result sets.

## Tests

`src/services/catalogService.test.ts` asserts the highlights path, public access and catalog query parameters.

## Changelog

- 2026-12-07 (fix, local): home highlights were too narrow on desktop -> fixed-width layout -> widen home cards to match web. Test: PublicHome

- 2026-12-03 (fix, local): guests could refresh highlights -> menu refresher was unconditional -> restrict it to signed-in users. Test: Products
- 2026-12-03 (feat, local): best sellers showed text only -> highlight rows lacked image data -> API now returns `image_url` and rows reuse `assetUrl` with a cup fallback. Test: Products
- 2026-12-02 (fix, local): menu filters took excessive space -> collapse optional controls by default. Test: Products

- 2026-12-02 (feat, local): cart thumbnails needed existing sizing -> share favorite image styling. Test: Cart

- 2026-12-02 (fix, local): nested list edge gestures trapped page scroll -> shared theme now permits scroll chaining. Test: ScrollableList
- 2026-11-30 (fix, local): empty menu hid the best-seller panel -> highlights lived inside the non-empty branch -> render the panel with a web-style empty message. Test: Products
- 2026-11-29 (fix, local): price/sort filters could mix highlights with results -> filtered flag ignored them -> highlights hide for every active catalog filter. Test: Products
- 2026-11-29 (fix, local): highlights stayed blank after returning from a product -> no view-enter event on remount -> load through shared useEffect loader. Test: catalogService
- 2026-11-29 (refactor, local): highlight cards shared app.css but hid badge icons -> invalid slot -> inline-flex gap now applies to shared badges. Test: app.css.test.ts
- 2026-11-28 (fix, local): search results appeared below unrelated highlights -> fixed strip-first render order -> results lead and highlights only render unfiltered. Test: Products
- 2026-11-28 (feat, local): menu gained filters and paging -> shared loader and card markup changed -> highlights stay server-filtered above the filtered list. Test: Products.load
- 2026-11-28 (feat, local): menu showed a flat list -> no public flags or sales endpoint -> added highlights endpoint and three sections. Test: getHighlights

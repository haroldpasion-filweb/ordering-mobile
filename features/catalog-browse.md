---
slug: catalog-browse
title: Catalog browsing
kind: feature
domain: catalog
status: draft
summary: Menu filters and pages products; cards show badges/rating/stock; detail adds quantity.
aliases: []
entry:
  - screen /products
  - screen /products/:id
files:
  - src/pages/Products.tsx
  - src/pages/ProductDetail.tsx
  - src/components/ProductCard.tsx
  - src/theme/app.css
  - src/services/catalogService.ts
  - src/services/types.ts
tests:
  - src/App.test.tsx
  - src/pages/Products.test.tsx
  - src/pages/ProductDetail.test.tsx
  - src/services/catalogService.test.ts
  - src/services/cartService.test.ts
data: []
config: []
connections:
  - cart-manage: product cards add one unit; detail adds a selected integer quantity through addToCart
  - favorites-manage: sub-feature: menu heart and detail heart toggle a favorite.
  - reviews-rate: sub-feature: detail screen owns the review section.
hubs:
  - hub-api-client: listProducts/getProduct unwrap the envelope and pagination meta
  - hub-ui-components: ProductCard and StateViews render every item and state
updated: 2026-12-08
updated: 2026-12-08
---

# Catalog browsing

## Summary

Menu screen searches and pages active products, then shows price, image, special/featured badges,
rating, stock, favorite heart and Add on each card. Detail adds a larger image, an integer quantity
picker, a heart and reviews. Catalog reads are public; the heart, cart and review sections call bearer
endpoints.

## Example use

```bash
# http://localhost:5173/products -> search -> tap a card -> http://localhost:5173/products/2
curl -sS 'http://localhost:8080/api/products?page=0&q=latte&category_id=1'
npm run test:unit -- src/services/catalogService.test.ts
```

## Entry points

| Entry | Handler | Kind / access | Note |
|---|---|---|---|
| `/products` | `Products` | screen, public | Guest browse with `publicView`; signed-in users get the protected menu. |
| `/products/:id` | `ProductDetail` | screen, public | Guest detail with `publicView`; `id` read from `useParams`; signed-in users can pull to refresh product and reviews. |
| `-> hub-app-routing` | `IonMenu` Menu link | inherited | Drawer entry points at `/products` |

## Chain

- Entry: `Products`, `ProductDetail` in `src/pages/`.
- Logic: `listProducts`, `listCategories`, `getProduct` in `catalogService`; `addToCart` in `cartService`.
- Data: `Product` and `Category` rows from public endpoints; no local cache.
- Presentation: `ProductCard` with badges, rating/stock meta and `RatingStars`; `StateViews`, labelled filters, `Load more` and `IonRefresher`.
- Config: public auth is declared by `auth: false` on catalog calls and `getReviews(id, false)` for guests.

## Flow

1. `useEffect` on the `load` callback calls `Products.load` for both guests and signed-in users; changing filters changes the callback and reloads page 0.
2. `listProducts` sends `page`, `q`, `category_id`, `sort`, `min_amount` and `max_amount` with `auth:false`; categories load once.
3. The first page and highlights load for everyone; favorites load only for signed-in users. Errors go to `firstError`.
4. Search stays visible while optional filters start collapsed; Search and Clear reload page 0.
5. `ProductCard` renders name, price, category, badges, stock label, rating, optional heart and Add to cart; card click opens detail.
6. `ProductDetail.load` rejects missing/invalid ids, then fetches one product by `Number(id)` plus public reviews; guests skip favorites.
7. Home search/category links pass `q` and `category_id`; `Products` initializes and updates those filters from the URL. Guest Add still routes to sign-in; signed-in Add offers a count-aware View cart toast.
8. For signed-in users, `IonRefresher` on the product menu and detail reruns the current loader and completes on success or failure.

## Gotchas

- Backend clamps `per-page`; `meta.pagination.current_page` is one-based while the query parameter is zero-based.
- Filters are server-side; `sort` defaults to `name` and price bounds use `min_amount`/`max_amount`.
- Highlights stay unfiltered because they come from their own endpoint.
- `image_url` may be null or web-root relative; omit it when null and pass it through `assetUrl` otherwise.
- `description` and `category_name` may be absent; render descriptions in `IonText` and fall back to `Cafébara menu`.
- Product `status` is numeric and the backend filters inactive rows; the app does not re-filter.
- Public screens sit outside `IonRouterOutlet`, protected screens use nested `<Routes>`; view-enter events are unreliable, so loads run in `useEffect` keyed on `load`.
- Ionic may keep detail mounted after navigation, hiding `useParams.id`; invalid ids skip requests and a `loadedKey` ref dedupes StrictMode loads. Signed-in catalog pages render directly under `#main-content` so auth flips do not unmount them.
- Guest detail hides the heart, quantity picker, View cart and review form; only browsing and public reviews remain.
- Product detail is not polled; signed-in users can pull down to reload the product, favorites and reviews.
- If favorite listing is forbidden, catalog browsing remains available and an explicit notice replaces the hearts.
- `normalizeQuantity` falls back to 1 for blank, zero, negative or fractional input before calling the API.
- Successful menu and detail adds stay on the current screen; the toast's View cart button navigates to `/cart`.
- Product grid becomes one column below 360px to keep card controls legible.

## Tests

`catalogService.test.ts` covers filters, sort/price bounds and pages; `cartService.test.ts` covers quantity and the POST payload;
`Products.test.tsx` and `ProductDetail.test.tsx` cover the View cart action after a successful add; detail also covers guest gating and invalid IDs.

## Changelog

- 2026-12-08 (feat, mobile-redesign): product detail had a plain quantity field -> no drink choices -> stepper, option chips with live price, sticky Add to cart; selection sent as options. Test: drinkOptions.test.ts
- 2026-12-08 (feat, bottom-nav): menu opened with a plain title -> no quick category access -> greeting hero and category chips that apply the filter instantly. Test: Products
- 2026-12-07 (feat, local): product browsing was one tall column and home shortcuts lost filters -> cards were not compact and URLs were not read -> add responsive grid and query-backed search. Test: Products
- 2026-12-07 (fix, local): guest menu differed from web -> plain intro -> show web-style mascot and heading. Test: Products
- 2026-12-03 (fix, local): guests could pull to refresh -> catalog refreshers were unconditional -> show them only to signed-in users. Test: Products, ProductDetail
- 2026-12-03 (feat, local): product detail had no manual refresh -> product/review state was mount-only -> expose Ionic pull-to-refresh. Test: ProductDetail
- 2026-12-02 (feat, local): menu filters crowded search -> show optional filters only on request. Test: Products
- 2026-12-02 (feat, local): cart product type lacked photo URLs -> allow image_url in CartLine. Test: Cart

- 2026-12-02 (feat, local): shared API types omitted reward image/count -> add optional reward fields without changing catalog data. Test: Rewards
- 2026-12-02 (fix, local): favorites permission blocked browsing -> shared load rejected on 403 -> keep catalog visible and report unavailable favorites. Test: ProductDetail
- 2026-12-01 (fix, local): order copy wrapped too narrowly -> quantity container constrained all content -> constrain only the input. Test: ProductDetail
- 2026-11-30 (fix, local): catalog copy/CTA and empty state differed from web -> thin labels and panels -> align Add to cart, order panel and Browse menu. Test: Products
- 2026-11-30 (fix, local): signed-in menu and detail sometimes blank -> nested outlet delayed page mount -> render catalog view directly under #main-content. Test: App
- 2026-11-29 (feat, local): mobile menu lacked web sort and price range -> service only sent q/category -> added sort and min/max filters with a service test. Test: listProducts
- 2026-11-29 (fix, local): detail sat loading and requested products/NaN on leave -> lost route id plus StrictMode double loads -> guard invalid ids and dedupe effects. Test: ProductDetail
- 2026-11-29 (fix, local): menu and detail sat blank after returning from a product -> view-enter callbacks missed remount -> loads run in useEffect and filters reload. Test: ProductDetail
- 2026-11-29 (feat, local): product detail had no back affordance -> header only opened the drawer -> AppHeader renders IonBackButton to /products. Test: ProductDetail
- 2026-11-29 (feat, local): guests were sent to login instead of the catalog -> screens were protected only -> public /products and /products/:id load data and gate writes. Test: ProductDetail
- 2026-11-28 (fix, local): results sat below highlights and specials looked plain -> render order and flags -> results lead, highlights hide when filtered, badges added. Test: Products
- 2026-11-28 (feat, local): menu showed only nine unfiltered products with no rating or stock -> API lacked search and card fields -> added server filters, Load more and card meta. Test: listProducts
- 2026-11-28 (fix, local): product images failed in the browser -> detail used a backend-relative path as-is -> rendered through assetUrl. Test: assetUrl

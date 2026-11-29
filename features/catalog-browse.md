---
slug: catalog-browse
title: Catalog browsing
kind: feature
domain: catalog
status: draft
summary: Menu filters and pages products; cards show badges, rating and stock; detail adds quantity and reviews.
aliases: []
entry:
  - screen /products
  - screen /products/:id
files:
  - src/pages/Products.tsx
  - src/pages/ProductDetail.tsx
  - src/services/catalogService.ts
  - src/services/types.ts
tests:
  - src/App.test.tsx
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
updated: 2026-11-29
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
| `/products/:id` | `ProductDetail` | screen, public | Guest detail with `publicView`; `id` read from `useParams`. |
| `-> hub-app-routing` | `IonMenu` Menu link | inherited | Drawer entry points at `/products` |

## Chain

- Entry: `Products`, `ProductDetail` in `src/pages/`.
- Logic: `listProducts`, `listCategories`, `getProduct` in `catalogService`; `addToCart` in `cartService`.
- Data: `Product` and `Category` rows from public endpoints; no local cache.
- Presentation: `ProductCard` with badges, rating/stock meta and `RatingStars`; `StateViews`, labelled filters, `Load more` and `IonRefresher`.
- Config: public auth is declared by `auth: false` on catalog calls and `getReviews(id, false)` for guests.

## Flow

1. `useEffect` on the `load` callback calls `Products.load` for both guests and signed-in users; changing filters changes the callback and reloads page 0.
2. `listProducts` sends `page`, `q` and `category_id` with `auth:false`; categories load once.
3. The first page and highlights load for everyone; favorites load only for signed-in users. Errors go to `firstError`.
4. Search and Clear set active filters then reload page 0; Load more appends the next page from `meta.pagination`.
5. `ProductCard` renders name, price, category, badges, stock label, rating, optional heart and Add; card click opens detail.
6. `ProductDetail.load` fetches one product by `Number(id)` plus public reviews; guests skip favorites.
7. Guest Add routes to `/login` with `from` set to the detail path; signed-in Add normalizes the quantity, calls `addToCart` and navigates to `/cart`.
8. `IonRefresher` re-runs `load` and completes on both success and failure.

## Gotchas

- Backend clamps `per-page`; Load more appends pages through a button, not an intersection observer.
- `meta.pagination.current_page` is one-based while the query parameter is zero-based.
- Filters are server-side; highlights stay unfiltered because they come from their own endpoint.
- `image_url` may be null; both screens omit the image element in that case.
- `image_url` is web-root relative; pass it through `assetUrl` before using it as an `IonImg` source.
- `description` may be null; render it directly inside `IonText` only.
- Product `status` is numeric and the backend filters inactive rows; the app does not re-filter.
- Public screens sit outside `IonRouterOutlet`, and protected screens use nested `<Routes>` inside it; Ionic view-enter events do not fire reliably on either path, so loads run in `useEffect` keyed on `load`. Returning from detail remounts the menu and refetches it.
- Guest detail hides the heart, quantity picker, View cart and review form; only browsing and public reviews remain.
- `category_name` may be absent; cards and detail fall back to `Cafébara menu`.
- `normalizeQuantity` falls back to 1 for blank, zero, negative or fractional input before calling the API.

## Tests

`src/services/catalogService.test.ts` covers search, category, page and categories; `cartService.test.ts`
covers quantity normalization and the POST payload; `ProductDetail.test.tsx` proves guest detail loads
public data, gates Add and loads for a signed-in customer without a view-enter event. Filter interaction
and Load more still have no screen test.

## Changelog

- 2026-11-29 (fix, local): menu and detail sat blank after returning from a product -> view-enter callbacks missed the remount -> loads run in useEffect and filters reload through the callback. Test: ProductDetail
- 2026-11-29 (feat, local): product detail had no back affordance -> header only opened the drawer -> AppHeader renders IonBackButton to /products. Test: ProductDetail
- 2026-11-29 (feat, local): guests were sent to login instead of the catalog -> screens were protected only -> public /products and /products/:id load data and gate writes. Test: ProductDetail
- 2026-11-28 (fix, local): results sat below highlights and specials looked plain -> render order and flags -> results lead, highlights hide when filtered, badges added. Test: Products
- 2026-11-28 (feat, local): menu showed only nine unfiltered products with no rating or stock -> API lacked search and card fields -> added server filters, Load more and card meta. Test: listProducts
- 2026-11-28 (fix, local): product images failed in the browser -> detail used a backend-relative path as-is -> rendered through assetUrl. Test: assetUrl
- 2026-11-28 (feat, local): menu had no web-style highlights -> no public source for flags and sales -> added specials, featured and best-seller sections above the list. Test: getHighlights
- 2026-11-28 (feat, local): menu had no favorite or rating controls -> added heart and review section to the catalog screens. Test: ProductDetail
- 2026-11-28 (docs, initial): mapped public catalog screens and pagination caveat. Test: Products.load

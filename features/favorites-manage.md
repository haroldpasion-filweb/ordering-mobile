---
slug: favorites-manage
title: Favorites
kind: feature
domain: account
status: active
summary: Favorites screen and product heart let customers save products and remove saved ones.
aliases: []
entry:
  - screen /favorites
files:
  - src/pages/Favorites.tsx
  - src/services/favoriteService.ts
tests:
  - src/pages/Favorites.test.tsx
  - src/services/favoriteService.test.ts
data: [favorites]
config: []
connections:
  - catalog-browse: product cards expose a heart that toggles a favorite.
  - customer-dashboard: dashboard shows the favorite count and latest product.
hubs:
  - hub-api-client: favorite calls use request and requestPage.
  - hub-ui-components: ProductCard gained the optional favorite props; StateViews covers states.
  - hub-app-routing: /favorites is a protected route.
updated: 2026-12-02
---

# Favorites

## Summary

Customers can heart a product from the menu or product detail and manage saved products on one screen.
The API treats a favorite as a product id, and adding the same product twice is a no-op.

## Example use

http://localhost:8100/favorites

`npm run test:unit -- src/services/favoriteService.test.ts`

## Entry points

| Entry | Handler (Symbol) | Kind / access | Note |
|---|---|---|---|
| screen /favorites | `Favorites` | bearer | Protected route linked from Account. |

## Chain

- entry: `src/App.tsx` renders `Favorites` on `/favorites`.
- logic: `listFavorites`, `addFavorite`, `removeFavorite`, `isFavorite`.
- data: `/api/favorites`, `/api/favorites/{productId}`.
- presentation: favorite rows and `ProductCard` heart; `StateViews` for states.
- config: none beyond the API base URL.

## Flow

1. `Favorites` calls `listFavorites()` on enter and shows the product image, name and price; missing images use a placeholder.
2. View opens `/products/{productId}`; the separate remove button or swipe action deletes without opening it.
3. Removing calls `removeFavorite(productId)`, shows a toast, then reloads. Load more appends pages; over five rows scroll and Show less collapses them.
4. `ProductCard` receives `favorite` and `onToggleFavorite` and shows a filled or outline heart.
5. `ProductDetail` uses the same pair and refreshes the flag after a toggle.

## Gotchas

- `DELETE /api/favorites/{id}` takes the **product id**, not the favorite row id.
- `POST /api/favorites` is idempotent and returns `added: false` on a repeat.
- The heart is hidden on screens that render products before login.

## Tests

`src/services/favoriteService.test.ts` asserts add, remove and list paths.

## Changelog

- 2026-12-02 (feat, local): expanded saved products could not collapse -> no control -> Show less hides rows after five without discarding them. Test: Favorites
- 2026-12-02 (fix, local): delete taps also opened products -> row combined actions -> separate buttons, swipe removal, feedback and pagination. Test: Favorites
- 2026-12-01 (fix, local): saved products showed hearts -> list omitted thumbnails -> render API product images with fallback. Test: favoriteService
- 2026-11-29 (feat, local): favorites had no back affordance -> header only opened the drawer -> AppHeader renders IonBackButton to /account. Test: AppHeader
- 2026-11-28 (feat, local): mobile had no favorites -> added saved list and product heart. Test: addFavorite

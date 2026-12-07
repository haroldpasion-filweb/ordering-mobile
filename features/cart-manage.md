---
slug: cart-manage
title: Cart management
kind: feature
domain: cart
status: draft
summary: Cart screen loads server-side lines and changes quantities through the REST cart service.
aliases: []
entry:
  - screen /cart
files:
  - src/pages/Cart.tsx
  - src/services/cartService.ts
tests:
  - src/App.test.tsx
  - src/pages/Cart.test.tsx
  - src/services/cartService.test.ts
data: []
config: []
connections:
  - catalog-browse: card/detail adds offer View cart; detail sends the selected integer quantity
  - checkout: Checkout button navigates to /checkout
hubs:
  - hub-api-client: every cart call carries the bearer token and unwraps CartSummary
  - hub-ui-components: StateViews handles loading, error and empty states
updated: 2026-12-07
---

# Cart management

## Summary

The cart screen reads the server-owned cart, shows per-line subtotals and a total, and lets the
customer increment, decrement or remove lines. All mutations go through the backend; the app keeps no
local copy of cart state beyond the last response.

## Example use

```bash
# http://localhost:5173/cart (requires login)
curl -sS http://localhost:8080/api/cart -H 'Authorization: Bearer REPLACE_WITH_TOKEN'
npm run test:unit -- src/pages/Cart.test.tsx
```

## Entry points

| Entry | Handler | Kind / access | Note |
|---|---|---|---|
| `/cart` | `Cart` | screen, bearer | Protected by `RequireAuth` |
| `-> hub-app-routing` | `IonMenu` Cart link | inherited | Drawer entry points at `/cart` |

## Chain

- Entry: `Cart` in `src/pages/Cart.tsx`.
- Logic: `getCart`, `updateCartItem`, `removeCartItem`, `clearCart` in `cartService`.
- Data: `CartSummary` (`lines`, `total`, `count`) from the backend cart service.
- Presentation: `IonList`/`IonItem`, qty buttons, confirmed Clear cart alert, `StateViews`, `IonButton routerLink="/checkout"`.
- Config: token from `tokenStorage` via `hub-api-client`.

## Flow

1. `useIonViewWillEnter` calls `Cart.load` → `getCart` and stores `CartSummary`.
2. Empty result renders the web-style first-drink `EmptyState` with a Browse menu action using `useNavigate`.
3. Plus/minus buttons call `Cart.change(productId, quantity ± 1)` → `updateCartItem`.
4. Cart lines show product images from the API, or a placeholder when none is available.
5. Zero quantity removes the line via `removeCartItem` instead of a PATCH with `0`.
6. Responses replace the whole `cart` state; no optimistic local mutation.
7. Errors surface as `useIonToast` via `firstError`; the current cart stays visible.
8. Clear cart asks for confirmation, then calls `clearCart` and renders the server's empty summary.
9. Checkout button navigates to `/checkout` with the same server cart.

## Gotchas

- Backend `PATCH /cart/items/{id}` also accepts `quantity: 0`, but this screen uses DELETE for clarity.
- `busy` disables all quantity buttons at once, not just the touched line.
- Prices are strings; subtotals come from the server and are formatted with `Number(...).toFixed(2)`.
- Cart is per token owner, so switching accounts requires a reload to avoid showing the old cart.
- `addToCart` normalizes invalid detail quantities to 1 before POSTing `product_id` and `quantity`.
- Cart mutations emit `cafebara:cartchange` with the new count so the header badge updates without a reload.

## Tests

`src/pages/Cart.test.tsx` covers product images, quantity updates and confirmed cart clearing.
`src/services/cartService.test.ts` covers add quantity payloads and normalization.

## Changelog

- 2026-12-07 (feat, local): cart could only be emptied by removing lines -> no bulk action -> add a confirmed Clear cart action. Test: Cart
- 2026-12-02 (feat, local): cart lacked product photos -> summary omitted URLs -> display images and a missing-image placeholder. Test: Cart
- 2026-11-30 (fix, local): cart empty and summary copy differed from web -> generic title and total-only panel -> align copy and show the item count. Test: Cart
- 2026-11-29 (feat, local): cart had no back affordance -> header only opened the drawer -> AppHeader renders IonBackButton to /products. Test: AppHeader
- 2026-11-28 (feat, local): header cart count stayed stale -> no mutation event -> cart service emits count on cafebara:cartchange. Test: addToCart
- 2026-11-28 (feat, local): detail Add always sent one unit -> quantity input had no service path -> added integer normalization and the selected quantity payload. Test: normalizeQuantity
- 2026-11-28 (docs, initial): mapped server-owned cart mutations and empty-state path. Test: Cart.change

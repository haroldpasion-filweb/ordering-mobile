---
slug: hub-ui-components
title: Shared UI components
kind: hub
domain: shared
area: shared
status: active
summary: Shared header, rating stars, state views, product card and status badge give every screen one visual contract.
aliases: []
implicit: [all features]
exposed_as: named/default imports from src/components/
files:
  - src/components/AppHeader.tsx
  - src/components/StateViews.tsx
  - src/components/ProductCard.tsx
  - src/components/RatingStars.tsx
  - src/components/StatusBadge.tsx
tests:
  - src/App.test.tsx
  - src/components/AppHeader.test.tsx
  - src/theme/app.css.test.ts
data: []
config: []
updated: 2026-11-29
---

# Shared UI components

## Summary

Shared components cover `AppHeader` (toolbar), `StateViews` (states), `ProductCard` (menu item),
`RatingStars` (review score) and `StatusBadge` (order status). Reuse them before adding markup; only
status-specific screens deviate.

## Contract

- `AppHeader({title, actions?, publicRoute?, backHref?})` → cream toolbar with drawer, theme toggle, actions, popover and optional back button.
- `backHref` adds `IonBackButton` before the drawer and hides the brand lockup on narrow toolbars.
- Quick nav uses web labels; cart and unread counts badge My cart/Notifications and ping the three-dot button.
- `publicRoute` or `/`, `/login` and `/register` hides quick nav and skips cart/unread polling.
- `LoadingState({label?})`, `ErrorState({message, onRetry?})`, `EmptyState({title, message, action?})`.
- `ProductCard({product, onOpen, onAdd, addLabel?, busy?, favorite?, favoriteBusy?, onToggleFavorite?})`: card opens detail; action stops propagation; `addLabel` gates guests; heart optional; category, badges, rating and stock label shown.
- `RatingStars({rating})`: five star states with `star`/`starHalf`/`starOutline`, or `No reviews yet` when count is zero.
- `StatusBadge({status})`: maps `OrderStatus` to `STATUS_LABELS` and an Ionic badge color.
- All exports declare `: React.JSX.Element` (eslint `explicit-module-boundary-types`).

## Example use

`Products` renders `ProductCard` and `StateViews` — see `src/pages/Products.tsx`.

## Gotchas

- `IonItem` has no `fill` prop; use `fill="outline"` on `IonInput`.
- Icon imports must exist as camelCase exports in `node_modules/ionicons/icons/index.d.ts`.
- `StatusBadge` falls back to `medium` for unknown statuses; do not add new status strings silently.
- Add-to-cart and the favorite heart both use `event.stopPropagation()` so the card's open handler does not fire.
- Pass `favorite` only on authenticated screens; the heart is hidden when the prop is undefined.
- Public screens pass `addLabel="Sign in"` and `publicRoute`; the same card/header work for guests and customers.
- Header logo uses `/Cafebara_logo-320.png` with empty alt; it is decorative, the title carries the page.
- `IonBadge` has no `start` slot; badge icons are direct `IonIcon` children aligned by `cafebara-product-badges`.
- API product images go through `assetUrl`; cards render `rating` and `stock_label` from the same product payload.
- Keep the `cafebara-*` CSS class prefix; styles live in `src/theme/app.css`.
- The password eye is Ionic's `IonInputPasswordToggle`; it must be slotted inside an `IonInput` of type `password`.

## Changelog

- 2026-11-29 (fix, local): badge icons were hidden and nested screens lacked back -> invalid IonBadge slot and no header prop -> inline icons plus backHref. Test: AppHeader
- 2026-11-29 (feat, local): web badge parity was missing -> cards and detail had no shared star states -> added RatingStars plus category/stock label contract. Test: ProductDetail
- 2026-11-29 (feat, local): public product cards needed a guest auth gate -> shared Add button was hard-coded -> added optional addLabel for Sign in. Test: PublicHome
- 2026-11-29 (feat, local): public landing had no guest header behavior -> counts still polled on `/` -> AppHeader skips quick nav and polling on public routes. Test: AppHeader.test.tsx
- 2026-11-28 (fix, local): cards and badges overflowed narrow rows -> shared flex rules had no wrap guards -> theme CSS wraps them. Test: app.css.test.ts

---
slug: hub-ui-components
title: Shared UI components
kind: hub
domain: shared
area: shared
status: active
summary: Shared header, states, product card, rating stars and status badge define every screen.
aliases: []
implicit: [all features]
exposed_as: named/default imports from src/components/
files:
  - src/components/AppHeader.tsx
  - src/components/StateViews.tsx
  - src/components/ProductCard.tsx
  - src/components/RatingStars.tsx
  - src/components/StatusBadge.tsx
  - src/components/ScrollableList.tsx
  - src/hooks/useHeaderCounts.ts
tests:
  - src/App.test.tsx
  - src/components/AppHeader.test.tsx
  - src/components/ScrollableList.test.tsx
  - src/theme/app.css.test.ts
data: []
config: []
updated: 2026-12-02
---

# Shared UI components

## Summary

`AppHeader` owns the toolbar, `StateViews` the states, `ProductCard` the menu row, `RatingStars`
the review score and `StatusBadge` the order status. Reuse them before adding markup.

## Contract

- `AppHeader({title, actions?, publicRoute?, backHref?})` → toolbar with drawer, toggle, actions, popover and optional back.
- `backHref` adds `IonBackButton` before the drawer and hides the brand lockup on narrow toolbars.
- Quick nav shows account, loyalty, links and sign out; links show their individual counts.
- Three-dot popover uses `cafebara-quick-nav-popover`, clamps to the viewport and wraps account/loyalty text.
- `useHeaderCounts(enabled)` supplies cart, unread and loyalty figures to header and drawer.
- The account menu badge sums cart, active orders, affordable rewards and unread notifications; links retain individual counts.
- `publicRoute` or `/`, `/login` and `/register` hides quick nav and skips polling.
- `LoadingState({label?})`, `ErrorState({message, onRetry?})`, `EmptyState({title, message, action?})`.
- `ProductCard({product, onOpen, onAdd, addLabel?, busy?, favorite?, favoriteBusy?, onToggleFavorite?})`: opens detail; add/heart stop propagation; `addLabel` gates guests.
- `RatingStars({rating})`: five star states or `No reviews yet`.
- `StatusBadge({status})`: maps `OrderStatus` to `STATUS_LABELS` and an Ionic color.
- `ScrollableList({count, label, children})`: limits lists to five measured rows and makes longer lists keyboard-scrollable.
- Exports declare `: React.JSX.Element`.

## Example use

`Products` renders `ProductCard` and `StateViews` — see `src/pages/Products.tsx`.

## Gotchas

- `IonItem` has no `fill` prop; use `fill="outline"` on `IonInput`.
- Icon imports must exist as camelCase exports in `node_modules/ionicons/icons/index.d.ts`.
- `StatusBadge` falls back to `medium` for unknown statuses.
- Add-to-cart and the favorite heart stop propagation so the card's open handler does not fire.
- Pass `favorite` only on authenticated screens; public screens pass `addLabel="Sign in"` and `publicRoute`.
- Header/logo/product/detail images use native `<img loading="lazy">` (IonImg deprecated); keep `alt`/`aria-hidden` as before.
- `IonBadge` has no `start` slot; icons are direct `IonIcon` children aligned by `cafebara-product-badges`.
- Product images go through `assetUrl`; cards render `rating` and `stock_label` from the same payload.

## Changelog

- 2026-12-02 (fix, local): menu ping showed only rewards -> sum visible counts and refresh on notification changes. Test: AppHeader
- 2026-12-02 (feat, local): redeemable rewards had no menu ping -> count missing from header -> show the server count and refresh it. Test: AppHeader
- 2026-12-02 (feat, local): long inbox and ledger lists grew without limit -> no shared measured viewport -> scroll after five rows. Test: ScrollableList
- 2026-12-01 (fix, local): quick nav used native list background -> explicit surface tokens theme the list. Test: app.css.test.ts
- 2026-12-01 (fix, local): Ionic warned IonImg deprecated -> replaced IonImg with native `<img loading="lazy">` in shared components/pages and updated CSS/test selector. Test: app.css.test.ts
- 2026-11-30 (fix, local): product cards used a shorter Add label than web -> shared default was hard-coded -> default to Add to cart while guests keep Sign in. Test: ProductCard
- 2026-11-30 (fix, local): quick nav scrolled sideways and lost header pings -> fixed width plus commented badges -> clamp popover, wrap text, restore pings. Test: AppHeader
- 2026-11-29 (feat, local): header menu lacked web account parity -> only theme/drawer actions existed -> added loyalty snapshot, quick links, pings and shared counts. Test: AppHeader
- 2026-11-29 (fix, local): badge icons were hidden and nested screens lacked back -> invalid IonBadge slot and no header prop -> inline icons plus backHref. Test: AppHeader
- 2026-11-29 (feat, local): web badge parity was missing -> cards and detail had no shared star states -> added RatingStars plus category/stock contract. Test: ProductDetail
- 2026-11-29 (feat, local): public cards needed a guest auth gate -> shared Add button was hard-coded -> added optional addLabel. Test: PublicHome
- 2026-11-29 (feat, local): public landing had no guest header behavior -> counts polled on `/` -> AppHeader skips quick nav. Test: AppHeader.test.tsx
- 2026-11-28 (fix, local): cards and badges overflowed narrow rows -> shared flex rules had no wrap guards -> theme CSS wraps them. Test: app.css.test.ts

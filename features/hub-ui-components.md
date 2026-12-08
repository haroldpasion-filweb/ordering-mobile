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
  - src/components/BottomNav.tsx
  - src/components/StateViews.tsx
  - src/components/ProductCard.tsx
  - src/components/RatingStars.tsx
  - src/components/StatusBadge.tsx
  - src/components/ScrollableList.tsx
  - src/hooks/useHeaderCounts.ts
  - src/hooks/useAppToast.ts
tests:
  - src/App.test.tsx
  - src/pages/PublicHome.test.tsx
  - src/components/StatusBadge.test.tsx
  - src/components/AppHeader.test.tsx
  - src/components/ScrollableList.test.tsx
  - src/hooks/useAppToast.test.ts
  - src/theme/app.css.test.ts
data: []
config: []
updated: 2026-12-08
---

# Shared UI components

## Summary

`AppHeader` owns the toolbar, `StateViews` the states, `ProductCard` the menu row, `RatingStars`
the review score and `StatusBadge` the order status. Reuse them before adding markup.

## Contract

- `AppHeader({title, actions?, publicRoute?, backHref?})` → toolbar with logo (or back button), theme toggle, actions and a bell link to Notifications with unread badge; no menu or popover.
- `backHref` adds `IonBackButton` before the drawer and hides the brand lockup on narrow toolbars.
- Quick nav shows account, loyalty, links and sign out; links show their individual counts.
- Three-dot popover uses `cafebara-quick-nav-popover`, clamps to the viewport and wraps account/loyalty text.
- `useHeaderCounts(enabled)` supplies cart, unread and loyalty figures to header and drawer.
- `useAppToast()` queues Ionic toasts so rapid actions wait for the visible toast to dismiss.
- The account menu badge sums cart, active orders, affordable rewards and unread notifications; links retain individual counts.
- `publicRoute` or `/`, `/login` and `/register` hides quick nav and skips polling.
- `LoadingState({label?, variant?: 'brew'|'cards'|'rows'|'splash'})` (brewing-cup loader, skeleton cards/rows, full-screen splash), `ErrorState({message, onRetry?})`, `EmptyState({title, message, action?})`.
- `ProductCard({product, onOpen, onAdd, addLabel?, busy?, favorite?, favoriteBusy?, onToggleFavorite?})`: opens detail via card or keyboard-accessible title; add/heart stop propagation.
- `RatingStars({rating})`: five star states or `No reviews yet`.
- `StatusBadge({status})`: maps `OrderStatus` to `STATUS_LABELS` and the shared semantic `data-tone` palette.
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

- 2026-12-08 (feat, loading): spinner + side popover felt dated and duplicated tabs -> removed popover, added brewing-cup loader and skeletons, haptics on tab/add. Test: AppHeader.test.tsx
- 2026-12-08 (feat, bottom-nav): AppHeader had a drawer button -> replaced by brand logo, bell link to Notifications; new BottomNav component. Test: App.test.tsx
- 2026-12-07 (fix, local): status pills used Ionic defaults -> status colors diverged by screen -> use the shared semantic status tones. Test: StatusBadge
- 2026-12-07 (fix, local): card nested action buttons inside a button -> separate accessible product title control. Test: PublicHome
- 2026-12-03 (fix, local): rapid Add dropped the second success toast -> every page called IonToast directly -> route all presenters through a shared queue. Test: useAppToast
- 2026-12-02 (fix, local): menu ping showed only rewards -> sum visible counts and refresh on notification changes. Test: AppHeader
- 2026-12-02 (feat, local): redeemable rewards had no menu ping -> count missing from header -> show the server count and refresh it. Test: AppHeader
- 2026-12-02 (feat, local): long inbox and ledger lists grew without limit -> no shared measured viewport -> scroll after five rows. Test: ScrollableList
- 2026-12-01 (fix, local): quick nav used native list background -> explicit surface tokens theme the list. Test: app.css.test.ts
- 2026-12-01 (fix, local): Ionic warned IonImg deprecated -> replaced IonImg with native `<img loading="lazy">` in shared components/pages and updated CSS/test selector. Test: app.css.test.ts
- 2026-11-30 (fix, local): product cards used a shorter Add label than web -> shared default was hard-coded -> default to Add to cart while guests keep Sign in. Test: ProductCard
- 2026-11-30 (fix, local): quick nav scrolled sideways and lost header pings -> fixed width plus commented badges -> clamp popover, wrap text, restore pings. Test: AppHeader

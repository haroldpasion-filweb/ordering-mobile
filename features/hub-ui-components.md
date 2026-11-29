---
slug: hub-ui-components
title: Shared UI components
kind: hub
domain: shared
area: shared
status: active
summary: Shared header, state views, product card and status badge give every screen one visual contract.
aliases: []
implicit: [all features]
exposed_as: named/default imports from src/components/
files:
  - src/components/AppHeader.tsx
  - src/components/StateViews.tsx
  - src/components/ProductCard.tsx
  - src/components/StatusBadge.tsx
tests:
  - src/App.test.tsx
  - src/components/AppHeader.test.tsx
  - src/theme/app.css.test.ts
data: []
config: []
updated: 2026-11-28
---

# Shared UI components

## Summary

Four components are reused across screens: `AppHeader` (toolbar), `StateViews` (loading/error/empty),
`ProductCard` (menu item) and `StatusBadge` (order status). Reuse them before adding markup; only
status-specific screens deviate.

## Contract

- `AppHeader({title, actions?})` → cream toolbar with logo, drawer, theme toggle, actions and a three-dot popover (`isOpen` + `event`) on protected screens.
- Header quick nav uses web labels; My cart shows a count, Notifications shows unread, and the three-dot button pings while unread exists.
- `LoadingState({label?})`, `ErrorState({message, onRetry?})`, `EmptyState({title, message, action?})`.
- `ProductCard({product, onOpen, onAdd, busy?, favorite?, onToggleFavorite?})`: card opens detail; Add stops propagation; heart optional; card shows special/featured badges, rating and stock_label.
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
- Header logo uses `/Cafebara_logo-320.png` with empty alt; it is decorative, the title carries the page.
- API product images go through `assetUrl`; cards render `rating` and `stock_label` from the same product payload.
- Keep the `cafebara-*` CSS class prefix; styles live in `src/theme/app.css`.
- The password eye is Ionic's `IonInputPasswordToggle`; it must be slotted inside an `IonInput` of type `password`.

## Changelog

- 2026-11-28 (fix, local): cards and badges overflowed narrow rows -> shared flex rules had no wrap guards -> theme CSS wraps them. Test: app.css.test.ts
- 2026-11-28 (feat, local): header counts were missing -> linked quick nav to server counts -> added unread ping and badges. Test: AppHeader.test.tsx
- 2026-11-28 (fix, local): three-dot button did not open the popover -> inline IonPopover had event but no isOpen -> set isOpen from the click event. Test: AppHeader
- 2026-11-28 (feat, local): special items were hard to spot and navigation was tucked into Account -> added product badges, drawer/theme buttons and header quick links. Test: AppHeader
- 2026-11-28 (feat, local): menu cards lacked web-style rating and stock -> Product type had no card fields -> ProductCard renders rating and stock_label meta. Test: ProductCard
- 2026-11-28 (fix, local): product photos were blank in the browser -> relative API paths hit the SPA origin -> ProductCard renders assetUrl(product.image_url). Test: assetUrl
- 2026-11-28 (feat, local): menu cards had no favorite control -> added optional heart props to ProductCard. Test: ProductCard
- 2026-11-28 (refactor, local): header used a generic café icon -> replaced with Cafébara logo and brand lockup. Test: AppHeader
- 2026-11-28 (docs, initial): recorded shared component props and Ionic type traps. Test: ProductCard

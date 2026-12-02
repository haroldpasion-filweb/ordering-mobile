---
slug: loyalty-rewards
title: Loyalty and rewards
kind: feature
domain: account
status: active
summary: Rewards shows tier progress and points, redeems treats and lists the loyalty ledger.
aliases: []
entry:
  - screen /rewards
files:
  - src/pages/Rewards.tsx
  - src/services/loyaltyService.ts
tests:
  - src/services/loyaltyService.test.ts
  - src/pages/Rewards.test.tsx
data: [loyalty_point_transactions]
config: []
connections:
  - customer-dashboard: dashboard shows the same tier and point figures.
  - order-tracking: redemption creates a pending order visible in the order list.
hubs:
  - hub-api-client: loyalty calls use request and requestPage.
  - hub-ui-components: StateViews covers loading, error and empty states.
  - hub-app-routing: /rewards is a protected route.
updated: 2026-12-02
---

# Loyalty and rewards

## Summary

The Rewards screen turns the existing loyalty API into a mobile view: tier progress from lifetime
earned points, available treats with a Redeem action, and the caller's own points ledger.

## Example use

http://localhost:8100/rewards

`npm run test:unit -- src/services/loyaltyService.test.ts`

## Entry points

| Entry | Handler (Symbol) | Kind / access | Note |
|---|---|---|---|
| screen /rewards | `Rewards` | bearer | Protected route linked from Account. |

## Chain

- entry: `src/App.tsx` renders `Rewards` on `/rewards`.
- logic: `getLoyalty`, `listRewards`, `redeemReward`, `listTransactions`.
- data: `/api/loyalty`, `/api/rewards`, `/api/rewards/{id}/redeem`, `/api/loyalty/transactions`.
- presentation: progress bar, reward cards and ledger rows; `StateViews` for states.
- config: none beyond the API base URL.

## Flow

1. `Rewards` calls `load()` on enter to fetch the summary, rewards and first ledger page.
2. Tier progress is computed from `lifetimeEarned` with thresholds 100 and 500.
3. Redeem shows `Need N more points` when `current` is below `point_cost`; the card also names the menu treat.
4. Tapping Redeem asks `IonAlert`; confirming calls `redeemReward(id)` and returns the transaction with `order_number`.
5. A success toast is shown and `load()` refreshes the figures.
6. Load more calls `listTransactions(page)` to append ledger rows; more than five scroll.
7. While visible, rewards and loaded ledger pages refresh every 30 seconds; failed refreshes show an inline error.
8. Reward cards show their product image, and further reward pages can be loaded. Show less collapses history to five rows.

## Gotchas

- `GET /api/loyalty` wraps the figures in `data.summary`; transactions are a bare paginated array.
- `POST /api/rewards/{id}/redeem` returns 201 and creates a free pending order.
- Points and costs are integers, not prices; do not format as currency.
- Copy matches the backend rule: floor points per ₱100 plus a random 1-5 bonus per completed order.

## Tests

`src/services/loyaltyService.test.ts` asserts the summary unwrap and redeem path; `Rewards.test.tsx`
asserts remaining-points copy, menu treat and confirmation.

## Changelog

- 2026-12-02 (feat, local): rewards were stale and lacked photos -> no refresh/image data -> refresh visible pages and show mapped photos. Test: Rewards
- 2026-12-02 (fix, local): later points history was unreachable -> only first ledger page loaded -> add pagination and five-row scrolling. Test: ScrollableList
- 2026-11-30 (fix, local): redeem was instant and hid web cues -> no confirm, no treat name or shortfall -> add alert, `Menu treat` and `Need N more points`. Test: Rewards
- 2026-11-29 (docs, local): points copy promised only floor points -> backend now adds a random bonus -> Rewards explains the 1-5 bonus. Test: Rewards
- 2026-11-29 (feat, local): rewards had no back affordance -> header only opened the drawer -> AppHeader renders IonBackButton to /account. Test: AppHeader
- 2026-11-28 (feat, local): mobile had no points or redemption UI -> added rewards screen and services. Test: getLoyalty

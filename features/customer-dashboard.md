---
slug: customer-dashboard
title: Customer dashboard
kind: feature
domain: account
status: active
summary: Account shows web welcome panel, spend/favorites/loyalty KPIs and progress.
aliases: []
entry:
  - screen /account
files:
  - src/pages/Account.tsx
  - src/services/customerService.ts
tests:
  - src/pages/Account.test.tsx
  - src/services/customerService.test.ts
data: [customer-summary]
config: []
connections:
  - auth-session: logout clears the bearer session; Edit account opens settings/profile photo from this screen.
  - loyalty-rewards: reads the same loyalty summary for the tier KPI and progress bar.
  - favorites-manage: favorite_count and favorite_product KPIs come from saved products.
hubs:
  - hub-api-client: summary comes from GET /api/customer/summary through request.
  - hub-ui-components: KPI grid uses StateViews for loading and error states.
  - hub-app-routing: /account is a protected drawer route.
updated: 2026-12-02
---

# Customer dashboard

## Summary

The Account screen is the customer home. A brown welcome panel mirrors the web customer dashboard and
links to the menu and orders. Below it, backend summary KPIs (spend and favorites) sit with the loyalty
summary and tier progress. Service links stay in the drawer and header popover; logout stays here.

## Example use

http://localhost:8100/account

`npm run test:unit -- src/services/customerService.test.ts`

## Entry points

| Entry | Handler (Symbol) | Kind / access | Note |
|---|---|---|---|
| screen /account | `Account` | bearer | Protected drawer screen; loads summary and loyalty on enter. |
| -> hub-app-routing | `RequireAuth` | event | Gate and tab registration are inherited. |

## Chain

- entry: `src/App.tsx` renders `Account` on `/account`.
- logic: `getCustomerSummary` and `getLoyalty` return server-owned figures.
- data: `GET /api/customer/summary`, `GET /api/loyalty`; token from Capacitor Preferences.
- presentation: welcome panel, KPI cards, progress bar; `StateViews` for states.
- config: `VITE_API_BASE_URL` selects the API host.

## Flow

1. `RequireAuth` admits a signed-in user.
2. `Account` renders the web-style welcome panel with menu and orders links.
3. `Account` calls `load()` on `useIonViewWillEnter`.
4. `getCustomerSummary()` fetches spend and favorite figures.
5. `getLoyalty()` fetches points, tier and lifetime totals.
6. KPI cards use web labels: Current points, Total amount spent, Favorite product, Current loyalty tier.
7. Tier progress uses the web thresholds; rewards, favorites and notifications stay in the drawer or header popover.
8. Edit account opens settings; log out calls `signOut()` and navigates to `/login`.

## Gotchas

- `total_spent` is a decimal string; format with `Number(value).toFixed(2)`.
- Tier thresholds are 100 and 500 lifetime earned points, matching the web rewards page.
- `favorite_product` is null until the customer saves a product.
- Web hides the total-orders KPI; `order_count` is no longer shown on the dashboard.

## Tests

`Account.test.tsx` covers the welcome photo and actions; `customerService.test.ts` checks the summary path.

## Changelog

- 2026-12-02 (fix, local): welcome content wasted card space -> photo shared the text flow -> align it right and spread actions. Test: Account
- 2026-11-29 (feat, local): account looked generic next to web dashboard -> added brown welcome panel and matched web KPI labels. Test: Account
- 2026-11-28 (feat, local): settings lived in the drawer instead of the profile -> account had no edit entry -> added Edit account on the Account screen. Test: Account
- 2026-11-28 (refactor, local): quick links duplicated the new drawer and header navigation -> removed the in-screen service list and its unread fetch. Test: Account
- 2026-11-28 (feat, local): account had no settings entry point -> added the quick link to profile, password and deactivation. Test: Account
- 2026-11-28 (feat, local): mobile had no customer statistics -> added summary KPIs and service links. Test: getCustomerSummary

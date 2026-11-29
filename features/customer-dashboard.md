---
slug: customer-dashboard
title: Customer dashboard
kind: feature
domain: account
status: active
summary: Account screen shows spend, favorites and loyalty KPIs; the drawer owns service navigation.
aliases: []
entry:
  - screen /account
files:
  - src/pages/Account.tsx
  - src/services/customerService.ts
tests:
  - src/services/customerService.test.ts
data: [customer-summary]
config: []
connections:
  - auth-session: logout clears the bearer session; Edit account opens settings from this screen.
  - loyalty-rewards: reads the same loyalty summary for the tier KPI and progress bar.
  - favorites-manage: favorite_count and favorite_product KPIs come from saved products.
hubs:
  - hub-api-client: summary comes from GET /api/customer/summary through request.
  - hub-ui-components: KPI grid uses StateViews for loading and error states.
  - hub-app-routing: /account is a protected drawer route.
updated: 2026-11-28
---

# Customer dashboard

## Summary

The Account screen is the customer home. It combines the backend summary KPIs (orders, completed spend,
favorites) with the loyalty summary. Service links moved to the drawer and header popover; logout stays here.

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
- presentation: KPI cards, progress bar and quick links; `StateViews` for states.
- config: `VITE_API_BASE_URL` selects the API host.

## Flow

1. `RequireAuth` admits a signed-in user.
2. `Account` calls `load()` on `useIonViewWillEnter`.
3. `getCustomerSummary()` fetches order count, completed spend and favorite figures.
4. `getLoyalty()` fetches points, tier and lifetime totals.
5. The screen renders KPI cards and a tier progress bar using the web thresholds.
6. Navigation to rewards, favorites, notifications and orders comes from the drawer or header popover; settings opens through Edit account here.
7. Log out calls `signOut()` from `AuthContext` and navigates to `/login`.

## Gotchas

- `total_spent` is a decimal string; format with `Number(value).toFixed(2)`.
- Tier thresholds are 100 and 500 lifetime earned points, matching the web rewards page.
- `favorite_product` is null until the customer saves a product.

## Tests

`src/services/customerService.test.ts` asserts the summary path and envelope unwrap.

## Changelog

- 2026-11-28 (feat, local): settings lived in the drawer instead of the profile -> account had no edit entry -> added Edit account on the Account screen. Test: Account
- 2026-11-28 (refactor, local): quick links duplicated the new drawer and header navigation -> removed the in-screen service list and its unread fetch. Test: Account
- 2026-11-28 (feat, local): account had no settings entry point -> added the quick link to profile, password and deactivation. Test: Account
- 2026-11-28 (feat, local): mobile had no customer statistics -> added summary KPIs and service links. Test: getCustomerSummary

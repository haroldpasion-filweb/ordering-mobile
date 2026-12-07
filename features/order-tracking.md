---
slug: order-tracking
title: Order history and status tracking
kind: feature
domain: orders
status: draft
summary: Order list filters rows; detail shows web-style status, timings, items and milestones.
aliases: []
entry:
  - screen /orders
  - screen /orders/:id
files:
  - src/pages/Orders.tsx
  - src/pages/OrderDetail.tsx
  - src/components/StatusBadge.tsx
  - src/services/types.ts
  - src/theme/variables.css
  - src/theme/app.css
  - src/services/orderService.ts
tests:
  - src/App.test.tsx
  - src/pages/OrderDetail.test.tsx
  - src/pages/Orders.test.tsx
  - src/components/StatusBadge.test.tsx
  - src/theme/app.css.test.ts
  - src/services/orderService.test.ts
data: []
config: []
connections:
  - checkout: newly created orders are opened by id here
hubs:
  - hub-api-client: listOrders/getOrder/cancelOrder use the bearer envelope
  - hub-ui-components: StatusBadge and StateViews render status and states
updated: 2026-11-30
---

# Order history and status tracking

## Summary

Customers see their own orders newest first, filter them by status, then open one to a web-style
detail: status/placed/waiting/preparation summary, item totals and timestamp milestones. Detail polls
every 20 seconds so a status change made in the web admin panel appears without a reload. Pending
orders can be cancelled.

## Example use

```bash
# http://localhost:5173/orders -> tap first row -> http://localhost:5173/orders/1
curl -sS http://localhost:8080/api/orders/1 -H 'Authorization: Bearer REPLACE_WITH_TOKEN'
npm run test:unit -- src/App.test.tsx
```

## Entry points

| Entry | Handler | Kind / access | Note |
|---|---|---|---|
| `/orders` | `Orders` | screen, bearer | Tab; pull-to-refresh |
| `/orders/:id` | `OrderDetail` | screen, bearer | Timed polling while mounted |

## Chain

- Entry: `Orders`, `OrderDetail` in `src/pages/`.
- Logic: `listOrders`, `getOrder`, `cancelOrder` in `orderService`.
- Data: `Order` rows with `status`, timestamps and `items` from the backend.
- Presentation: `StatusBadge`, `StateViews`, `IonRefresher`, web-style panels and kitchen-board status tones.
- Config: `STATUS_LABELS` in `src/services/types.ts`.

## Flow

1. `Orders` enters → `listOrders` → state set from `Page<Order[]>.items`.
2. Status chips call `listOrders({ status })`; `active` covers the four open statuses and the REST filter runs before pagination.
3. Each row shows order number, date, total, `StatusBadge` and a `data-tone` status color; tap navigates to detail.
4. `OrderDetail.load` fetches `GET /orders/{id}` and reads its timestamps.
5. Summary shows status, placed time, waiting time and preparation time; active confirmed orders get a 15/30 min priority badge.
6. The shared `StatusBadge` and card tone use the same semantic state colors; items show quantity × price, subtotal and total.
7. Status history lists placed/confirmed/processing/ready/completed milestones; cancelled uses `updated_at`.
8. `useEffect` starts a 20 s `setInterval(load)`; refresh calls `load` directly and cancel asks `IonAlert` first, then calls `cancelOrder` for pending orders.

## Gotchas

- API has no `statusHistory`, `order-again` or receipt; milestones are derived from timestamps and omit changed-by.
- Waiting time uses confirmed − created, or now − created while pending; preparation starts at processing or confirmation and ends at ready, completed or now.
- Customer cards and status badges reuse the web-aligned `--kb-*` semantic tokens via `ORDER_TONES`; no staff kitchen board is added to mobile.
- Priority badge only appears for active confirmed orders; 15 min warns and 30 min is critical.
- `Orders` passes `active` to REST; status constants remain local to `OrderDetail`.
- Polling continues while detail is mounted even when the app is backgrounded.
- `created_at` and the other order timestamps are Unix seconds; `new Date(value * 1000)` is required.
- Staff tokens can read all orders; customers are scoped to their own by the backend.
- `busy` only gates the cancel button, not the poll.

## Tests

`src/pages/OrderDetail.test.tsx` asserts summary, timings, milestones and cancel; `Orders.test.tsx` and
`orderService.test.ts` assert API-side status filtering; `app.css.test.ts` asserts tones. Polling cleanup has no direct test.

## Changelog

- 2026-12-07 (fix, local): processing/ready badges reused primary/green colors -> status map diverged -> use orange processing, cyan ready and full labels. Test: StatusBadge
- 2026-11-30 (fix, local): cancel was immediate while web confirms -> destructive action could fire by accident -> add `IonAlert` confirmation in `OrderDetail`. Test: OrderDetail
- 2026-11-30 (fix, local): status chips filtered only the loaded page -> REST ignored status -> chips now call `listOrders({ status })` and the API filters before pagination. Test: Orders
- 2026-11-29 (feat, local): customer cards lacked web status colors -> kitchen tones were CSS-only -> cards and detail reuse ORDER_TONES. Test: app.css.test.ts
- 2026-11-29 (feat, local): kitchen-style stepper did not match web customer detail -> replaced with status/timing/item/history panels and added list filters. Test: OrderDetail
- 2026-11-29 (feat, local): order list and detail had no back affordance -> header only opened the drawer -> back buttons point to /account and /orders. Test: AppHeader
- 2026-11-28 (fix, local): status badge and long order number overflowed detail rows -> ion-text inline and badges nowrap -> shared CSS wraps both. Test: browser audit
- 2026-11-28 (docs, initial): mapped status timeline, 20 s poll and cancel path. Test: OrderDetail.load

---
slug: notifications-inbox
title: Notifications inbox
kind: feature
domain: account
status: active
summary: Bell dropdown previews unread; inbox lists, marks read, deletes and opens notifications.
aliases: []
entry:
  - screen /notifications
  - header bell dropdown (every protected screen)
files:
  - src/pages/Notifications.tsx
  - src/components/NotificationMenu.tsx
  - src/components/AppHeader.tsx
  - src/services/notificationService.ts
tests:
  - src/services/notificationService.test.ts
  - src/pages/Notifications.test.tsx
  - src/components/NotificationMenu.test.tsx
data: [notifications]
config: []
connections:
  - customer-dashboard: drawer links to the inbox; the inbox owns its own unread count.
  - catalog-browse: product notifications map to `/products/{id}` on mobile.
hubs:
  - hub-api-client: inbox calls use request and requestPage.
  - hub-ui-components: StateViews covers loading, error and empty states.
  - hub-app-routing: /notifications is a protected route.
updated: 2026-12-09
---

# Notifications inbox

## Summary

A customer-only inbox built on the existing notification API. Rows are scoped to the token owner;
opening one marks it read and deleting one removes it. Category is the heading and the stored message is
shown as the body so order updates can identify the product or order. Pull-to-refresh reloads the list.

## Example use

http://localhost:8100/notifications

`npm run test:unit -- src/services/notificationService.test.ts`

## Entry points

| Entry | Handler (Symbol) | Kind / access | Note |
|---|---|---|---|
| screen /notifications | `Notifications` | bearer | Protected route linked from Account. |
| header bell dropdown | `NotificationMenu` | bearer | Rendered by `AppHeader` on non-public routes. |

## Chain

- entry: `src/App.tsx` renders `Notifications` on `/notifications`.
- logic: `listNotifications`, `unreadCount`, `markRead`, `markAllRead`, `removeNotification`.
- data: `/api/notifications`, `/api/notifications/unread-count`, `/api/notifications/read-all`, `/api/notifications/{id}`.
- presentation: read/unread rows with Ionic buttons; `StateViews` for states.
- config: none beyond the API base URL.

## Flow

1. `Notifications` calls `load()` on enter with `q`, `category`, `status`, `read` and `sort`.
2. `IonRefresher` calls the same loader; Apply and Clear swap the active filters and immediately reload page 0 with them.
3. Each row uses `categoryLabel` as its heading and `message` as its body (falling back to `label`); open calls `markRead(id)` for unread notifications, then `notificationTarget` opens its mobile route.
4. `Mark all read` calls `markAllRead()`, reloads the list and reports the updated count.
5. The delete icon or swipe action opens an `IonAlert`; confirming calls `removeNotification(id)`, reloads and shows feedback. More than five rows scroll; Load more appends pages and Show less collapses them.
6. Errors surface as a danger toast through `firstError`.
7. Header bell (`NotificationMenu`): tapping opens an `IonPopover` that loads `listNotifications({ read: 'unread', page: 0 })` and shows the newest five, like the web header. A row calls `markRead(id)` then navigates to `notificationTarget` (inbox when there is none); "View all notifications" opens `/notifications`.

## Gotchas

- The API's `targetUrl` is a web route; mobile navigation uses `target_route` and never `window.location`.
- `/product/view` maps to `/products/{target_id}`; order, reward and favorite routes have their own mobile targets.
- `POST /notifications/{id}/read` needs a verb-agnostic URL rule so browser `OPTIONS` preflight reaches the CORS filter.
- `read_at` is a Unix timestamp or null; rows with a value are already read.
- Delete is visible on every row but needs `IonAlert` confirmation; the backend still enforces ownership.
- `notification.status` is a nullable order-status string; filters use the same `STATUS_LABELS` keys as web search.
- Changing filter state alone does not reload; Apply/Clear must pass the new filters to `load(0)`.

## Tests

`src/services/notificationService.test.ts` asserts filtered list, read, read-all, delete calls and mobile target mapping.

## Changelog

- 2026-12-09 (feat, local): inbox looked generic -> one bell icon, cramped actions -> tinted category icons, unread stripe and pill, actions under text. Test: Notifications.test.tsx
- 2026-12-09 (feat, local): bell only linked to the inbox -> no quick preview like web -> bell opens a dropdown of the five newest unread with View all. Test: NotificationMenu
- 2026-12-03 (fix, local): notifications showed generic labels alone -> message copy was hidden -> show category heading plus readable message body. Test: Notifications
- 2026-12-02 (feat, local): inbox filters crowded search and badge lagged -> collapse filters and refresh counts on changes. Test: Notifications

- 2026-12-02 (feat, local): expanded inbox could not collapse -> no control -> Show less hides rows after five without discarding them. Test: Notifications
- 2026-12-02 (fix, local): delete taps also opened notifications -> row combined actions -> separate Open and confirmed swipe/delete with feedback. Test: Notifications
- 2026-11-30 (fix, local): Oldest-first and other filters stayed on the default list -> Apply/Clear only changed state without reloading -> pass the next filters to `load(0)`. Test: Notifications
- 2026-11-29 (fix, local): status typed as number but web sends order-status strings -> filter could not mirror search -> typed nullable string and aligned fixture. Test: notificationService
- 2026-11-29 (feat, local): inbox lacked web filters and bulk read -> list used a page number only -> added filter controls, read-all and delete confirmation. Test: listNotifications
- 2026-11-29 (feat, local): notifications had no back affordance -> header only opened the drawer -> AppHeader renders IonBackButton to /account. Test: AppHeader
- 2026-11-28 (fix, local): notification taps hit a network error -> OPTIONS read route had no URL rule and product target was unmapped -> added generic route and mapping. Test: notificationTarget

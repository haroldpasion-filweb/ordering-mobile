# Backend API used by the mobile app

Mobile consumes the same Cafébara REST API as the web app. Business rules, pricing and order state
transitions stay on the server. Canonical backend doc: `ordering_system/docs/API.md`.

## Base URL

`src/services/api.ts` resolves, in order:

1. `VITE_API_BASE_URL` (build-time env var)
2. native: `http://10.0.2.2:8080/api` (Android emulator → host loopback)
3. web: `http://localhost:8080/api`

Android uses `androidScheme: 'http'` and `usesCleartextTraffic="true"` for local HTTP. A physical
device needs a reachable LAN address or USB forwarding; `10.0.2.2` only works in the emulator.
For USB with Laragon Apache, set `VITE_API_BASE_URL=http://127.0.0.1/ordering_system/web/api` and
run `adb -d reverse tcp:80 tcp:80`. Rebuild the app after changing the URL. Avoid `localhost`, which
Capacitor intercepts for its own app files. Use HTTPS for deployed servers.

## Envelope

`ionic serve` runs on `http://localhost:8100` (Vite dev server); `npm run dev` uses `http://localhost:5173`.
Both origins are allowlisted by the backend CORS filter. Add any other browser origin to
`API_CORS_ORIGINS` in `ordering_system/.env` or the browser fetch will be blocked.

API wrapper requests include `X-Cafebara-App: customer`. The backend accepts only accounts directly assigned
the customer role without staff or admin roles; existing sessions are checked on protected requests.
The header identifies the app but is not a security boundary for the shared API.

Success: `{"success":true,"data":...,"meta":{"pagination":{...}}}`.
Failure: `{"success":false,"error":{"code":"validation_failed","message":"...","errors":{"field":["..."]}}}`.
`src/services/api.ts` throws `ApiError(status, code, message, errors)`; `firstError()` prefers the
first field error for display.

`GET` list endpoints take zero-based `page`; `meta.pagination.current_page` is one-based. Per-page is
clamped by the backend (currently 9), so do not assume a custom page size is honoured.

## Endpoints the app calls

| Method | Path | Auth | Used by |
|---|---|---|---|
| POST | `/register` | public | `authService.register` |
| POST | `/login` | public | `authService.login` |
| GET | `/profile` | bearer | `authService.profile` |
| GET | `/profile/image` | bearer | `requestProfileImage` fetches the current user's private image bytes |
| PATCH | `/profile` | bearer | `authService.updateProfile` |
| POST | `/profile/change-password` | bearer | `authService.changePassword` |
| POST | `/profile/deactivate` | bearer | `authService.deactivateAccount` |
| POST | `/logout` | bearer | `authService.logout` |
| GET | `/products?page={n}&q={text}&category_id={id}&sort={name\|-name\|price\|-price}&min_amount={n}&max_amount={n}` | public | `catalogService.listProducts` |
| GET | `/products/highlights` | public | `catalogService.getHighlights` |
| GET | `/categories` | public | `catalogService.listCategories` |
| GET | `/products/{id}` | public | `catalogService.getProduct` |
| GET | `/cart` | bearer | `cartService.getCart` |
| POST | `/cart/items` | bearer | `cartService.addToCart` |
| PATCH | `/cart/items/{id}` | bearer | `cartService.updateCartItem` |
| DELETE | `/cart/items/{id}` | bearer | `cartService.removeCartItem` |
| DELETE | `/cart` | bearer | `cartService.clearCart` |
| POST | `/orders` | bearer | `orderService.placeOrder` (sends a per-visit `checkout_token`) |
| GET | `/orders?page={n}&status={status}` | bearer | `orderService.listOrders`; status is an order status or `active` |
| GET | `/orders/{id}` | bearer | `orderService.getOrder` |
| POST | `/orders/{id}/cancel` | bearer | `orderService.cancelOrder` |
| GET | `/loyalty` | bearer | `loyaltyService.getLoyalty` |
| GET | `/loyalty/transactions?page={n}` | bearer | `loyaltyService.listTransactions` |
| GET | `/rewards?page={n}` | bearer | `loyaltyService.listRewards` |
| POST | `/rewards/{id}/redeem` | bearer | `loyaltyService.redeemReward` |
| GET | `/notifications?page={n}&q={text}&category={c}&status={s}&read={unread\|read}&sort={latest\|oldest\|unread}` | bearer | `notificationService.listNotifications` |
| GET | `/notifications/unread-count` | bearer | `notificationService.unreadCount` |
| POST | `/notifications/read-all` | bearer | `notificationService.markAllRead` |
| POST | `/notifications/{id}/read` | bearer | `notificationService.markRead` |
| DELETE | `/notifications/{id}` | bearer | `notificationService.removeNotification` |
| GET | `/favorites` | bearer | `favoriteService.listFavorites`, including product `image_url` |

## Payloads

- Register: `{username, email, fullName, password, passwordConfirm}` → same token payload as login.
- Login: `{username, password}` → `{token, token_type, expires_in, expires_at}`; `expires_in` is seconds (86400).
- Logout: → `{revoked:true}`; the server revokes the presented token.
- Profile update: `{fullName, username, email}` → updated `UserProfile`; field rules come from the website.
- Password change: `{currentPassword, newPassword, confirmPassword}` → `{changed:true}`; revokes all tokens.
- Deactivate: `{currentPassword}` → `{deactivated:true}`; disables the account and revokes all tokens.
- Order create: `{items:[{product_id, quantity}]}` → full `Order` with items and server-computed total.
- Cart add/update: `{product_id, quantity}` / `{quantity}` → `{lines, total, count}`.

`q` matches name or description, `category_id` filters one active category, `sort` and `min_amount` /
`max_amount` mirror the web catalog, and `page` is zero-based.
Products carry `rating` (`{average, count}` or `null`) plus `stock_status` / `stock_label` from the
website's stock policy. Highlights load separately and are never filtered by menu search. The inbox
accepts the web `notification` filter contract (`q`, `category`, `status`, `read`, `sort`); `status`
uses the order-status keys above and each row's `status` is a nullable string.

Types mirroring these shapes live in `src/services/types.ts`: `UserProfile`, `AuthTokens`,
`RegisterPayload`, `ProfileUpdatePayload`, `PasswordChangePayload`, `Product`, `Category`, `CartSummary`,
`Order`, `OrderItem`, `PaginationMeta`, `OrderStatus`.

## Order status values

`pending`, `confirmed`, `processing`, `ready_for_pickup`, `completed`, `cancelled`. Labels are in
`STATUS_LABELS` (`src/services/types.ts`). `OrderDetail` polls `GET /orders/{id}` every 20 s so an
admin status change in the web app appears without a manual reload.

## Smoke check

```bash
curl -sS 'http://localhost:8080/api/products?page=0&q=latte'
curl -sS http://localhost:8080/api/products/highlights
curl -sS -X POST http://localhost:8080/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"secret"}'
curl -sS http://localhost:8080/api/cart -H 'Authorization: Bearer REPLACE_WITH_TOKEN'
```

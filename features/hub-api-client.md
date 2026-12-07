---
slug: hub-api-client
title: API client wrapper
kind: hub
domain: shared
area: shared
status: active
summary: One fetch wrapper adds bearer tokens, FormData/JSON bodies, unwraps envelope and normalizes errors.
aliases: []
implicit: [all features]
exposed_as: named imports from src/services/api.ts
files:
  - src/services/api.ts
  - src/services/types.ts
tests:
  - src/App.test.tsx
  - src/services/api.test.ts
data: []
config: [VITE_API_BASE_URL]
updated: 2026-12-07
---

# API client wrapper

## Summary

Every service call goes through `request` or `requestPage`. The wrapper resolves the base URL, adds
the bearer token from native preferences, unwraps `{success,data,meta}` and throws `ApiError`.
Changing it affects every feature; a mistake here breaks auth, catalog, cart and orders at once.

## Contract

- `API_BASE_URL`: `VITE_API_BASE_URL` or native/web fallback, trailing slash removed.
- `request<T>(path, options)` → `T`; `requestPage<T>(path, options)` → `{items, pagination}`.
- `requestProfileImage()` fetches private image bytes with a bearer header and applies 401 session cleanup.
- Wrapper requests identify the customer app with `X-Cafebara-App: customer`; the existing client header still distinguishes web and native audit sources.
- `options`: `method` (GET default), `body` (object JSON-encoded, or `FormData` passed through), `auth` (default true).
- FormData bodies omit `Content-Type` so the browser sets boundary; JSON bodies set `application/json`.
- `ApiError(status, code, message, errors)`; `firstError(error)` prefers the first field error.
- `forbidden` errors show an access-changed message; other errors keep the server message.
- On 401 with `auth !== false`: remove token, dispatch `cafebara:unauthorized`, then throw.

## Example use

`listProducts` — see `src/services/catalogService.ts`.

## Gotchas

- `auth: false` suppresses both the Authorization header and the 401 cleanup.
- Network failures become `ApiError(0, 'network_error', ...)`; non-JSON responses become `invalid_response`.
- `data === undefined` is treated as an error, so an empty body can never be a valid success.
- Android emulator uses `10.0.2.2`; physical devices need a LAN URL or `127.0.0.1` with USB `adb reverse`. Capacitor intercepts `localhost`.
- List `page` is zero-based; `meta.pagination.current_page` is one-based.
- Prices are decimal strings; `OrderStatus` values come from `src/services/types.ts`; notification `status` is a nullable order-status string.
- Product `image_url` is web-root relative; `assetUrl` resolves it against the API origin. Profile images require `requestProfileImage()`.

## Changelog

- 2026-12-07 (fix, local): app requests lacked customer context -> backend could not apply role guard -> send app header. Test: api.test.ts
- 2026-12-02 (fix, local): USB requests failed -> localhost was intercepted and CORS blocked the client header -> document USB URL and test headers. Test: api.test.ts
- 2026-12-02 (feat, local): cart product type omitted image URLs -> allow nullable image_url in cart responses. Test: Cart
- 2026-12-02 (feat, local): reward payload lacked mobile image/count types -> add optional product_image_url and redeemable_rewards fields. Test: Rewards
- 2026-12-01 (fix, local): mobile photo URL lacked bearer auth -> fetch image bytes with authenticated request. Test: requestProfileImage
- 2026-12-01 (feat, local): profile image upload needed multipart -> request only JSON-encoded bodies -> support FormData pass-through and skip JSON Content-Type. Test: tsc --noEmit
- 2026-11-29 (fix, local): notification status typed as number -> web search sends order-status strings -> shared type now mirrors nullable string contract. Test: notificationService
- 2026-11-29 (feat, local): order tones had no shared map -> status colors lived only in CSS -> added ORDER_TONES to shared types. Test: app.css.test.ts
- 2026-11-28 (fix, local): 403 toast was generic and Product lacked rating/stock -> wrapper kept raw text and type had no fields -> added friendly 403 text and card fields. Test: firstError
- 2026-11-28 (fix, local): product images were blank -> relative paths hit the SPA origin -> assetUrl resolves them against the API. Test: assetUrl
- 2026-11-28 (feat, local): catalog had no highlights call -> added public getHighlights to catalogService. Test: getHighlights

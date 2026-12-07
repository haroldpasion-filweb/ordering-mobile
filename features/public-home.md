---
slug: public-home
title: Public landing page
kind: feature
domain: catalog
area: single Ionic React SPA
status: active
summary: Guest landing shows Cafébara hero, public product cards and sign-in-gated ordering.
aliases: []
entry:
  - screen /
files:
  - src/pages/PublicHome.tsx
  - src/theme/app.css
tests:
  - src/pages/PublicHome.test.tsx
data: [highlights]
config: []
connections:
  - auth-session: CTAs and card actions route guests to /login or /register; signed-in customers reach /products.
  - cart-manage: signed-in cards call addToCart from the shared cart service.
  - menu-highlights: product strips reuse getHighlights() data from the public catalog endpoint.
hubs:
  - hub-app-routing: / is wrapped by PublicShell (drawer menu) before protected routes.
  - hub-ui-components: the guest screen reuses AppHeader and ProductCard with public-route badges disabled.
  - hub-theme: hero and shared highlight classes live in app.css.
updated: 2026-12-07
---

# Public landing page

## Summary

Guests land on a Cafébara-branded hero instead of being sent straight to sign-in. The page shows the
same special and featured product cards as the web home plus ranked most-ordered items. Cards open
public detail; only ordering sends guests to sign-in. Signed-in customers can add cards to the cart.
Public routes use the shared drawer (`PublicShell`) with Home/Menu/Sign in/Create account links.

## Example use

http://localhost:8100/

`npm run test:unit -- src/pages/PublicHome.test.tsx`

## Entry points

| Entry | Handler (Symbol) | Kind / access | Note |
|---|---|---|---|
| screen / | `PublicHome` | public | Declared before the protected catch-all route in `App`. |

## Chain

- entry: `src/App.tsx` renders `PublicHome` on `/`.
- logic: `getHighlights()` returns special and featured products; `useAuth()` gates card actions and CTAs.
- data: `GET /api/products/highlights` with no bearer token; `addToCart` runs only with a bearer token.
- presentation: `AppHeader`, hero lockup, CTAs and shared `ProductCard` highlight strips.
- config: `VITE_API_BASE_URL` selects the API host.

## Flow

1. `AppRoutes` matches `/` before `ProtectedShell`, so guests are not redirected.
2. `PublicHome` reads `useAuth().user` to choose CTAs and the card action label.
3. `useEffect` loads highlights and active categories; signed-in users can refresh highlights with `IonRefresher`.
4. Specials render in one `ProductCard` strip; featured items render in another; best sellers render as ranked links with an image or cup placeholder; empty strips hide.
5. Any card tap opens `/products/:id`, where guests can read the product and reviews.
6. Search and category chips route to `/products` with query parameters; guest card actions route to sign-in, while signed-in adds show count and a View cart toast action.

## Gotchas

- A failed highlight request leaves the hero visible and offers a retry; existing highlights remain visible.
- Public routes sit outside `IonRouterOutlet`, so Ionic view lifecycle hooks do not fire here; this screen fetches through a stable `useEffect` callback and exposes pull-to-refresh only to signed-in users.
- Public pages must not poll cart or notification counts; `AppHeader` skips those on `/`.
- Guest cards open product detail; only the `Sign in` action routes to `/login` with a `from` return path.
- Best sellers are ranked links to detail, not add-to-cart controls.
- Favorites stay on the authenticated menu; public cards omit the optional heart props.
- Product and best-seller images use `assetUrl`, so relative API paths resolve against the API host.

## Tests

`src/pages/PublicHome.test.tsx` covers product navigation, category/search routing, guest sign-in, cart actions and retry after a failed highlight request.

## Changelog

- 2026-12-07 (feat, local): home lacked search/category entry -> menu filters were nested on another screen -> add query-backed shortcuts and keep specials/best sellers. Test: PublicHome
- 2026-12-07 (fix, local): failed highlights disappeared -> errors were hidden -> show retry without hiding the hero. Test: PublicHome
- 2026-12-03 (fix, local): guests could pull to refresh -> home refresher was unconditional -> show it only after sign-in. Test: PublicHome
- 2026-12-03 (feat, local): public highlights could go stale -> one mount-only fetch -> add pull-to-refresh and best-seller images from the highlight payload. Test: PublicHome
- 2026-11-29 (feat, local): guest cards stopped at sign-in and home omitted best sellers -> public audit found missing web parity -> cards open detail and ranked best sellers link to it. Test: PublicHome
- 2026-11-29 (feat, local): public cards were display-only -> web home showcases full product cards -> reuse ProductCard strips and gate Add behind auth. Test: PublicHome
- 2026-11-29 (fix, local): guest smoke saw repeated highlight requests -> `useEffect` had no dep array -> run the public fetch once. Test: PublicHome
- 2026-11-29 (feat, local): guests had no Cafébara landing page -> only Login/Register were public -> added `/` with hero, CTAs and public highlights. Test: PublicHome

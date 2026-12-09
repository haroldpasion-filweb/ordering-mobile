---
slug: hub-app-routing
title: App routing and bottom-tab shell
title: App routing and bottom-tab shell
kind: hub
domain: shared
area: shared
status: active
summary: Route table, auth gate and bottom tab bar in one file; all screen paths declared there.
summary: Route table, auth gate and bottom tab bar in one file; all screen paths declared there.
aliases: []
implicit: [all features]
exposed_as: default App component and route paths in src/App.tsx
files:
  - src/App.tsx
  - src/components/BottomNav.tsx
  - src/components/BottomNav.tsx
  - src/main.tsx
  - package.json
tests:
  - src/App.test.tsx
data: []
config: []
updated: 2026-12-08
updated: 2026-12-08
---

# App routing and bottom-tab shell
# App routing and bottom-tab shell

## Summary

`App.tsx` owns the router, the `Shell` (content + `BottomNav`), protected route group and startup loading state. `main.tsx` mounts
`App.tsx` owns the router, the `Shell` (content + `BottomNav`), protected route group and startup loading state. `main.tsx` mounts
it under `React.StrictMode`. A screen missing from this file is unreachable.

## Contract

- Public: `/` renders `PublicShell > PublicHome`; `/login` and `/register` render auth screens.
- Catalog: `/products` and `/products/:id` use `PublicWhenGuest`; guests get `PublicShell` (tabs: Home/Menu/Contact/Sign in), signed-in users get `ProtectedShell`.
- Catalog: `/products` and `/products/:id` use `PublicWhenGuest`; guests get `PublicShell` (tabs: Home/Menu/Contact/Sign in), signed-in users get `ProtectedShell`.
- Protected: `/cart`, `/checkout`, `/orders`, `/orders/:id`, `/account`, `/account/settings`, `/rewards`, `/favorites`, `/notifications`.
- `/*` renders `ProtectedShell` inside `RequireAuth`, so private count requests start only after authentication.
- `RequireAuth` shows `LoadingState` until `AuthProvider.ready`, then redirects to `/login`.
- `Shell` = `.cafebara-shell` flex column: `#main-content` (flex 1) above `BottomNav`; no `IonMenu`. Public/protected catalog shells render the page directly in `#main-content`; protected catch-all uses `IonRouterOutlet` inside it.
- `BottomNav` tabs (signed in): Menu, Cart, Orders, Saved, Account. Cart/Orders/Saved show count badges; Rewards and Notifications highlight Account and are reached from the header bell/popover. It hides on `/checkout` and `/products/:id`.
- My rewards displays the server's affordable, permission-gated reward count.
- Android npm scripts build and sync Vite assets before Gradle APK builds or Capacitor device deployment.

## Example use

`ProtectedShell` — see `src/App.tsx`.

## Gotchas

- React Router 6 requires `<Routes>` around `<Route>`; direct children of `IonRouterOutlet` throw.
- `IonReactRouter` wraps `BrowserRouter`; `useNavigate`/`useLocation` work inside its tree only. Pass `future={{ v7_startTransition: true, v7_relativeSplatPath: true }}` to silence v7 warnings.
- `AuthProvider` must stay above `AppRoutes` or `useAuth` throws.
- `AuthProvider.ready` prevents a login-screen flicker on reload.
- `React.StrictMode` double-invokes effects in dev; loaders must tolerate two calls.
- `ProtectedShell` renders catalog `view` directly; only catch-all routes use `IonRouterOutlet`. `#main-content` must fill the viewport or Ionic's `menu-content` host swallows taps.
- `IonMenuButton` auto-hides when no matching `menuId` exists, so public screens need no variant.
- `IonMenuToggle` races `routerLink`; links call `menuController.close` directly instead.

## Changelog

- 2026-12-08 (change, bottom-nav): side drawer felt desktop-like -> replaced IonMenu with BottomNav tab bar, header logo + bell, category chips on Menu. Test: App.test.tsx
- 2026-12-07 (fix, local): guest back navigation fetched private counts -> guard ran inside shell -> guard shell before mounting. Test: App.test.tsx
- 2026-12-02 (feat, local): redeemable rewards had no drawer badge -> count was absent -> display the server count. Test: AppHeader
- 2026-12-01 (feat, local): Android builds required manual commands -> add npm scripts for APK builds and device previews. Test: android:build:debug
- 2026-12-01 (fix, local): Android startup crashed -> unused Maps plugin initialized without an API key -> remove it. Test: Android launch
- 2026-12-01 (feat, local): guest public view had no drawer -> added PublicShell sidebar menu for `/`, guest products and detail. Test: tsc --noEmit
- 2026-12-01 (fix, local): React Router emitted v7 future-flag warnings -> IonReactRouter had no future config -> pass v7_startTransition and v7_relativeSplatPath. Test: tsc --noEmit
- 2026-11-30 (fix, local): signed-in catalog sometimes showed a blank shell -> nested outlet delayed page mount -> render the catalog view directly in #main-content. Test: App
- 2026-11-29 (feat, local): drawer had no live cart/unread counts -> links were static -> ProtectedShell badges show primary counts. Test: drawer badge test
- 2026-11-29 (fix, local): drawer stayed open after tapping a link -> IonMenuToggle raced routerLink -> links call menuController.close. Test: menu link tap
- 2026-11-29 (fix, local): sign-in on a public catalog route showed a blank shell -> nested Routes resolved relative to public parent -> render protectedView via splat child. Test: ProtectedShell
- 2026-11-29 (feat, local): guests could not open menu or detail -> routes lived only in ProtectedShell -> PublicWhenGuest renders public catalog screens. Test: ProductDetail
- 2026-11-29 (feat, local): guests landed on sign-in -> only Login/Register were public -> added / PublicHome before ProtectedShell. Test: AppHeader
- 2026-11-28 (refactor, local): settings duplicated profile actions -> drawer exposed it directly -> moved entry into Account → Edit account. Test: App
- 2026-11-28 (refactor, local): drawer labels differed from web -> generic wording -> web-style customer labels. Test: App
- 2026-11-28 (feat, local): navigation crowded profile and tabs -> replaced tab bar with drawer plus header shortcuts. Test: App
- 2026-11-28 (feat, local): account settings had no route -> registered /account/settings inside ProtectedShell. Test: App

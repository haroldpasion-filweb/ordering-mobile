---
slug: hub-app-routing
title: App routing and drawer shell
kind: hub
domain: shared
area: shared
status: active
summary: Route table, auth gate and side drawer live in one file; every screen path is declared there.
aliases: []
implicit: [all features]
exposed_as: default App component and route paths in src/App.tsx
files:
  - src/App.tsx
  - src/main.tsx
tests:
  - src/App.test.tsx
data: []
config: []
updated: 2026-11-29
---

# App routing and tab shell

## Summary

`App.tsx` owns the router, the side drawer, the protected route group and the startup loading state.
`main.tsx` mounts it under `React.StrictMode`. Adding a screen without declaring a path here makes it
unreachable.

## Contract

- Public: `/` renders `PublicHome`; `/login` and `/register` render auth screens.
- Catalog: `/products` and `/products/:id` use `PublicWhenGuest`; guests get `publicView` screens, signed-in users get `ProtectedShell` with `protectedView` rendered through a splat child.
- Protected: `/cart`, `/checkout`, `/orders`, `/orders/:id`, `/account`, `/account/settings`, `/rewards`,
  `/favorites`, `/notifications`.
- `/*` renders `ProtectedShell` inside `RequireAuth`.
- `RequireAuth` shows `LoadingState` until `AuthProvider.ready`, then redirects to `/login`.
- `IonMenu menuId="main"` pairs with `IonRouterOutlet id="main-content"`; drawer links call `menuController.close('main')` on tap.
- Drawer links use customer labels: Browse menu, My cart, Orders, My rewards, Saved favorites, Notifications and Account. Account settings is reached from Account → Edit account.

## Example use

`ProtectedShell` — see `src/App.tsx`.

## Gotchas

- React Router 6 requires `<Routes>` around `<Route>`; direct children of `IonRouterOutlet` throw at render.
- `IonReactRouter` wraps `BrowserRouter`; `useNavigate`/`useLocation` work inside its tree only.
- `AuthProvider` must stay above `AppRoutes` or `useAuth` throws.
- `AuthProvider.ready` prevents a login-screen flicker on reload.
- `React.StrictMode` double-invokes effects in dev; loaders must tolerate two calls.
- `ProtectedShell`'s nested `Routes` are relative to the matched parent route; use the splat `view` path when handing a public catalog route to a signed-in user.
- `IonMenuButton` auto-hides when no matching `menuId` exists, so public screens need no separate header variant.
- `IonMenuToggle` races `routerLink` navigation and can leave the drawer open; drawer links close the menu directly instead of wrapping links in it.

## Changelog

- 2026-11-29 (fix, local): drawer stayed open after tapping a link -> IonMenuToggle raced routerLink navigation -> links call menuController.close directly. Test: closes the drawer when a menu link is tapped
- 2026-11-29 (fix, local): signing in on a public catalog route showed a blank shell -> nested Routes resolved relative to the public parent -> ProtectedShell renders protectedView through a splat child. Test: ProtectedShell
- 2026-11-29 (feat, local): guests could not open menu or detail -> routes lived only in ProtectedShell -> PublicWhenGuest renders public catalog screens. Test: ProductDetail
- 2026-11-29 (feat, local): guests landed on sign-in -> only Login/Register were public -> added `/` PublicHome before ProtectedShell. Test: AppHeader
- 2026-11-28 (refactor, local): settings duplicated profile actions -> drawer exposed it directly -> moved entry into Account → Edit account. Test: App
- 2026-11-28 (refactor, local): drawer labels differed from web -> generic wording -> web-style customer labels. Test: App
- 2026-11-28 (feat, local): navigation was crowded into the profile and tabs -> replaced the tab bar with a drawer plus header shortcuts. Test: App
- 2026-11-28 (feat, local): account settings had no route -> registered /account/settings inside ProtectedTabs. Test: App
- 2026-11-28 (feat, local): customer screens had no routes -> added rewards, favorites and notifications. Test: App
- 2026-11-28 (docs, initial): fixed route table, auth gate and React Router wrapper contract. Test: App

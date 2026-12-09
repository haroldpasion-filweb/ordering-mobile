# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Cafébara customer app: Ionic 9 + React 19 + TypeScript (strict) on Vite 8, wrapped by Capacitor 8 for
Android. It is a thin client for the Yii2 REST API in `../ordering_system` (contract: `docs/API.md`,
canonical copy `../ordering_system/docs/API.md`). The backend owns all business rules; do not duplicate
them here.

Read before editing: `AGENTS.md` (quick rules + mandatory feature-map workflow) and
`docs/CODEBASE_CONVENTIONS.md`.

## Commands

```bash
npm install
npm run dev -- --port 8100          # app at http://localhost:8100 (Playwright expects the default 5173)
npm run lint                        # eslint (0 warnings) + e2e typecheck + prettier --check
npm run lint:fix
npm run test:unit                   # vitest (jsdom), src/**/*.test.{ts,tsx}
npx vitest run src/pages/Cart.test.tsx        # single test file
npx vitest run -t "<test name>"               # single test by name
npm run build                       # tsc + vite build -> dist/
```

The backend must be running: from `../ordering_system`, `php yii serve 0.0.0.0:8080`. The default API
base is `http://localhost:8080/api` on web and `http://10.0.2.2:8080/api` on the Android emulator.
Override it with `VITE_API_BASE_URL`. On Android never use `localhost` as the API host, because
Capacitor serves the app from that hostname. Test login: `seed_customer` / `CafebaraTest123!`.

Android (Windows, JDK 21 pinned in `android/gradle.properties`):

```powershell
npm.cmd run android:build:debug     # APK at android/app/build/outputs/apk/debug/app-debug.apk
npm.cmd run android:preview:debug   # build, install and launch on a connected device
```

After editing `capacitor.config.ts`, run `npx cap sync android`. Never hand-edit
`android/app/src/main/assets/public/` (it is generated).

`e2e/app.spec.ts` is still the Ionic starter spec, so `npm run test:e2e` proves nothing; behaviour is
covered by unit tests plus a manual pass at 360–390 px width.

## Architecture

- **Routing**: all route paths are in `src/App.tsx`. Public routes: `/`, `/login`, `/register`,
  `/products`, `/products/:id`. Everything else is wrapped in `RequireAuth`. Navigate with
  `routerLink`/`useNavigate`, never `window.location`.
- **Network layer**: only `src/services/*` talk to the backend, through `request`/`requestPage` and
  `firstError` in `src/services/api.ts`. One service per domain (`cartService`, `orderService`,
  `notificationService`, ...). Shared response types live in `src/services/types.ts`. Components never
  call `fetch`. `assetUrl` resolves web-root-relative image paths from the API.
- **Auth**: `src/context/AuthContext.tsx` holds the session. The bearer token is stored only through
  `src/services/tokenStorage.ts` (Capacitor Preferences), never in `localStorage` or component state.
- **Screens**: one per `src/pages/<Name>.tsx`, default export typed `: React.JSX.Element`, no barrel
  files. Skeleton: `IonPage` → `AppHeader` → `IonContent`. Loading, error and empty states use
  `StateViews` (no ad-hoc spinners). Shared UI lives in `src/components/` (`AppHeader`, `BottomNav`,
  `ProductCard`, `StatusBadge`, `ScrollableList`). Header badge counts come from `useHeaderCounts`;
  toasts go through `useAppToast`.
- **Data loading**: `/products` and `/products/:id` load in `useEffect`, not Ionic view-enter events,
  because those routes switch between the public and protected shells.
- **State**: React hooks + context only, with no global store library.
- **Theme**: `src/theme/variables.css` (Ionic tokens) and `src/theme/app.css` (`cafebara-*` classes,
  asserted by `app.css.test.ts`).

## Rules that bite

- API prices are strings: format with `Number(value).toFixed(2)` and do no float maths.
- Check that an icon exists in `node_modules/ionicons/icons/index.d.ts` before importing it (camelCase
  named exports).
- `cafebara/` is someone else's embedded repo (the original starter): do not edit, format or delete it.
  The root prettier glob still scans it, so drift there can fail `npm run lint`.

## Feature map (required)

Every code task starts at `features/README.md`. Use it to find the owning `features/<slug>.md` (open at
most 3), then go to the files it lists. After changing behaviour, update that node in the same commit
(Changelog line, `updated:`, accurate `files:`/`entry:`). End the commit or PR description with
`Feature map: updated features/<slug>.md` or `Feature map: n/a — <reason>`. Full rules are in
`AGENTS.md` and `features/_guide.md`.

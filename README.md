# Cafébara mobile

Ionic React + TypeScript app for Cafébara customers. It talks to the same Yii2 backend as the web app
(`../ordering_system`); no business rules or mobile database are duplicated here.

- Agent rules: `AGENTS.md`
- Conventions: `docs/CODEBASE_CONVENTIONS.md`
- Backend setup and seed accounts: `../ordering_system/README.md`
- API contract: `docs/API.md`, canonical copy at `../ordering_system/docs/API.md`
- Feature map: `features/README.md` (index), `features/_guide.md` (format)

## Prerequisites

- Node.js with npm, and the backend running first (see `../ordering_system/README.md`)
- JDK 21, the Android SDK and `JAVA_HOME` for Android CLI builds. The project pins a local JDK path
  in `android/gradle.properties`; update it if your JDK is installed elsewhere.

## Run the app

```bash
npm install
npm run dev -- --port 8100
```

Open <http://localhost:8100>. Without `--port`, Vite uses port 5173; Playwright's config expects 5173.
The API must be reachable at `http://localhost:8080/api`. Start it from the backend root with:

```bash
php yii serve 0.0.0.0:8080  
```
OR
```bash
php yii serve 0.0.0.0:8080 --bypass-lock  
```

Plain `php yii serve` binds IPv6 localhost only, so the Android emulator cannot reach it.

### API base URL

`VITE_API_BASE_URL` overrides the default: `http://localhost:8080/api` on web and
`http://10.0.2.2:8080/api` in the Android emulator. For a physical device, rebuild with the PC's LAN
address, for example:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8080/api npm run build
```

Web-root-relative image paths from the API are resolved against that origin by `assetUrl`.

For a physical phone connected over USB to Laragon's Apache server, use
`VITE_API_BASE_URL=http://127.0.0.1/ordering_system/web/api` in `.env`, then run:

```powershell
adb -d reverse tcp:8080 tcp:8080
npm.cmd run android:preview:debug
```

Re-run `adb reverse` after reconnecting the phone. Do not use `localhost` as the Android API host:
Capacitor serves the app at that hostname and intercepts those requests. USB forwarding and HTTP
are for local development; use HTTPS for deployed servers.

### Routes

Public without a token: `/`, `/login`, `/register`, `/products` and `/products/:id`. Everything else
runs behind `RequireAuth` and uses the bearer token stored by `tokenStorage` in Capacitor Preferences.
Guest Add/Sign in buttons go to `/login` with a `from` state; writes stay auth-gated on the server.

Seeded customers can sign in with `seed_customer` / `CafebaraTest123!` (see the backend README for the
other seeded roles). Product IDs change after `seed/fresh`; enter detail from the catalog instead of
reusing an old `/products/1` bookmark.

## Verify

```bash
npm run lint                # eslint + e2e typecheck + prettier check
npm run test:unit           # vitest, 34 tests
npm run build               # tsc + vite build -> dist/
```

`e2e/app.spec.ts` is still the untouched Ionic starter spec (it asserts "Tab 1 page"), so
`npm run test:e2e` is not a useful proof yet. Screen behaviour is covered by unit tests and a manual
browser pass at 360–390 px.

If the menu or product detail looks blank while browsing, check that the API is reachable: both screens
load through `useEffect`, not Ionic view-enter events, because `/products` and `/products/:id` switch
between public and protected shells. A slow PHP dev server shows only the spinner while its queued
requests finish.

## Android

Run these commands from the mobile project root on Windows:

```powershell
npm.cmd run android:build:debug    # build the debug APK
npm.cmd run android:build:release  # build the release-variant APK
npm.cmd run android:preview:debug  # build, install and launch on a connected device
```

The debug APK is `android/app/build/outputs/apk/debug/app-debug.apk`; the release variant is
`android/app/build/outputs/apk/release/app-release.apk`. The current release variant uses the
**debug signing key** and is not suitable for distribution. Configure a private release signing key
before publishing. Android Studio remains useful for emulators, logs, SDK management and signing.

For live reload, start the Vite server in one terminal and deploy from another:

```powershell
npm.cmd run dev -- --host 0.0.0.0 --port 5173 --strictPort
npm.cmd run android:preview:live -- --host YOUR_PC_LAN_IP
```

The device must reach the PC on port 5173. Allow the LAN origin in the backend's `API_CORS_ORIGINS`
for API access. Stop both commands with Ctrl+C; a live-reload install needs the development server and
is not a standalone APK. Build again without live reload for a standalone app.

All commands use the existing Vite build and Capacitor sync; they do not require the Ionic CLI.
Do not hand-edit `android/app/src/main/assets/public/` — `cap sync` overwrites it.

## About `cafebara/`

`cafebara/` is a separate git repository (the original Ionic starter) embedded in this working tree;
it is not a registered submodule. No app source imports it and no build step uses it, so deleting the
folder only removes that independent checkout — the app, APK and backend keep working. Do not delete it
as part of this project's cleanup: it is someone else's repo. One caveat: the root `npm run lint`
prettier glob also scans its TypeScript files, so formatting drift inside `cafebara/` can fail lint even
though the starter is unused.

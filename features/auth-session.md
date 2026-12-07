---
slug: auth-session
title: Authentication session
kind: feature
domain: auth
status: draft
summary: Login, registration, profile photo, camera capture, account settings and logout manage the bearer session.
aliases: []
entry:
  - screen /login
  - screen /register
  - screen /account/settings
  - event cafebara:unauthorized
files:
  - src/pages/Login.tsx
  - src/pages/Register.tsx
  - src/pages/Account.tsx
  - src/pages/AccountSettings.tsx
  - src/context/AuthContext.tsx
  - src/services/authService.ts
  - src/services/profileImage.ts
  - src/hooks/useProfileImage.ts
tests:
  - src/App.test.tsx
  - src/services/authService.test.ts
data: [cafebara.auth.token]
config: []
connections: []
hubs:
  - hub-api-client: token header, 401 cleanup, FormData and error text all come from request()
  - hub-app-routing: RequireAuth wraps ProtectedTabs and redirects to /login
  - hub-ui-components: auth screens use AppHeader and StateViews; settings uses Ionic list inputs
updated: 2026-12-07
---

# Authentication session

## Summary

Customers sign in or create an account and receive a bearer token. Token survives reloads via native
preferences; protected screens redirect to `/login` when the session is gone. Register and settings can
attach a profile photo via camera, photo library or file picker; settings edits profile, password and deactivation.

## Example use

```bash
# http://localhost:5173/register -> add photo/camera -> submit -> http://localhost:5173/products
npm run test:unit -- src/App.test.tsx
```

Backend equivalents: `POST /api/register` (multipart `imageFile`), `POST /api/login`, `GET /api/profile`,
`POST|PATCH /api/profile` (multipart `imageFile`), `POST /api/profile/change-password`,
`POST /api/profile/deactivate`, `POST /api/logout`.

## Entry points

| Entry | Handler | Kind / access | Note |
|---|---|---|---|
| `/login` | `Login` | screen, public | Redirects to `location.state.from` or `/products` when `user` already set |
| `/register` | `Register` | screen, public | Same redirect; posts `RegisterPayload` |
| `/account/settings` | `AccountSettings` | screen, bearer | Profile, password and deactivation forms |
| `cafebara:unauthorized` | `AuthProvider` listener | event | Fired by `request()` on 401; clears `user` |
| `-> hub-app-routing` | `RequireAuth` | inherited | Gate for every other screen |

## Chain

- Entry: `Login`, `Register`, `Account` in `src/pages/`.
- Logic: `useAuth` → `signIn`, `signUp`, `signOut`, `updateProfile`, `clearSession`; `authService`; `tokenStorage`; `pickProfileImage`.
- Data: `cafebara.auth.token` in Capacitor Preferences; `UserProfile` (incl. `image_url`) from `/profile`; multipart `imageFile` on register/profile.
- Presentation: `AppHeader`, `cafebara-auth-brand` logo panel, `IonActionSheet` image picker, `IonItem`/`IonInput` fields, `useIonToast` for errors.
- Config: `VITE_API_BASE_URL` via `hub-api-client`; `@capacitor/camera` + `@ionic/pwa-elements`.

## Flow

1. `Login.submit` validates non-empty username/password, sets `busy`.
2. `useAuth.signIn` calls `authService.login`; the backend requires a customer account, then the app stores the token and fetches the profile.
3. `AuthProvider` stores `UserProfile`; `Login` navigates to `location.state.from` for a safe internal path, otherwise `/products`.
4. On reload, `AuthProvider` effect calls `getToken` then `authService.profile`.
5. Failed profile clears token; `ready` becomes true either way.
6. `Register`/`AccountSettings` may pick a photo: `pickProfileImage` uses Capacitor Camera on native/web when available, else file input; preview uses object URL.
7. `Register.submit` sends multipart FormData via `useAuth.signUp` including optional `imageFile`; same token path.
8. `Account.logout` calls `useAuth.signOut` → `authService.logout`, then removes token and user.
9. `request()` removes the token and emits `cafebara:unauthorized` on any 401; listener clears user.
10. `AccountSettings.saveProfile` posts multipart profile update; `useProfileImage` fetches the token owner's image bytes and revokes object URLs on changes or unmount.
11. `savePassword` calls `authService.changePassword`, then `clearSession` and redirects to `/login`.
12. `confirmDeactivate` confirms with `IonAlert`, calls `deactivateAccount`, clears local state and redirects.

## Gotchas

- `expires_in` is advisory only; no client-side expiry timer exists.
- The backend rejects staff/admin customer-app login and returns 401 for existing ineligible sessions; the header is not a shared-API security boundary.
- `signOut` clears local state even when the revoke call fails (try/finally).
- Register/profile image upload uses multipart FormData; `request()` must not set JSON Content-Type for FormData.
- `pickProfileImage` falls back to file input when Camera plugin/web capture is unavailable or cancelled; image is optional.
- `ready` gates `RequireAuth`; rendering protected screens before it causes a login flicker.
- `from` must start with a single `/`; external or protocol-relative paths fall back to `/products`.
- The unauthorized event listener is removed on unmount; it is registered inside `AuthProvider`.
- Password change and deactivation revoke every backend token; the screen clears local state immediately.
- `IonInputPasswordToggle` handles show/hide inside `IonInput`; no password state is duplicated in React.

## Tests

`src/services/authService.test.ts` checks the profile, password and deactivation paths and payloads.
`App.test.tsx` covers the shell and protected-history redirect after session loss; token persistence and 401 cleanup still lack a test.

## Changelog

- 2026-12-07 (fix, local): staff could use customer app -> login had no role guard -> backend checks app login and sessions. Test: api.test.ts
- 2026-12-07 (fix, local): profile QA expected obsolete PATCH JSON -> profile uses POST multipart -> assert actual fields. Test: authService.test.ts
- 2026-12-07 (fix, local): logout back navigation fetched private data -> guard was inside the shell -> guard before mounting. Test: App.test.tsx
- 2026-12-02 (fix, local): auth inputs had nested outlines -> use directly labeled themed fields. Test: build
- 2026-12-01 (fix, local): profile photos failed -> browser URL needs a session -> fetch owner image with bearer token. Test: requestProfileImage
- 2026-12-01 (feat, local): register/profile had no photo -> added multipart image upload, Capacitor Camera/photo/file picker and profile image preview. Test: tsc --noEmit
- 2026-11-30 (fix, local): auth field labels were narrower or lowercase -> keys were used verbatim -> show Username or email, Full Name and Confirm password. Test: Login
- 2026-11-29 (feat, local): settings and auth screens had no back affordance -> header only opened the drawer -> back buttons point to /account or /. Test: AppHeader
- 2026-11-29 (feat, local): sign-in from a guest product lost the return target -> Login always used /products -> honor safe internal location.state.from paths. Test: Login
- 2026-11-28 (refactor, local): account settings was a global drawer entry -> profile had no visible edit action -> Account now navigates to /account/settings through Edit account. Test: Account
- 2026-11-28 (feat, local): passwords were masked with no reveal control -> slotted Ionic password toggles into login, register and settings fields. Test: Login
- 2026-11-28 (feat, local): account had no self-service screens -> added profile, password and deactivation forms plus session cleanup. Test: authService.test.ts
- 2026-11-28 (refactor, local): auth forms lacked the web brand identity -> added logo panel and separated form card. Test: Login
- 2026-11-28 (docs, initial): captured auth flow and 401 event contract. Test: AuthProvider

---
slug: auth-session
title: Authentication session
kind: feature
domain: auth
status: draft
summary: Login, registration, sign-in return paths, password visibility, account settings and logout manage the bearer session.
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
tests:
  - src/App.test.tsx
  - src/services/authService.test.ts
data: [cafebara.auth.token]
config: []
connections: []
hubs:
  - hub-api-client: token header, 401 cleanup and error text all come from request()
  - hub-app-routing: RequireAuth wraps ProtectedTabs and redirects to /login
  - hub-ui-components: auth screens use AppHeader and StateViews; settings uses Ionic list inputs
updated: 2026-11-30
---

# Authentication session

## Summary

Customers sign in or create an account and receive a bearer token. Token survives reloads via native
preferences; protected screens redirect to `/login` when the session is gone. Settings screen edits the
profile, changes the password and deactivates the account.

## Example use

```bash
# http://localhost:5173/register -> submit -> http://localhost:5173/products
npm run test:unit -- src/App.test.tsx
```

Backend equivalents: `POST /api/register`, `POST /api/login`, `GET /api/profile`, `PATCH /api/profile`,
`POST /api/profile/change-password`, `POST /api/profile/deactivate`, `POST /api/logout`.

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
- Logic: `useAuth` → `signIn`, `signUp`, `signOut`, `updateProfile`, `clearSession`; `authService`; `tokenStorage`.
- Data: `cafebara.auth.token` in Capacitor Preferences; `UserProfile` from `GET`/`PATCH /profile`.
- Presentation: `AppHeader`, `cafebara-auth-brand` logo panel, `IonItem`/`IonInput` fields, `useIonToast` for errors.
- Config: `VITE_API_BASE_URL` via `hub-api-client`.

## Flow

1. `Login.submit` validates non-empty username/password, sets `busy`.
2. `useAuth.signIn` calls `authService.login`, then `setToken` and `authService.profile`.
3. `AuthProvider` stores `UserProfile`; `Login` navigates to `location.state.from` for a safe internal path, otherwise `/products`.
4. On reload, `AuthProvider` effect calls `getToken` then `authService.profile`.
5. Failed profile clears token; `ready` becomes true either way.
6. `Register.submit` sends camelCase fields via `useAuth.signUp`; same token path.
7. `Account.logout` calls `useAuth.signOut` → `authService.logout`, then removes token and user.
8. `request()` removes the token and emits `cafebara:unauthorized` on any 401; listener clears user.
9. `AccountSettings.saveProfile` calls `updateProfile`, then replaces `user` with the saved profile.
10. `savePassword` calls `authService.changePassword`, then `clearSession` and redirects to `/login`.
11. `confirmDeactivate` confirms with `IonAlert`, calls `deactivateAccount`, clears local state and redirects.

## Gotchas

- `expires_in` is advisory only; no client-side expiry timer exists.
- `signOut` clears local state even when the revoke call fails (try/finally).
- `RegisterPayload` uses camelCase field names; backend form rules expect exactly those names.
- `ready` gates `RequireAuth`; rendering protected screens before it causes a login flicker.
- `from` must start with a single `/`; external or protocol-relative paths fall back to `/products`.
- The unauthorized event listener is removed on unmount; it is registered inside `AuthProvider`.
- Password change and deactivation revoke every backend token; the screen clears local state immediately.
- `IonInputPasswordToggle` handles show/hide inside `IonInput`; no password state is duplicated in React.

## Tests

`src/services/authService.test.ts` checks the profile, password and deactivation paths and payloads.
`App.test.tsx` only proves the shell renders; token persistence and 401 cleanup still lack a test.

## Changelog

- 2026-11-30 (fix, local): auth field labels were narrower or lowercase -> keys were used verbatim -> show Username or email, Full Name and Confirm password. Test: Login
- 2026-11-29 (feat, local): settings and auth screens had no back affordance -> header only opened the drawer -> back buttons point to /account or /. Test: AppHeader
- 2026-11-29 (feat, local): sign-in from a guest product lost the return target -> Login always used /products -> honor safe internal location.state.from paths. Test: Login
- 2026-11-28 (refactor, local): account settings was a global drawer entry -> profile had no visible edit action -> Account now navigates to /account/settings through Edit account. Test: Account
- 2026-11-28 (feat, local): passwords were masked with no reveal control -> slotted Ionic password toggles into login, register and settings fields. Test: Login
- 2026-11-28 (feat, local): account had no self-service screens -> added profile, password and deactivation forms plus session cleanup. Test: authService.test.ts
- 2026-11-28 (refactor, local): auth forms lacked the web brand identity -> added logo panel and separated form card. Test: Login
- 2026-11-28 (docs, initial): captured auth flow and 401 event contract. Test: AuthProvider

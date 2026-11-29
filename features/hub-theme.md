---
slug: hub-theme
title: Cafébara theme tokens
kind: hub
domain: shared
area: shared
status: active
summary: Ionic tokens, brand logo, Android icons and cafebara-* classes mirror the web look.
aliases: []
implicit: [all features]
exposed_as: CSS custom properties and cafebara-* classes from src/theme/
files:
  - src/theme/variables.css
  - src/theme/app.css
  - src/services/themeService.ts
  - src/services/themeService.test.ts
  - index.html
  - public/manifest.json
  - public/Cafebara_logo.png
  - public/Cafebara_logo-320.png
  - public/Cafebara_logo-512.png
  - public/favicon.png
  - android/app/src/main/res/
tests:
  - src/App.test.tsx
  - src/theme/app.css.test.ts
data: []
config: []
updated: 2026-11-29
---

# Cafébara theme tokens

## Summary

`variables.css` overrides Ionic colors with web Cafébara tokens; `app.css` holds `cafebara-*` layout.
Token changes update the whole app, including Android WebView.

## Contract

- Palette: brown `#89431c`, cream `#f8e6cb`, tertiary `#c88b4a`, bg `#fbf8f4`, text `#2f211a`.
- Extra tokens: `--cafebara-surface`, `-surface-raised`, `-border`, `-muted`.
- Dark: `#160d09` / `#21130d` / `#f8eee4`, class `ion-palette-dark` set by `themeService`.
- Theme choice: Preferences `cafebara.app.theme`; unset = system.
- Brand: `public/Cafebara_logo.png`; screens use `-320`, manifest `-512`, plus favicon.
- Drawer brand logo is a 42×42 `ion-img` host; the header logo stays 30px.
- `index.html`, `manifest.json` carry Cafébara title/favicon/theme color.
- Android launcher/splash PNGs use logo on cream; `values-v31/styles.xml` matches Android 12+.
- Shared `cafebara-*` classes cover toolbar/auth/cards/filters/meta/settings/states/qty/total/timeline.
- Three-dot ping: `cafebara-more-button[data-unread]`; quick badges: Ionic primary/danger.
- Shared rows wrap, children get `min-width:0`, and long text uses `overflow-wrap:anywhere`.
- Toolbar/filter breakpoints at 380px and 340px; `ion-text` becomes block inside rows.

## Example use

`cafebara-product-card` — see `src/theme/app.css`.

## Gotchas

- Update RGB + hex tokens together; translucent styles break otherwise.
- `dark.class.css` imported, not system; only `themeService` applies dark class.
- Regenerate `-320`, `-512`, favicon, launcher and splash from master logo.
- Auth/hero panels keep white text on brown gradient; no light background.
- `drawable-v24/ic_launcher_foreground.xml` stale; launcher uses PNG foreground.
- `androidScheme: 'http'` affects WebView URL, not color tokens.
- Keep layout classes in `app.css`, not component files.
- `IonImg` renders its image in shadow DOM; size the `ion-img` host, not a descendant `img`.
- Ionic `ion-text` is inline by default; rows need `display:block` before `min-width:0` takes effect.

## Changelog

- 2026-11-29 (fix, local): drawer logo rendered at full 320px because `img` selector could not cross `IonImg` shadow DOM -> sized the `ion-img` host to 42×42. Test: app.css.test.ts
- 2026-11-28 (fix, local): status badges and long names overflowed narrow rows -> non-wrapping flex and inline ion-text -> added wrap guards and breakpoints. Test: app.css.test.ts
- 2026-11-28 (feat, local): header counts absent -> added unread ping and badges. Test: AppHeader.test.tsx
- 2026-11-28 (feat, local): OS-only dark mode -> class palette plus persisted header toggle. Test: themeService
- 2026-11-28 (feat, local): filters/cards/settings unstyled -> added shared classes. Test: app.css
- 2026-11-28 (feat, local): highlights unstyled -> added highlight/rank classes. Test: app.css
- 2026-11-28 (feat, local): dashboard/rewards/inbox unstyled -> added panel/progress/card classes. Test: app.css
- 2026-11-28 (refactor, local): default Ionic chrome -> branded lists/cards/states/tabs and Android assets. Test: app.css
- 2026-11-28 (refactor, local): generic mobile colors -> synced web tokens, logo and auth panels. Test: AppHeader
- 2026-11-28 (docs, initial): captured palette, dark query and class prefix. Test: app.css

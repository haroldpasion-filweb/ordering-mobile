---
slug: hub-theme
title: Cafébara theme tokens
kind: hub
domain: shared
area: shared
status: active
summary: Ionic tokens, logo, Android icons and cafebara-* classes mirror web.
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
updated: 2026-12-09
---

# Cafébara theme tokens

## Summary

`variables.css` overrides Ionic colors with web Cafébara tokens; `app.css` holds `cafebara-*` layout.
Token changes reach the whole app, including Android WebView.

## Contract

- Palette: brown `#89431c`, cream `#f8e6cb`, tertiary `#c88b4a`, bg `#fbf8f4`, text `#2f211a`.
- Extras: `--cafebara-surface/-raised/-border/-muted`.
- Dark: `#160d09`/`#21130d`/`#f8eee4` via `ion-palette-dark`; key `cafebara.app.theme`.
- Brand: master `Cafebara_logo.png`; screens use `-320`, manifest `-512`, plus favicon.
- Drawer logo 56×56 `ion-img` host, header 30px; HTML/manifest carry title and theme color.
- Drawer content adds Ionic safe-area insets to its normal padding so system bars do not cover it.
- `cafebara-*` covers toolbar, auth, welcome, cards, orders; badges inline-flex with 4px gap.
- Menu count uses `cafebara-more-count-badge`; individual links use `cafebara-count-badge`.
- Quick-nav popover clamps to viewport; account and loyalty text wraps.
- `--kb-*` tokens mirror the web order-status meanings (pending yellow, confirmed blue, processing orange, pickup cyan, completed green, cancelled red); light/dark pairs stay together.
- Rows wrap; children get `min-width:0`, long text `overflow-wrap:anywhere`.
- Breakpoints 380/340px; `ion-text` becomes block in rows.
- Public home widens and places the mascot beside the hero copy on larger screens; narrow layouts remain stacked.
- The guest menu uses a branded hero and a two-column product grid on larger screens.

## Example use

`cafebara-product-card` — see `src/theme/app.css`.

## Gotchas

- Update RGB and hex tokens together; translucent styles break otherwise.
- `dark.class.css` is imported; only `themeService` applies the dark class.
- Regenerate `-320`, `-512`, favicon, launcher and splash from the master logo.
- Auth/hero panels keep white text on brown gradient; no light background.
- `drawable-v24/ic_launcher_foreground.xml` is stale; launcher uses the PNG foreground.
- `androidScheme: 'http'` affects WebView URL, not color tokens.
- Keep layout classes in `app.css`, not component files.
- `#main-content.menu-content` needs `position:absolute; inset:0`; a plain host leaves IonPage at zero height and blocks taps.
- Size `ion-img` host (shadow DOM); make `ion-text` block before `min-width:0`.

## Changelog

- 2026-12-09 (fix, local): button corners and shadows differed by screen -> radius set per container, Ionic 4px default elsewhere -> one global `ion-button` rule (12px, no shadow, 600); chips stay pill, steppers round; Sign out no longer danger. Test: manual 375px pass
- 2026-12-07 (fix, local): mobile status tones diverged from requested order meanings -> processing/ready reused primary/green -> align semantic tokens and compact menu grids. Test: app.css.test.ts
- 2026-12-07 (fix, local): guest pages diverged from web -> narrow, plain layouts -> align hero and menu grid. Test: PublicHome, Products
- 2026-12-02 (fix, local): welcome card and auth inputs wasted space -> align card content and theme inputs. Test: app.css.test.ts
- 2026-12-02 (feat, local): cart thumbnails needed matching dimensions -> share favorite image styling. Test: Cart
- 2026-12-02 (fix, local): nested list edges trapped page scrolling -> overscroll was contained -> allow scroll chaining and style reward images. Test: ScrollableList
- 2026-12-02 (fix, local): detail controls and order summary crowded on mobile -> wrapping and spacing gaps -> align controls and use theme surfaces. Test: app.css.test.ts
- 2026-12-01 (fix, local): status bar covered drawer logo -> drawer padding ignored safe areas -> include top and bottom insets. Test: app.css.test.ts
- 2026-12-01 (fix, local): quick menu and review fields used native colors -> apply surface tokens and stack narrow review selectors. Test: app.css.test.ts
- 2026-11-30 (fix, local): quick nav scrolled sideways -> fixed min-width -> clamp to viewport and wrap text. Test: app.css.test.ts
- 2026-11-29 (feat, local): pings and order cards missed web -> danger ping and untoned cards -> primary pings, status tones and badge styles. Test: app.css.test.ts
- 2026-11-29 (feat, local): web panels missing -> added welcome/order classes, removed timeline CSS. Test: app.css.test.ts
- 2026-11-29 (fix, local): small drawer logo and hidden badge icons -> sized 56px host with inline icons. Test: app.css.test.ts
- 2026-11-29 (feat, local): web badge/stock wording differed -> added category, rating and stock classes. Test: app.css.test.ts
- 2026-11-29 (refactor, local): public cards duplicated catalog styling -> compact strip had its own CSS -> landing reuses highlight strips. Test: PublicHome
- 2026-11-29 (feat, local): guests had no branded landing look -> added public hero, CTA strip and highlight cards. Test: PublicHome
- 2026-11-29 (fix, local): drawer logo rendered at 320px -> selector missed IonImg shadow DOM -> sized ion-img host. Test: app.css.test.ts
- 2026-11-28 (fix, local): badges and long names overflowed rows -> non-wrapping flex and inline ion-text -> added wrap guards. Test: app.css.test.ts

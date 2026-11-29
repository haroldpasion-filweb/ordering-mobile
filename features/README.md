# Feature Map — Cafébara mobile (index)

Connections only. Each row is `features/<slug>.md`. Read this file first, then open ONLY the feature
file(s) for your task (at most 3), then the source files they list. `links` = features this one
depends on or feeds; the reason for each link, entry points, flow, tests and gotchas live in the file.
- Who links TO a feature:    grep -l "^  - <slug>:" features/*.md
- Which feature owns a path: grep -l "<path>" features/*.md
- Changing a feature? Follow AGENTS.md § Feature map. Format and caps: features/_guide.md.

## auth
| slug | summary | links |
|---|---|---|
| auth-session | Login, registration, sign-in return paths, password visibility, account settings and logout manage the bearer session. | |

## catalog
| slug | summary | links |
|---|---|---|
| catalog-browse | Menu filters and pages products; cards show badges, rating and stock; detail adds quantity and reviews. | cart-manage, favorites-manage, reviews-rate |
| menu-highlights | Menu shows today's specials, featured items and ranked best sellers below the full list. | catalog-browse, hub-best-sellers |
| public-home | Guest landing shows Cafébara hero, public product cards and sign-in-gated ordering. | auth-session, cart-manage, menu-highlights |

## cart
| slug | summary | links |
|---|---|---|
| cart-manage | Cart screen loads server-side lines and changes quantities through the REST cart service. | catalog-browse, checkout |

## orders
| slug | summary | links |
|---|---|---|
| checkout | Review cart, place an order from explicit items, clear the cart and open the new order. | cart-manage, order-tracking |
| order-tracking | Order list and detail show server status with a timeline, pull refresh and timed polling. | checkout |

## account
| slug | summary | links |
|---|---|---|
| customer-dashboard | Account screen shows spend, favorites and loyalty KPIs; the drawer owns service navigation. | auth-session, loyalty-rewards, favorites-manage |
| favorites-manage | Favorites screen and product heart let customers save products and remove saved ones. | catalog-browse, customer-dashboard |
| loyalty-rewards | Rewards screen shows tier progress and points, redeems treats and lists the loyalty ledger. | customer-dashboard, order-tracking |
| notifications-inbox | Inbox lists notifications with unread count, mark-read, delete and deep links to mobile screens. | customer-dashboard, catalog-browse |
| reviews-rate | Product detail shows ratings to guests and lets customers review completed orders. | catalog-browse, order-tracking |

## shared (hubs)
| slug | file | contract |
|---|---|---|
| hub-api-client | features/hub-api-client.md | One fetch wrapper adds bearer tokens, unwraps the success envelope and normalizes errors. |
| hub-app-routing | features/hub-app-routing.md | Route table, auth gate and side drawer live in one file; every screen path is declared there. |
| hub-theme | features/hub-theme.md | Ionic tokens, theme toggle, brand logo, Android icons and cafebara-* classes mirror the web look. |
| hub-ui-components | features/hub-ui-components.md | Shared header, rating stars, state views, product card and status badge give every screen one visual contract. |

## Aliases

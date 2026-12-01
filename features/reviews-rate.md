---
slug: reviews-rate
title: Product reviews
kind: feature
domain: account
status: active
summary: Product detail shows ratings to guests and lets customers review completed orders.
aliases: []
entry:
  - screen /products/:id
files:
  - src/pages/ProductDetail.tsx
  - src/services/reviewService.ts
tests:
  - src/pages/ProductDetail.test.tsx
  - src/services/reviewService.test.ts
data: [product_reviews]
config: []
connections:
  - catalog-browse: parent screen owns src/pages/ProductDetail.tsx; this feature owns its review section.
  - order-tracking: only completed orders containing the product make a review eligible.
hubs:
  - hub-api-client: review calls use request.
  - hub-ui-components: review form reuses Ionic inputs and StateViews conventions.
updated: 2026-12-01
---

# Product reviews

## Summary

Product detail renders the rating summary and recent reviews for guests and customers alike. A review
form is shown only when a signed-in customer has an eligible completed order for that product.

## Example use

http://localhost:8100/products/33

`npm run test:unit -- src/services/reviewService.test.ts`

## Entry points

| Entry | Handler (Symbol) | Kind / access | Note |
|---|---|---|---|
| screen /products/:id | `ProductDetail` review section | public read, bearer form | Shared with catalog-browse. |

## Chain

- entry: `src/App.tsx` renders `ProductDetail`; this feature adds its review section.
- logic: `getReviews`, `createReview`.
- data: `GET /api/reviews?product_id=` (public), `POST /api/reviews` (bearer).
- presentation: `RatingStars`, review list with customer/order labels and bearer-only order picker.
- config: none beyond the API base URL.

## Flow

1. `ProductDetail` calls `getReviews(product.id, false)` for guests and `getReviews(product.id)` for signed-in customers.
2. `RatingStars` renders the summary; each review shows the customer name, stars, text, date and order number.
3. If `eligible_orders` is non-empty for a signed-in customer, the form shows the web copy and offers those completed orders in a picker.
4. `createReview` posts `{product_id, order_id, rating, review}`.
5. A success toast is shown and `getReviews` reloads the section.

## Gotchas

- `order_id` must come from the backend's `eligible_orders`; typing one manually is not allowed.
- Rating is an integer from 1 to 5; review text is 1 to 1000 characters.
- A duplicate review for the same order and product returns `400`.
- Guest review reads have `eligible_orders: []`; never show the review form to guests.
- `customer_name` and `order_number` are display labels from the API, not editable inputs.

## Tests

`src/services/reviewService.test.ts` asserts the query string, auth flag and create payload;
`ProductDetail.test.tsx` proves guests see reviews without the form and that signed-in detail loads
without a view-enter event.

## Changelog

- 2026-12-01 (fix, local): order label was squeezed on phones -> label and number shared a row -> stack select labels and use theme surface. Test: ProductDetail
- 2026-11-30 (fix, local): review form copy and limit differed from web -> generic labels and no maxlength -> align headings, singular star label, placeholder and 1000-char limit. Test: ProductDetail
- 2026-11-29 (fix, local): leaving a product fired reviews?product_id=NaN -> Ionic kept detail mounted with no route id -> detail skips invalid ids and dedupes StrictMode loads. Test: ProductDetail
- 2026-11-29 (fix, local): reviews never appeared after returning to a product -> detail remounted without a view-enter event -> review reads load in useEffect with the product. Test: ProductDetail
- 2026-11-29 (refactor, local): guest detail header had no return path -> shared header had no back prop -> ProductDetail passes /products. Test: ProductDetail
- 2026-11-29 (feat, local): guests could not read web-visible reviews -> endpoint required a bearer token -> public reads hide the form and expose customer/order labels. Test: ProductDetail
- 2026-11-28 (feat, local): mobile had no ratings or review flow -> added summary, list and form. Test: getReviews

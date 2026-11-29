import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const css = readFileSync('src/theme/app.css', 'utf8');

test('responsive guards wrap long rows, badges and narrow toolbars', () => {
  expect(css).toMatch(/\.cafebara-menu-brand ion-img\s*\{[^}]*display:\s*block[^}]*width:\s*56px/s);
  expect(css).toMatch(/\.cafebara-menu-brand span\s*\{[^}]*min-width:\s*0/s);
  expect(css).not.toMatch(/\.cafebara-menu-brand img\s*\{/);
  expect(css).toMatch(/\.cafebara-order-row[^{]*\{[^}]*flex-wrap:\s*wrap/s);
  expect(css).toMatch(/\.cafebara-order-row ion-badge[^{]*\{[^}]*white-space:\s*normal/s);
  expect(css).toMatch(/\.cafebara-checkout-line\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s);
  expect(css).toMatch(/\.cafebara-order-row ion-text[^{]*\{[^}]*display:\s*block/s);
  expect(css).toMatch(/@media \(max-width:\s*380px\)/);
  expect(css).toMatch(/ion-content ion-label[^{]*\{[^}]*overflow-wrap:\s*anywhere/s);
});

test('product cards and detail mirror web badge, rating and stock states', () => {
  expect(css).toMatch(/\.cafebara-product-category\s*\{/);
  expect(css).toMatch(/\.cafebara-stock-badge\s*\{/);
  expect(css).toMatch(/\.cafebara-rating\s*\{/);
  expect(css).toMatch(/\.cafebara-rating-empty\s*\{/);
  expect(css).toMatch(/\.cafebara-review-stars\s*\{/);
  expect(css).toMatch(/\.cafebara-product-badges ion-badge\s*\{[^}]*display:\s*inline-flex[^}]*gap:\s*4px/s);
  expect(css).toMatch(/\.cafebara-product-badges ion-icon\s*\{/);
});

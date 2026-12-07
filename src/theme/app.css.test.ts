import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const css = readFileSync('src/theme/app.css', 'utf8');
const variables = readFileSync('src/theme/variables.css', 'utf8');

test('responsive guards wrap long rows, badges and narrow toolbars', () => {
  expect(css).toMatch(/\.cafebara-menu-brand img\s*\{[^}]*display:\s*block[^}]*width:\s*56px/s);
  expect(css).toMatch(/\.cafebara-menu-brand span\s*\{[^}]*min-width:\s*0/s);
  expect(css).toMatch(/\.cafebara-order-row[^{]*\{[^}]*flex-wrap:\s*wrap/s);
  expect(css).toMatch(/\.cafebara-order-row ion-badge[^{]*\{[^}]*white-space:\s*normal/s);
  expect(css).toMatch(/\.cafebara-checkout-line\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s);
  expect(css).toMatch(/\.cafebara-order-row ion-text[^{]*\{[^}]*display:\s*block/s);
  expect(css).toMatch(/#main-content\.menu-content\s*\{[^}]*position:\s*absolute/s);
  expect(css).toMatch(/@media \(max-width:\s*380px\)/);
  expect(css).toMatch(/ion-content ion-label[^{]*\{[^}]*overflow-wrap:\s*anywhere/s);
});

test('drawer keeps its content clear of system bars', () => {
  expect(css).toMatch(
    /\.cafebara-menu-content\s*\{[^}]*--padding-top:\s*calc\(var\(--ion-padding,\s*16px\)\s*\+\s*var\(--ion-safe-area-top,\s*0px\)\)/s,
  );
  expect(css).toMatch(
    /\.cafebara-menu-content\s*\{[^}]*--padding-bottom:\s*calc\(var\(--ion-padding,\s*16px\)\s*\+\s*var\(--ion-safe-area-bottom,\s*0px\)\)/s,
  );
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

test('customer dashboard and order screens mirror web mobile panels', () => {
  expect(css).toMatch(/\.cafebara-welcome-card\s*\{[^}]*linear-gradient\(120deg/s);
  expect(css).toMatch(/\.cafebara-welcome-role\s*\{/);
  expect(css).toMatch(/\.cafebara-filter-chips\s*\{/);
  expect(css).toMatch(/\.cafebara-order-summary\s*\{[^}]*grid-template-columns:\s*repeat\(2/s);
  expect(css).toMatch(/\.cafebara-order-panel h2\s*\{/);
  expect(css).toMatch(/\.cafebara-order-history\s*\{/);
  expect(css).not.toMatch(/\.cafebara-timeline/);
});

test('three-dot menu and header pings mirror the web account menu', () => {
  expect(css).toMatch(/\.cafebara-more-count-badge\s*\{[^}]*position:\s*absolute/s);
  expect(css).toMatch(/\.cafebara-loyalty-snapshot\s*\{/);
  expect(css).toMatch(/\.cafebara-quick-nav-signout\s*\{/);
  expect(css).toMatch(/\.cafebara-quick-nav-content\s*\{[^}]*max-width:\s*calc\(100vw - 2rem\)/s);
  expect(css).toMatch(/\.cafebara-quick-nav-account strong\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  expect(css).toMatch(/\.cafebara-loyalty-snapshot\s*>\s*div\s*\{[^}]*flex-wrap:\s*wrap/s);
  expect(css).toMatch(/\.cafebara-quick-nav\s*\{[^}]*background:\s*transparent/s);
  expect(css).toMatch(/\.cafebara-quick-nav ion-item\s*\{[^}]*--background:\s*var\(--cafebara-surface\)/s);
  expect(css).toMatch(
    /ion-popover\.cafebara-quick-nav-popover::part\(content\)\s*\{[^}]*max-width:\s*calc\(100vw - 2rem\)/s,
  );
});

test('product detail keeps review fields themed and constrains only the quantity input', () => {
  expect(css).toMatch(/\.cafebara-review-form ion-item\s*\{[^}]*--background:\s*var\(--cafebara-surface\)/s);
  expect(css).toMatch(/\.cafebara-add-quantity ion-input\s*\{[^}]*max-width:\s*140px/s);
  expect(css).not.toMatch(/\.cafebara-add-quantity\s*\{[^}]*max-width/s);
});

test('inbox mirrors web filters and mark-all control', () => {
  expect(css).toMatch(/\.cafebara-notification-filters\s*\{/);
  expect(css).toMatch(/\.cafebara-notification-list ion-item\.is-unread\s*\{/);
});

test('product listings use a compact two-column grid with a narrow-screen fallback', () => {
  expect(css).toMatch(/\.cafebara-product-list\s*\{[^}]*grid-template-columns:\s*repeat\(2/s);
  expect(css).toMatch(/@media \(max-width: 359px\)[^{]*\{[^}]*\.cafebara-product-list/s);
  expect(css).toMatch(/\.cafebara-home-search\s*\{/);
  expect(css).toMatch(/\.cafebara-home-categories\s+h2\s*\{/);
});

test('nested lists allow the page to scroll at their edges', () => {
  expect(css).toMatch(/\.cafebara-scrollable-list\s*\{[^}]*overscroll-behavior-y:\s*auto/s);
});

test('customer orders use the shared semantic status tones and compact product grid', () => {
  expect(variables).toMatch(/--kb-pending:\s*#a56a00/);
  expect(variables).toMatch(/--kb-confirmed-tint:\s*#e5f0fa/);
  expect(css).toMatch(/\.cafebara-order-list ion-card\[data-tone\][^{]*\{[^}]*--kb-pending/s);
  expect(css).toMatch(/data-tone='confirmed'[^}]*--kb-info/s);
  expect(css).toMatch(/data-tone='processing'[^}]*--kb-amber/s);
  expect(css).toMatch(/data-tone='ready'[^}]*--kb-ready/s);
  expect(css).toMatch(/data-tone='completed'[^}]*--kb-success/s);
  expect(css).toMatch(/data-tone='cancelled'[^}]*--kb-danger/s);
  expect(css).toMatch(/\.cafebara-status-badge\[data-tone='ready'\][^{]*\{[^}]*--color:\s*var\(--kb-ready\)/s);
  expect(css).toMatch(/\.cafebara-product-list\s*\{[^}]*grid-template-columns:\s*repeat\(2/s);
});

import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';

import AppHeader from './AppHeader';

vi.mock('../services/themeService', () => ({
  getEffectiveTheme: vi.fn().mockResolvedValue('light'),
  setTheme: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../services/cartService', () => ({
  getCart: vi.fn().mockResolvedValue({ lines: [], total: '0.00', count: 4 }),
}));
vi.mock('../services/notificationService', () => ({
  unreadCount: vi.fn().mockResolvedValue(3),
}));
vi.mock('../services/loyaltyService', () => ({
  getLoyalty: vi.fn().mockResolvedValue({
    current: 42,
    lifetimeEarned: 80,
    lifetimeRedeemed: 38,
    tier: 'bronze',
    tier_label: 'Bronze',
  }),
}));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'tester', full_name: 'Test Customer', email: '', status: 1 },
    signOut: vi.fn(),
  }),
}));

test('shows primary cart and unread pings on the three-dot button', async () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );

  const more = baseElement.querySelector('.cafebara-more-button');
  await waitFor(() => {
    expect(more).toHaveAttribute('data-cart', '4');
    expect(more).toHaveAttribute('data-unread', '3');
  });
});

test('hides quick nav when a public screen passes the route flag', () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products/7']}>
      <AppHeader title="Product details" publicRoute />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('.cafebara-more-button')).toBeNull();
  expect(baseElement.querySelector('.cafebara-quick-nav')).toBeNull();
});

test('shows a back button and drops the brand lockup when backHref is set', () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products/7']}>
      <AppHeader title="Product details" backHref="/products" />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('.cafebara-back-button')).toHaveAttribute('default-href', '/products');
  expect(baseElement.querySelector('.cafebara-brand-copy')).toBeNull();
});

test('hides quick nav and count badges on the public landing route', () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/']}>
      <AppHeader title="Cafébara" />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('.cafebara-more-button')).toBeNull();
  expect(baseElement.querySelector('.cafebara-quick-nav')).toBeNull();
});

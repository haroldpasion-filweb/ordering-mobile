import { fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';

import { ApiError } from '../services/api';
import { getCart } from '../services/cartService';
import { getCustomerSummary } from '../services/customerService';
import { getLoyalty } from '../services/loyaltyService';
import { unreadCount } from '../services/notificationService';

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
vi.mock('../services/customerService', () => ({
  getCustomerSummary: vi.fn().mockResolvedValue({ favorite_count: 0, active_order_count: 1 }),
}));
vi.mock('../services/loyaltyService', () => ({
  getLoyalty: vi.fn().mockResolvedValue({
    current: 42,
    lifetimeEarned: 80,
    lifetimeRedeemed: 38,
    tier: 'bronze',
    tier_label: 'Bronze',
    redeemable_rewards: 2,
  }),
}));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'tester', full_name: 'Test Customer', email: '', status: 1 },
    signOut: vi.fn(),
  }),
}));

test('shows the combined cart, order, rewards and notification count', async () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );

  await waitFor(() => expect(baseElement.querySelector('.cafebara-more-count-badge')?.textContent).toBe('10'));
  fireEvent(window, new CustomEvent('cafebara:cartchange', { detail: { count: 2 } }));
  await waitFor(() => expect(baseElement.querySelector('.cafebara-more-count-badge')?.textContent).toBe('8'));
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

test('includes affordable rewards in the account menu total', async () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );
  await waitFor(() => expect(container.querySelector('.cafebara-more-count-badge')?.textContent).toBe('10'));
});

test('shows reward count even when another header request is pending', async () => {
  vi.mocked(getCustomerSummary).mockReturnValueOnce(new Promise(() => {}));
  const { container } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );
  await waitFor(() => expect(container.querySelector('.cafebara-more-count-badge')?.textContent).toBe('9'));
});

test('removes a stale reward badge when loyalty access is revoked', async () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );
  await waitFor(() => expect(container.querySelector('.cafebara-more-count-badge')?.textContent).toBe('10'));
  vi.mocked(getLoyalty).mockRejectedValueOnce(new ApiError(403, 'forbidden', 'Forbidden'));
  fireEvent(window, new Event('cafebara:rewardschange'));
  await waitFor(() => expect(container.querySelector('.cafebara-more-count-badge')?.textContent).toBe('8'));
});

test('refreshes the total after notifications change', async () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );
  await waitFor(() => expect(container.querySelector('.cafebara-more-count-badge')?.textContent).toBe('10'));
  vi.mocked(unreadCount).mockResolvedValueOnce(1);
  fireEvent(window, new Event('cafebara:notificationschange'));
  await waitFor(() => expect(container.querySelector('.cafebara-more-count-badge')?.textContent).toBe('8'));
});

test('hides an empty total and caps large totals', async () => {
  vi.mocked(getCustomerSummary).mockClear();
  vi.mocked(getCart).mockResolvedValueOnce({ lines: [], total: '0', count: 0 });
  vi.mocked(unreadCount).mockResolvedValueOnce(0);
  vi.mocked(getCustomerSummary).mockResolvedValueOnce({
    order_count: 0,
    active_order_count: 0,
    total_spent: '0',
    favorite_count: 0,
    favorite_product: null,
  });
  vi.mocked(getLoyalty).mockResolvedValueOnce({
    current: 0,
    lifetimeEarned: 0,
    lifetimeRedeemed: 0,
    tier: 'bronze',
    tier_label: 'Bronze',
    redeemable_rewards: 0,
  });
  const { container } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );
  await waitFor(() => expect(getCustomerSummary).toHaveBeenCalled());
  expect(container.querySelector('.cafebara-more-count-badge')).toBeNull();
  fireEvent(window, new CustomEvent('cafebara:cartchange', { detail: { count: 101 } }));
  await waitFor(() => expect(container.querySelector('.cafebara-more-count-badge')?.textContent).toBe('99+'));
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

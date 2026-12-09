import { fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';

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
  listNotifications: vi.fn().mockResolvedValue({ notifications: [] }),
}));
vi.mock('../services/customerService', () => ({
  getCustomerSummary: vi.fn().mockResolvedValue({ favorite_count: 0, active_order_count: 1 }),
}));
vi.mock('../services/loyaltyService', () => ({
  getLoyalty: vi.fn().mockResolvedValue(null),
}));

const bell = (root: ParentNode) => root.querySelector('.cafebara-bell-badge');

test('bell shows the unread notification count and refreshes it', async () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );

  await waitFor(() => expect(bell(container)?.textContent).toBe('3'));
  vi.mocked(unreadCount).mockResolvedValueOnce(1);
  fireEvent(window, new Event('cafebara:notificationschange'));
  await waitFor(() => expect(bell(container)?.textContent).toBe('1'));
});

test('caps large unread counts', async () => {
  vi.mocked(unreadCount).mockResolvedValueOnce(120);
  const { container } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );
  await waitFor(() => expect(bell(container)?.textContent).toBe('99+'));
});

test('has no side-menu button and no duplicate tab links', () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );
  expect(baseElement.querySelector('ion-menu-button')).toBeNull();
  expect(baseElement.querySelector('.cafebara-more-button')).toBeNull();
  expect(baseElement.querySelector('.cafebara-quick-nav')).toBeNull();
});

test('shows a back button instead of the logo when backHref is set', () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products/7']}>
      <AppHeader title="Product details" backHref="/products" />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('.cafebara-back-button')).toHaveAttribute('default-href', '/products');
  expect(baseElement.querySelector('.cafebara-toolbar-logo')).toBeNull();
});

test('hides the bell on public routes', () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products/7']}>
      <AppHeader title="Product details" publicRoute />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('.cafebara-bell-button')).toBeNull();
});

import { fireEvent, render, waitFor } from '@testing-library/react';
import React from 'react';
import type { ReactNode } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';

import App from './App';

const state = vi.hoisted(() => ({
  closeMenu: vi.fn(),
  user: { id: 1 } as { id: number } | null,
  getLoyalty: vi.fn().mockResolvedValue(null),
}));

vi.mock('@ionic/core/components', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    menuController: { ...((actual.menuController as object) ?? {}), close: state.closeMenu },
  };
});

vi.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => ({
    user: state.user,
    ready: true,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useIonToast: () => [vi.fn(), vi.fn()] };
});

vi.mock('./services/activityService', () => ({ reportScreen: vi.fn(), resetScreenReport: vi.fn() }));
vi.mock('./services/cartService', () => ({
  addToCart: vi.fn(),
  getCart: vi.fn().mockResolvedValue({ lines: [], total: '0.00', count: 2 }),
  removeCartItem: vi.fn(),
  updateCartItem: vi.fn(),
}));

vi.mock('./services/notificationService', () => ({
  unreadCount: vi.fn().mockResolvedValue(3),
}));
vi.mock('./services/loyaltyService', () => ({
  getLoyalty: state.getLoyalty,
}));

vi.mock('./services/themeService', () => ({
  applyTheme: vi.fn(),
  getEffectiveTheme: vi.fn().mockResolvedValue('light'),
  getTheme: vi.fn().mockResolvedValue('light'),
  setTheme: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  state.closeMenu.mockReset();
  state.getLoyalty.mockClear();
  state.user = { id: 1 };
  window.history.pushState({}, '', '/');
});

test('logout and returning to protected history do not fetch private counts', async () => {
  window.history.pushState({}, '', '/account');
  const { rerender } = render(<App />);
  await waitFor(() => expect(state.getLoyalty).toHaveBeenCalled());

  state.getLoyalty.mockClear();
  state.user = null;
  rerender(<App />);
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
  expect(state.getLoyalty).not.toHaveBeenCalled();

  window.history.pushState({}, '', '/rewards');
  fireEvent.popState(window);
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
  expect(state.getLoyalty).not.toHaveBeenCalled();
});

test('renders without crashing', () => {
  const { baseElement } = render(<App />);
  expect(baseElement).toBeDefined();
});

test('closes the drawer when a menu link is tapped', () => {
  window.history.pushState({}, '', '/cart');
  const { baseElement } = render(<App />);

  const link = [...baseElement.querySelectorAll('ion-menu ion-item')].find((item) =>
    item.textContent?.includes('My cart'),
  );
  expect(link).toBeDefined();
  fireEvent.click(link as Element);

  expect(state.closeMenu).toHaveBeenCalledWith('main');
});

test('signed-in catalog renders the page directly without a nested outlet', () => {
  window.history.pushState({}, '', '/products');
  const { baseElement } = render(<App />);

  expect(baseElement.querySelector('#main-content .cafebara-intro')).not.toBeNull();
  expect(baseElement.querySelector('#main-content ion-router-outlet')).toBeNull();
});

test('drawer shows primary cart and unread badges', async () => {
  window.history.pushState({}, '', '/products');
  const { baseElement } = render(<App />);

  const cartLink = [...baseElement.querySelectorAll('ion-menu ion-item')].find((item) =>
    item.textContent?.includes('My cart'),
  );
  const notificationLink = [...baseElement.querySelectorAll('ion-menu ion-item')].find((item) =>
    item.textContent?.includes('Notifications'),
  );
  await waitFor(() => {
    expect(cartLink?.querySelector('ion-badge')).toHaveClass('cafebara-count-badge');
    expect(notificationLink?.querySelector('ion-badge')).toHaveClass('cafebara-count-badge');
  });
});

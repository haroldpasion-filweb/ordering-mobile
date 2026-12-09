import { fireEvent, render, waitFor } from '@testing-library/react';
import React from 'react';
import type { ReactNode } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';

import App from './App';

const state = vi.hoisted(() => ({
  user: { id: 1 } as { id: number } | null,
  getLoyalty: vi.fn().mockResolvedValue(null),
}));

vi.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useOptionalAuth: () => ({ user: state.user }),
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

test('bottom navigation replaces the side drawer and navigates between tabs', async () => {
  window.history.pushState({}, '', '/products');
  const { baseElement } = render(<App />);

  expect(baseElement.querySelector('ion-menu')).toBeNull();
  const nav = baseElement.querySelector('nav.cafebara-bottom-nav');
  expect(nav).not.toBeNull();
  const tabs = [...(nav as Element).querySelectorAll('button.cafebara-tab')];
  expect(tabs.map((tab) => tab.querySelector('.cafebara-tab-label')?.textContent)).toEqual([
    'Menu',
    'Cart',
    'Orders',
    'Saved',
    'Account',
  ]);
  expect(tabs[0]).toHaveAttribute('aria-current', 'page');

  fireEvent.click(tabs[4] as Element);
  await waitFor(() => expect(window.location.pathname).toBe('/account'));
});

test('signed-in catalog renders the page directly without a nested outlet', () => {
  window.history.pushState({}, '', '/products');
  const { baseElement } = render(<App />);

  expect(baseElement.querySelector('#main-content .cafebara-hero')).not.toBeNull();
  expect(baseElement.querySelector('#main-content ion-router-outlet')).toBeNull();
});

test('tab bar shows the cart badge', async () => {
  window.history.pushState({}, '', '/products');
  const { baseElement } = render(<App />);

  await waitFor(() => {
    expect(baseElement.querySelector('.cafebara-tab-badge')?.textContent).toBe('2');
  });
});

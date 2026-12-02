import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { getCart, updateCartItem } from '../services/cartService';

import Cart from './Cart';

const state = vi.hoisted(() => ({ enter: null as (() => void) | null }));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useIonToast: () => [vi.fn()],
    useIonViewWillEnter: (callback: () => void) => {
      state.enter = callback;
    },
  };
});
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useNavigate: () => vi.fn() };
});
vi.mock('../components/AppHeader', () => ({ default: () => null }));
vi.mock('../services/cartService', () => ({ getCart: vi.fn(), updateCartItem: vi.fn(), removeCartItem: vi.fn() }));

test('shows cart product images and keeps them after a quantity update', async () => {
  const summary = {
    lines: [
      { product: { id: 1, name: 'Latte', price: '95', image_url: '/images/latte.png' }, quantity: 1, subtotal: '95' },
      { product: { id: 2, name: 'Tea', price: '75', image_url: null }, quantity: 1, subtotal: '75' },
    ],
    count: 2,
    total: '170',
  };
  vi.mocked(getCart).mockResolvedValue(summary);
  vi.mocked(updateCartItem).mockResolvedValue({
    ...summary,
    lines: [{ ...summary.lines[0], quantity: 2, subtotal: '190' }, summary.lines[1]],
    count: 3,
    total: '265',
  });
  const { container } = render(<Cart />);
  await act(async () => {
    state.enter?.();
  });

  const image = container.querySelector<HTMLImageElement>('.cafebara-cart-image');
  expect(image?.src).toContain('/images/latte.png');
  expect(container.querySelectorAll('.cafebara-cart-image')).toHaveLength(1);
  expect(container.querySelectorAll('ion-item ion-icon[slot="start"]')).toHaveLength(1);

  const addButton = container.querySelector('ion-item .cafebara-qty ion-button:nth-of-type(2)');
  expect(addButton).not.toBeNull();
  fireEvent.click(addButton!);
  await waitFor(() => expect(updateCartItem).toHaveBeenCalledWith(1, 2));
  await waitFor(() => expect(container.textContent).toContain('₱190.00'));
  expect(container.querySelector<HTMLImageElement>('.cafebara-cart-image')?.src).toContain('/images/latte.png');
});

import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { getCart } from '../services/cartService';
import { placeOrder } from '../services/orderService';

import Checkout from './Checkout';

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
vi.mock('../services/cartService', () => ({ clearCart: vi.fn(), getCart: vi.fn() }));
vi.mock('../services/orderService', () => ({ placeOrder: vi.fn() }));

test('a retry after a failed request reuses the checkout token; a new visit gets a new one', async () => {
  vi.mocked(getCart).mockResolvedValue({
    lines: [{ product: { id: 1, name: 'Latte', price: '95', image_url: null }, quantity: 1, subtotal: '95' }],
    count: 1,
    total: '95',
  } as Awaited<ReturnType<typeof getCart>>);
  vi.mocked(placeOrder)
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValue({ id: 7, order_number: 'CB-7' } as Awaited<ReturnType<typeof placeOrder>>);
  const { findByText } = render(<Checkout />);
  await act(async () => {
    state.enter?.();
  });

  fireEvent.click(await findByText('Place order'));
  await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(1));
  fireEvent.click(await findByText('Place order'));
  await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(2));
  const [first, retry] = vi.mocked(placeOrder).mock.calls.map((call) => call[1]);
  expect(first).toMatch(/^[0-9a-f-]{36}$/);
  expect(retry).toBe(first);

  await act(async () => {
    state.enter?.();
  });
  fireEvent.click(await findByText('Place order'));
  await waitFor(() => expect(placeOrder).toHaveBeenCalledTimes(3));
  expect(vi.mocked(placeOrder).mock.calls[2][1]).not.toBe(first);
});

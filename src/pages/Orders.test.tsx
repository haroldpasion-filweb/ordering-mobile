import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';

import { listOrders } from '../services/orderService';

import Orders from './Orders';

const state = vi.hoisted(() => ({
  enter: null as (() => void) | null,
  navigate: vi.fn(),
}));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useIonViewWillEnter: (callback: () => void) => {
      state.enter = callback;
    },
  };
});

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useNavigate: () => state.navigate };
});

vi.mock('../components/AppHeader', () => ({ default: () => null }));
vi.mock('../services/notificationService', () => ({ unreadCount: vi.fn().mockResolvedValue(0) }));
vi.mock('../services/orderService', () => ({ listOrders: vi.fn() }));

beforeEach(() => {
  vi.mocked(listOrders).mockReset();
  vi.mocked(listOrders).mockResolvedValue({ orders: [] });
});

test('status chips reload orders from the API instead of filtering the first page', async () => {
  const { baseElement } = render(<Orders />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(listOrders).toHaveBeenCalled());

  const active = [...baseElement.querySelectorAll('ion-button')].find((button) => button.textContent === 'Active');
  fireEvent.click(active!);

  await waitFor(() => expect(listOrders).toHaveBeenLastCalledWith({ status: 'active' }));
});

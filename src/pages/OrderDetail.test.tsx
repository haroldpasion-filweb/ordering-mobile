import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';

import { cancelOrder, getOrder } from '../services/orderService';
import type { Order } from '../services/types';

import OrderDetail from './OrderDetail';

const state = vi.hoisted(() => ({
  presentToast: vi.fn(),
  presentAlert: vi.fn(),
  enter: null as (() => void) | null,
}));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useIonToast: () => [state.presentToast, state.presentToast],
    useIonAlert: () => [state.presentAlert, state.presentAlert],
    useIonViewWillEnter: (callback: () => void) => {
      state.enter = callback;
    },
  };
});

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useParams: () => ({ id: '9' }) };
});

vi.mock('../services/orderService', () => ({
  getOrder: vi.fn(),
  cancelOrder: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    signOut: vi.fn(),
  }),
}));

vi.mock('../services/cartService', () => ({
  getCart: vi.fn().mockResolvedValue({ lines: [], total: '0.00', count: 0 }),
}));

vi.mock('../services/notificationService', () => ({
  unreadCount: vi.fn().mockResolvedValue(0),
}));

vi.mock('../services/loyaltyService', () => ({
  getLoyalty: vi.fn().mockResolvedValue(null),
}));

vi.mock('../services/themeService', () => ({
  getEffectiveTheme: vi.fn().mockResolvedValue('light'),
  setTheme: vi.fn().mockResolvedValue(undefined),
}));

function orderFixture(overrides: Partial<Order> = {}): Order {
  const now = Math.floor(Date.now() / 1000);
  return {
    id: 9,
    order_number: 'ORD-9',
    status: 'confirmed',
    total_amount: '180.00',
    created_at: now - 3600,
    updated_at: now - 600,
    confirmed_at: now - 1200,
    processing_at: now - 600,
    ready_at: null,
    completed_at: null,
    items: [
      {
        id: 1,
        product_id: 4,
        product_name: 'Café Latte',
        quantity: 2,
        unit_price: '90.00',
        subtotal: '180.00',
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  state.presentToast.mockReset();
  state.presentAlert.mockReset();
  state.enter = null;
  vi.mocked(getOrder).mockReset();
  vi.mocked(cancelOrder).mockReset();
  vi.mocked(getOrder).mockResolvedValue(orderFixture());
});

test('renders customer order detail panels instead of a kitchen timeline', async () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/orders/9']}>
      <OrderDetail />
    </MemoryRouter>,
  );
  await act(async () => {
    state.enter?.();
  });

  await waitFor(() => expect(baseElement.textContent).toContain('ORD-9'));
  expect(baseElement.textContent).toContain('Order details');
  expect(baseElement.textContent).toContain('Waiting time');
  expect(baseElement.textContent).toContain('40m');
  expect(baseElement.textContent).toContain('Preparation time');
  expect(baseElement.textContent).toContain('10m');
  expect(baseElement.textContent).toContain('Waiting 15+ min');
  expect(baseElement.textContent).toContain('Items in this order');
  expect(baseElement.textContent).toContain('Café Latte');
  expect(baseElement.textContent).toContain('Status history');
  expect(baseElement.textContent).toContain('This is an order summary.');
  expect(baseElement.textContent).not.toContain('Loading order…');
});

test('cancels a pending order and shows confirmation', async () => {
  vi.mocked(getOrder).mockResolvedValue(
    orderFixture({
      status: 'pending',
      confirmed_at: null,
      processing_at: null,
      updated_at: Math.floor(Date.now() / 1000),
    }),
  );
  vi.mocked(cancelOrder).mockResolvedValue(
    orderFixture({ status: 'cancelled', confirmed_at: null, processing_at: null }),
  );

  const { baseElement } = render(
    <MemoryRouter initialEntries={['/orders/9']}>
      <OrderDetail />
    </MemoryRouter>,
  );
  await act(async () => {
    state.enter?.();
  });

  await waitFor(() => expect(baseElement.textContent).toContain('Cancel order'));
  const cancelButton = [...baseElement.querySelectorAll('ion-button')].find((button) =>
    button.textContent?.includes('Cancel order'),
  );
  expect(cancelButton).toBeDefined();
  state.presentAlert.mockImplementation(async (options: { buttons: { role?: string; handler?: () => void }[] }) => {
    options.buttons.find((button) => button.role === 'destructive')?.handler?.();
  });
  fireEvent.click(cancelButton as Element);

  await waitFor(() => expect(state.presentAlert).toHaveBeenCalled());
  await waitFor(() => expect(cancelOrder).toHaveBeenCalledWith(9));
  expect(state.presentToast).toHaveBeenCalledWith(
    expect.objectContaining({
      message: 'Order cancelled.',
      duration: 2000,
      color: 'success',
    }),
  );
});

import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';

import { getLoyalty, listRewards, listTransactions, redeemReward } from '../services/loyaltyService';

import Rewards from './Rewards';

const state = vi.hoisted(() => ({
  navigate: vi.fn(),
  enter: null as (() => void) | null,
  presentToast: vi.fn(),
  presentAlert: vi.fn(),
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
  return { ...actual, useNavigate: () => state.navigate };
});
vi.mock('../components/AppHeader', () => ({ default: () => null }));
vi.mock('../services/loyaltyService', () => ({
  getLoyalty: vi.fn().mockResolvedValue({
    current: 20,
    lifetimeEarned: 80,
    lifetimeRedeemed: 10,
    tier: 'bronze',
    tier_label: 'Bronze',
  }),
  listRewards: vi.fn().mockResolvedValue({
    rewards: [
      {
        id: 1,
        name: 'Free latte',
        description: null,
        point_cost: 10,
        product_id: 4,
        product_name: 'Café Latte',
        product_image_url: '/images/latte.png',
      },
      { id: 2, name: 'Free pastry', description: null, point_cost: 50, product_id: 8, product_name: null },
    ],
  }),
  listTransactions: vi.fn().mockResolvedValue({ transactions: [] }),
  redeemReward: vi.fn(),
  tierProgress: vi.fn(() => ({ percent: 50, nextTier: 'Silver', remaining: 20 })),
}));

beforeEach(() => {
  state.presentAlert.mockReset();
  vi.mocked(redeemReward).mockReset();
  vi.mocked(redeemReward).mockResolvedValue({
    id: 1,
    order_id: null,
    points: -10,
    transaction_type: 'redeem',
    remarks: null,
    created_at: 0,
    typeLabel: 'Redeemed',
    order_number: 'ORD-1',
  });
});

test('rewards show remaining points and confirm before redeeming', async () => {
  const { baseElement } = render(<Rewards />);
  await act(async () => {
    state.enter?.();
  });

  await waitFor(() => expect(baseElement.textContent).toContain('Need 30 more points'));
  fireEvent.click(baseElement.querySelector('.cafebara-reward-open')!);
  expect(state.navigate).toHaveBeenCalledWith('/products/4');
  expect(baseElement.textContent).toContain('Menu treat: Café Latte');
  expect(baseElement.querySelector('.cafebara-reward-image')?.getAttribute('src')).toContain('/images/latte.png');

  state.presentAlert.mockImplementation(async (options: { buttons: { handler?: () => void }[] }) => {
    options.buttons.find((button) => button.handler)?.handler?.();
  });
  const redeem = [...baseElement.querySelectorAll('ion-button')].find((button) => button.textContent === 'Redeem');
  fireEvent.click(redeem!);

  await waitFor(() => expect(state.presentAlert).toHaveBeenCalled());
  await waitFor(() => expect(redeemReward).toHaveBeenCalledWith(1));
});

test('loads later points history pages', async () => {
  const transaction = (id: number) => ({
    id,
    order_id: null,
    points: 2,
    transaction_type: 'earned',
    remarks: `Entry ${id}`,
    created_at: 1,
    typeLabel: 'Earned',
  });
  vi.mocked(listTransactions).mockReset();
  vi.mocked(listTransactions)
    .mockResolvedValueOnce({
      transactions: [transaction(1)],
      pagination: { total: 2, page_count: 2, current_page: 1, per_page: 1 },
    })
    .mockResolvedValueOnce({
      transactions: [transaction(2)],
      pagination: { total: 2, page_count: 2, current_page: 2, per_page: 1 },
    });
  const { container } = render(<Rewards />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(container.textContent).toContain('Load more'));
  const button = [...container.querySelectorAll('ion-button')].find((item) => item.textContent === 'Load more');
  fireEvent.click(button!);
  await waitFor(() => expect(container.textContent).toContain('Entry 2'));
  expect(container.textContent).toContain('Entry 1');
  expect(listTransactions).toHaveBeenLastCalledWith(1);
});

test('show less collapses points history without losing loaded rows', async () => {
  vi.mocked(listTransactions).mockResolvedValue({
    transactions: Array.from({ length: 6 }, (_, index) => ({
      id: index + 1,
      order_id: null,
      points: 2,
      transaction_type: 'earned',
      remarks: `Entry ${index + 1}`,
      created_at: 1,
      typeLabel: 'Earned',
    })),
  });
  const { container } = render(<Rewards />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(container.textContent).toContain('Entry 6'));
  const button = [...container.querySelectorAll('ion-button')].find((item) => item.textContent === 'Show less');
  fireEvent.click(button!);
  expect(container.textContent).not.toContain('Entry 6');
  fireEvent.click(button!);
  expect(container.textContent).toContain('Entry 6');
});

test('visible rewards refresh their balance and content', async () => {
  vi.mocked(listTransactions).mockResolvedValue({ transactions: [] });
  const { container, unmount } = render(<Rewards />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(container.textContent).toContain('20 available'));
  vi.mocked(getLoyalty).mockResolvedValueOnce({
    current: 60,
    lifetimeEarned: 80,
    lifetimeRedeemed: 10,
    tier: 'bronze',
    tier_label: 'Bronze',
  });
  vi.mocked(listRewards).mockResolvedValueOnce({
    rewards: [{ id: 3, name: 'Fresh treat', description: null, point_cost: 50, product_id: 1, product_name: 'Coffee' }],
  });
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await waitFor(() => expect(container.textContent).toContain('Fresh treat'));
  expect(container.textContent).toContain('60 available');
  unmount();
});

test('loads rewards beyond the first page', async () => {
  vi.mocked(listTransactions).mockResolvedValue({ transactions: [] });
  vi.mocked(listRewards)
    .mockResolvedValueOnce({
      rewards: [{ id: 1, name: 'Latte', description: null, point_cost: 10, product_id: 1, product_name: 'Latte' }],
      pagination: { total: 2, page_count: 2, current_page: 1, per_page: 1 },
    })
    .mockResolvedValueOnce({
      rewards: [{ id: 2, name: 'Tea', description: null, point_cost: 10, product_id: 2, product_name: 'Tea' }],
      pagination: { total: 2, page_count: 2, current_page: 2, per_page: 1 },
    });
  const { container } = render(<Rewards />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(container.textContent).toContain('Load more rewards'));
  const button = [...container.querySelectorAll('ion-button')].find((item) => item.textContent === 'Load more rewards');
  fireEvent.click(button!);
  await waitFor(() => expect(container.textContent).toContain('Tea'));
  expect(container.textContent).toContain('Latte');
  expect(listRewards).toHaveBeenLastCalledWith(1);
});

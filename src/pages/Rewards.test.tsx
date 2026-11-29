import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';

import { redeemReward } from '../services/loyaltyService';

import Rewards from './Rewards';

const state = vi.hoisted(() => ({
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
      { id: 1, name: 'Free latte', description: null, point_cost: 10, product_id: 4, product_name: 'Café Latte' },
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
  expect(baseElement.textContent).toContain('Menu treat: Café Latte');

  state.presentAlert.mockImplementation(async (options: { buttons: { handler?: () => void }[] }) => {
    options.buttons.find((button) => button.handler)?.handler?.();
  });
  const redeem = [...baseElement.querySelectorAll('ion-button')].find((button) => button.textContent === 'Redeem');
  fireEvent.click(redeem!);

  await waitFor(() => expect(state.presentAlert).toHaveBeenCalled());
  await waitFor(() => expect(redeemReward).toHaveBeenCalledWith(1));
});

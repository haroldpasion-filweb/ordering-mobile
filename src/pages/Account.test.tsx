import { act, render, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import Account from './Account';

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
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { full_name: 'Demo Customer' }, signOut: vi.fn() }),
}));
vi.mock('../hooks/useProfileImage', () => ({ useProfileImage: () => ({ src: 'blob:photo', error: null }) }));
vi.mock('../services/customerService', () => ({
  getCustomerSummary: vi.fn().mockResolvedValue({ total_spent: '0', favorite_count: 0, favorite_product: null }),
}));
vi.mock('../services/loyaltyService', () => ({
  getLoyalty: vi.fn().mockResolvedValue({ current: 0, lifetimeEarned: 0, tier_label: 'Bronze' }),
  tierProgress: vi.fn().mockReturnValue({ percent: 0, remaining: 100, nextTier: 'Silver' }),
}));

test('welcome card shows the photo and the account links replace the duplicate nav buttons', async () => {
  const { container } = render(<Account />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(container.textContent).toContain('Welcome, Demo Customer!'));
  expect(container.querySelector('.cafebara-welcome-header .cafebara-profile-image')).toHaveAttribute(
    'src',
    'blob:photo',
  );
  const actions = container.querySelector('.cafebara-account-links');
  expect(container.querySelector('.cafebara-welcome-actions')).toBeNull();
  expect(actions?.textContent).toContain('My rewards');
  expect(actions?.textContent).toContain('Edit account');
});

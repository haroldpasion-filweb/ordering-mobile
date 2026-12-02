import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { listFavorites, removeFavorite } from '../services/favoriteService';

import Favorites from './Favorites';

const state = vi.hoisted(() => ({ enter: null as (() => void) | null, toast: vi.fn(), navigate: vi.fn() }));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useIonToast: () => [state.toast],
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
vi.mock('../services/favoriteService', () => ({ listFavorites: vi.fn(), removeFavorite: vi.fn() }));

test.each(['ion-item ion-button[color="danger"]', 'ion-item-option'])(
  'delete using %s removes a saved product without opening its detail',
  async (selector) => {
    vi.clearAllMocks();
    vi.mocked(listFavorites).mockResolvedValue({
      favorites: [{ id: 1, product_id: 7, product: { id: 7, name: 'Latte', price: '95', image_url: null } }],
    });
    vi.mocked(removeFavorite).mockResolvedValue({ product_id: 7, removed: true });
    const { container } = render(<Favorites />);
    await act(async () => {
      state.enter?.();
    });

    await waitFor(() => expect(container.querySelector('ion-item ion-button[color="danger"]')).not.toBeNull());
    expect(container.querySelector('ion-item-option')).not.toBeNull();
    const button = container.querySelector(selector);
    fireEvent.click(button!);
    await waitFor(() => expect(removeFavorite).toHaveBeenCalledWith(7));
    expect(state.navigate).not.toHaveBeenCalled();
    expect(state.toast).toHaveBeenCalledWith(
      expect.objectContaining({ position: 'bottom', message: 'Latte removed from favorites.' }),
    );
  },
);

test('loads subsequent favorites pages', async () => {
  const first = { id: 1, product_id: 7, product: { id: 7, name: 'Latte', price: '95', image_url: null } };
  const second = { id: 2, product_id: 8, product: { id: 8, name: 'Tea', price: '75', image_url: null } };
  vi.mocked(listFavorites).mockReset();
  vi.mocked(listFavorites)
    .mockResolvedValueOnce({
      favorites: [first],
      pagination: { total: 2, page_count: 2, current_page: 1, per_page: 1 },
    })
    .mockResolvedValueOnce({
      favorites: [second],
      pagination: { total: 2, page_count: 2, current_page: 2, per_page: 1 },
    });
  const { container } = render(<Favorites />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(container.textContent).toContain('Load more'));
  const button = [...container.querySelectorAll('ion-button')].find((item) => item.textContent === 'Load more');
  fireEvent.click(button!);
  await waitFor(() => expect(container.textContent).toContain('Tea'));
  expect(container.textContent).toContain('Latte');
  expect(listFavorites).toHaveBeenLastCalledWith(1);
});

test('show less collapses saved products without losing loaded rows', async () => {
  vi.mocked(listFavorites).mockResolvedValue({
    favorites: Array.from({ length: 6 }, (_, index) => ({
      id: index + 1,
      product_id: index + 1,
      product: { id: index + 1, name: `Product ${index + 1}`, price: '1', image_url: null },
    })),
  });
  const { container } = render(<Favorites />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(container.textContent).toContain('Product 6'));
  const button = [...container.querySelectorAll('ion-button')].find((item) => item.textContent === 'Show less');
  fireEvent.click(button!);
  expect(container.textContent).not.toContain('Product 6');
  fireEvent.click(button!);
  expect(container.textContent).toContain('Product 6');
});

import { fireEvent, render, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, test, vi } from 'vitest';

import { listProducts } from '../services/catalogService';

import Products from './Products';

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useIonToast: () => [vi.fn()],
    IonInput: ({
      label,
      value,
      onIonInput,
    }: {
      label: string;
      value: string;
      onIonInput: (event: { detail: { value: string } }) => void;
    }) => (
      <input
        aria-label={label}
        value={value}
        onChange={(event) => onIonInput({ detail: { value: event.target.value } })}
      />
    ),
    IonSelect: ({
      value,
      onIonChange,
      children,
    }: {
      value: string;
      onIonChange: (event: { detail: { value: string } }) => void;
      children: ReactNode;
    }) => (
      <select value={value} onChange={(event) => onIonChange({ detail: { value: event.target.value } })}>
        {children}
      </select>
    ),
    IonSelectOption: ({ value, children }: { value: string; children: ReactNode }) => (
      <option value={value}>{children}</option>
    ),
  };
});
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useNavigate: () => vi.fn() };
});
vi.mock('../components/AppHeader', () => ({ default: () => null }));
vi.mock('../services/favoriteService', () => ({
  listFavorites: vi.fn().mockResolvedValue({ favorites: [] }),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
}));
vi.mock('../services/catalogService', () => ({
  listProducts: vi.fn().mockResolvedValue({ products: [] }),
  listCategories: vi.fn().mockResolvedValue([{ id: 1, name: 'Coffee' }]),
  getHighlights: vi.fn().mockResolvedValue({
    special_products: [],
    featured_products: [],
    best_sellers: [
      { product_id: 9, product_name: 'Brown Sugar Cold Brew', quantity: 12, image_url: '/uploads/best.jpg' },
    ],
  }),
}));

test('shows pull-to-refresh for the signed-in menu', async () => {
  const { container } = render(<Products />);
  expect(container.querySelector('ion-refresher')).not.toBeNull();
  await waitFor(() => expect(container.textContent).toContain('Brown Sugar Cold Brew'));
});

test('menu search works with filters collapsed and preserves selected filters when toggled', async () => {
  const { container, getByLabelText } = render(<Products publicView />);
  expect(container.querySelector('ion-refresher')).toBeNull();
  expect(container.querySelector('h1')?.textContent).toBe('Find your next favorite.');
  expect(container.querySelector('.cafebara-menu-intro-logo')).not.toBeNull();
  await waitFor(() => expect(listProducts).toHaveBeenCalled());
  await waitFor(() =>
    expect(container.querySelector('.cafebara-best-sellers img')?.getAttribute('src')).toContain('/uploads/best.jpg'),
  );
  const panel = container.querySelector('#menu-filter-options');
  expect(panel).toHaveAttribute('hidden');
  fireEvent.change(getByLabelText('Search the menu'), { target: { value: 'latte' } });
  const search = [...container.querySelectorAll('ion-button')].find((button) => button.textContent === 'Search');
  fireEvent.click(search!);
  await waitFor(() => expect(listProducts).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'latte' })));

  const toggle = [...container.querySelectorAll('ion-button')].find((button) => button.textContent === 'Show filters');
  fireEvent.click(toggle!);
  expect(panel).not.toHaveAttribute('hidden');
  const category = panel!.querySelector('select')!;
  await waitFor(() => expect(category.querySelector('option[value="1"]')).not.toBeNull());
  fireEvent.change(category, { target: { value: '1' } });
  fireEvent.click(toggle!);
  expect(panel).toHaveAttribute('hidden');
  fireEvent.click(search!);
  await waitFor(() => expect(listProducts).toHaveBeenLastCalledWith(expect.objectContaining({ categoryId: '1' })));
});

import { fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';

import { getHighlights, listCategories } from '../services/catalogService';

import PublicHome from './PublicHome';

const state = vi.hoisted(() => ({
  user: null as { id: number } | null,
  addToCart: vi.fn(),
  navigate: vi.fn(),
  presentToast: vi.fn(),
}));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useIonToast: () => [state.presentToast, state.presentToast],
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
  };
});

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useNavigate: () => state.navigate };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: state.user }),
}));

vi.mock('../services/cartService', () => ({
  addToCart: state.addToCart,
  getCart: vi.fn().mockResolvedValue({ lines: [], total: '0.00', count: 0 }),
}));

vi.mock('../services/catalogService', () => {
  const special = {
    id: 7,
    name: 'Iced Latte',
    description: 'Espresso over ice',
    price: '95.00',
    category_id: 1,
    is_featured: 0,
    is_special: 1,
    status: 1,
    image_url: null,
    category_name: 'Coffee',
    rating: null,
    stock_status: 'in',
    stock_label: 'In stock',
  };
  const featured = {
    id: 8,
    name: 'Cafébara Cookie',
    description: 'Chocolate chip cookie',
    price: '65.00',
    category_id: 2,
    is_featured: 1,
    is_special: 0,
    status: 1,
    image_url: null,
    rating: null,
    stock_status: 'in',
    stock_label: 'In stock',
  };
  return {
    listCategories: vi.fn().mockResolvedValue([
      { id: 1, name: 'Coffee' },
      { id: 2, name: 'Pastries' },
    ]),
    getHighlights: vi.fn().mockResolvedValue({
      special_products: [special],
      featured_products: [featured],
      best_sellers: [
        { product_id: 9, product_name: 'Brown Sugar Cold Brew', quantity: 12, image_url: '/uploads/best.jpg' },
      ],
    }),
  };
});

vi.mock('../services/notificationService', () => ({
  unreadCount: vi.fn().mockResolvedValue(0),
}));

vi.mock('../services/themeService', () => ({
  getEffectiveTheme: vi.fn().mockResolvedValue('light'),
  setTheme: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  state.user = null;
  state.addToCart.mockReset();
  state.addToCart.mockResolvedValue({ lines: [], total: '0.00', count: 1 });
  state.navigate.mockReset();
  state.presentToast.mockReset();
  vi.mocked(getHighlights).mockClear();
  vi.mocked(listCategories).mockClear();
});

test('shows web-style product sections and sends guests to sign in before adding', async () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/']}>
      <PublicHome />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('ion-refresher')).toBeNull();
  expect(baseElement.textContent).toContain('Good coffee, without the wait.');
  await waitFor(() => expect(baseElement.textContent).toContain("Today's specials"));
  expect(baseElement.textContent).toContain('Featured drinks & bites');
  expect(baseElement.textContent).toContain('Iced Latte');
  expect(baseElement.textContent).toContain('Cafébara Cookie');
  expect(baseElement.textContent).toContain('Most ordered menu');
  expect(baseElement.textContent).toContain('12 sold');
  expect(baseElement.querySelector('.cafebara-best-sellers img')?.getAttribute('src')).toContain('/uploads/best.jpg');

  const card = baseElement.querySelector('.cafebara-product-card');
  fireEvent.click(card as Element);
  expect(state.navigate).toHaveBeenCalledWith('/products/7');

  expect(card).not.toHaveAttribute('button');
  const details = card?.querySelector('h3 button');
  expect(details).not.toBeNull();
  state.navigate.mockClear();
  fireEvent.click(details as Element);
  expect(state.navigate).toHaveBeenCalledTimes(1);
  expect(state.navigate).toHaveBeenCalledWith('/products/7');

  const signInButtons = [...baseElement.querySelectorAll('.cafebara-product-actions ion-button')].filter((button) =>
    button.textContent?.includes('Sign in'),
  );
  expect(signInButtons).toHaveLength(2);
  fireEvent.click(signInButtons[0]);

  expect(state.navigate).toHaveBeenCalledWith('/login', { state: { from: '/products/7' } });
  expect(state.addToCart).not.toHaveBeenCalled();
  expect(vi.mocked(getHighlights)).toHaveBeenCalledTimes(1);
});

test('adds a highlighted product to the cart for signed-in customers', async () => {
  state.user = { id: 1 };

  const { baseElement } = render(
    <MemoryRouter initialEntries={['/']}>
      <PublicHome />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('ion-refresher')).not.toBeNull();
  await waitFor(() => expect(baseElement.textContent).toContain('Iced Latte'));
  const addButton = [...baseElement.querySelectorAll('.cafebara-product-actions ion-button')].find((button) =>
    button.textContent?.includes('Add'),
  );
  expect(addButton).toBeDefined();
  fireEvent.click(addButton as Element);

  await waitFor(() => expect(state.addToCart).toHaveBeenCalledWith(7));
  expect(state.presentToast).toHaveBeenCalledWith(expect.objectContaining({ color: 'success' }));
  const toast = state.presentToast.mock.calls[0][0];
  expect(toast.message).toContain('1 item in your cart.');
  expect(toast.buttons[0].text).toBe('View cart');
  expect(state.navigate).not.toHaveBeenCalled();
  toast.buttons[0].handler();
  expect(state.navigate).toHaveBeenCalledWith('/cart');
});

test('home search and category shortcuts open filtered menu results', async () => {
  const { baseElement, getByLabelText } = render(
    <MemoryRouter initialEntries={['/']}>
      <PublicHome />
    </MemoryRouter>,
  );
  await waitFor(() => expect(baseElement.querySelector('.cafebara-category-chips ion-button')).not.toBeNull());

  fireEvent.change(getByLabelText('Search the menu'), { target: { value: 'matcha' } });
  fireEvent.click([...baseElement.querySelectorAll('ion-button')].find((button) => button.textContent?.includes('Search menu'))!);
  expect(state.navigate).toHaveBeenCalledWith('/products?q=matcha');

  state.navigate.mockClear();
  fireEvent.click(baseElement.querySelector('.cafebara-category-chips ion-button')!);
  expect(state.navigate).toHaveBeenCalledWith('/products?q=matcha&category_id=1');
});

test('shows a retry when home highlights fail to load', async () => {
  vi.mocked(getHighlights).mockRejectedValueOnce(new Error('Network error'));
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/']}>
      <PublicHome />
    </MemoryRouter>,
  );

  await waitFor(() => expect(baseElement.textContent).toContain('Unable to load menu highlights.'));
  expect(baseElement.textContent).toContain('Good coffee, without the wait.');
  const retry = [...baseElement.querySelectorAll('ion-button')].find((button) => button.textContent?.includes('Retry'));
  expect(retry).toBeDefined();
  fireEvent.click(retry as Element);
  await waitFor(() => expect(baseElement.textContent).toContain('Iced Latte'));
  expect(baseElement.textContent).not.toContain('Unable to load menu highlights.');
});

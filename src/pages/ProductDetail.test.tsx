import { fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';

import { ApiError } from '../services/api';
import { addToCart } from '../services/cartService';
import { getProduct } from '../services/catalogService';
import { addFavorite, listFavorites } from '../services/favoriteService';
import { getReviews } from '../services/reviewService';

import ProductDetail from './ProductDetail';

const state = vi.hoisted(() => ({
  navigate: vi.fn(),
  presentToast: vi.fn(),
  user: null as { id: number } | null,
  id: '7' as string | undefined,
}));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useIonToast: () => [state.presentToast, state.presentToast] };
});

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useNavigate: () => state.navigate,
    useParams: () => ({ id: state.id }),
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: state.user }),
}));

vi.mock('../services/catalogService', () => ({
  getProduct: vi.fn().mockResolvedValue({
    id: 7,
    name: 'Iced Latte',
    description: 'Espresso over ice',
    price: '95.00',
    category_id: 1,
    category_name: 'Coffee',
    is_featured: 1,
    is_special: 1,
    status: 1,
    image_url: null,
    rating: { average: 4.5, count: 2 },
    stock_status: 'in',
    stock_label: 'In Stock',
  }),
}));

vi.mock('../services/reviewService', () => ({
  getReviews: vi.fn().mockResolvedValue({
    product_id: 7,
    reviews: [
      {
        id: 1,
        rating: 5,
        review: 'Great latte',
        created_at: 1794932526,
        customer_name: 'Ana',
        order_number: 'ORD-7',
      },
    ],
    summary: { average: 5, count: 1 },
    eligible_orders: [],
  }),
  createReview: vi.fn(),
}));

vi.mock('../services/cartService', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    addToCart: vi.fn(),
    getCart: vi.fn().mockResolvedValue({ lines: [], total: '0.00', count: 0 }),
  };
});

vi.mock('../services/favoriteService', () => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  isFavorite: vi.fn(),
}));

vi.mock('../services/notificationService', () => ({
  unreadCount: vi.fn().mockResolvedValue(0),
}));

vi.mock('../services/themeService', () => ({
  getEffectiveTheme: vi.fn().mockResolvedValue('light'),
  setTheme: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  state.navigate.mockReset();
  state.presentToast.mockReset();
  state.user = null;
  state.id = '7';
  vi.mocked(getProduct).mockClear();
  vi.mocked(getReviews).mockClear();
});

test('lets a guest read product detail and reviews but sends Add to sign in', async () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products/7']}>
      <ProductDetail publicView />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('ion-refresher')).toBeNull();
  await waitFor(() => expect(baseElement.textContent).toContain('Iced Latte'));
  expect(baseElement.textContent).toContain('Coffee');
  expect(baseElement.textContent).toContain("Today's special");
  expect(baseElement.textContent).toContain('Featured');
  expect(baseElement.textContent).toContain('Customer reviews');
  expect(baseElement.textContent).toContain('Ana');
  expect(baseElement.textContent).toContain('ORD-7');
  expect(getReviews).toHaveBeenCalledWith(7, false);

  const addButton = [...baseElement.querySelectorAll('ion-button')].find((button) =>
    button.textContent?.includes('Sign in to add to cart'),
  );
  expect(addButton).toBeDefined();
  expect(baseElement.textContent).not.toContain('View cart');
  fireEvent.click(addButton as Element);

  expect(state.navigate).toHaveBeenCalledWith('/login', { state: { from: '/products/7' } });
});

test('loads the product for a signed-in customer without a view-enter event', async () => {
  state.user = { id: 3 };
  vi.mocked(listFavorites).mockResolvedValue({ favorites: [] });

  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products/7']}>
      <ProductDetail />
    </MemoryRouter>,
  );

  expect(baseElement.querySelector('ion-refresher')).not.toBeNull();
  await waitFor(() => expect(baseElement.textContent).toContain('Iced Latte'));
  expect(getReviews).toHaveBeenCalledWith(7);
});

test('keeps the customer on product detail and offers View cart after adding', async () => {
  state.user = { id: 3 };
  vi.mocked(listFavorites).mockResolvedValue({ favorites: [] });
  vi.mocked(addToCart).mockResolvedValue({ lines: [], total: '95.00', count: 1 });
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products/7']}>
      <ProductDetail />
    </MemoryRouter>,
  );
  await waitFor(() => expect(baseElement.textContent).toContain('Iced Latte'));

  const addButton = baseElement.querySelector('.cafebara-add-quantity + ion-button');
  expect(addButton).not.toBeNull();
  fireEvent.click(addButton!);
  await waitFor(() => expect(addToCart).toHaveBeenCalledWith(7, 1));
  const toast = state.presentToast.mock.calls[0][0];
  expect(toast.message).toContain('1 item in your cart.');
  expect(toast.buttons[0].text).toBe('View cart');
  expect(state.navigate).not.toHaveBeenCalled();
  toast.buttons[0].handler();
  expect(state.navigate).toHaveBeenCalledWith('/cart');
});

test('does not request NaN when Ionic keeps detail mounted after navigation', async () => {
  state.user = { id: 3 };
  state.id = undefined;

  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products/7']}>
      <ProductDetail />
    </MemoryRouter>,
  );

  await waitFor(() => expect(baseElement.textContent).toContain('Product not found.'));
  expect(getProduct).not.toHaveBeenCalled();
  expect(getReviews).not.toHaveBeenCalled();
  expect(listFavorites).not.toHaveBeenCalled();
});

test('keeps product details visible when favorite access is revoked', async () => {
  state.user = { id: 3 };
  vi.mocked(listFavorites).mockRejectedValueOnce(new ApiError(403, 'forbidden', 'Forbidden'));
  const { baseElement } = render(
    <MemoryRouter>
      <ProductDetail />
    </MemoryRouter>,
  );

  await waitFor(() => expect(baseElement.textContent).toContain('Favorites are unavailable for your account.'));
  expect(baseElement.textContent).toContain('Iced Latte');
  expect(baseElement.querySelector('.cafebara-detail-head ion-button')).toBeNull();
});

test('shows feedback when a product is saved', async () => {
  state.user = { id: 3 };
  vi.mocked(listFavorites).mockResolvedValue({ favorites: [] });
  vi.mocked(addFavorite).mockResolvedValue({ product_id: 7, added: true });
  const { container } = render(
    <MemoryRouter>
      <ProductDetail />
    </MemoryRouter>,
  );

  await waitFor(() => expect(container.querySelector('.cafebara-detail-head ion-button')).not.toBeNull());
  fireEvent.click(container.querySelector('.cafebara-detail-head ion-button')!);
  await waitFor(() =>
    expect(state.presentToast).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Iced Latte added to your favorites.',
        position: 'bottom',
      }),
    ),
  );
});

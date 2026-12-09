import { request } from './api';
import type { CartSummary, DrinkSelection } from './types';

export function getCart(): Promise<CartSummary> {
  return request<CartSummary>('/cart');
}

function notifyCartChange(summary: CartSummary): CartSummary {
  window.dispatchEvent(new CustomEvent('cafebara:cartchange', { detail: { count: summary.count } }));
  return summary;
}

export function normalizeQuantity(value: string | number): number {
  const quantity = Number(value);
  return Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
}

export async function addToCart(productId: number, quantity = 1, options?: DrinkSelection): Promise<CartSummary> {
  return notifyCartChange(
    await request<CartSummary>('/cart/items', {
      method: 'POST',
      body: {
        product_id: productId,
        quantity: normalizeQuantity(quantity),
        ...(options ? { options } : {}),
      },
    }),
  );
}

export async function updateCartItem(productId: number, quantity: number): Promise<CartSummary> {
  return notifyCartChange(
    await request<CartSummary>(`/cart/items/${productId}`, {
      method: 'PATCH',
      body: { quantity },
    }),
  );
}

export async function removeCartItem(productId: number): Promise<CartSummary> {
  return notifyCartChange(await request<CartSummary>(`/cart/items/${productId}`, { method: 'DELETE' }));
}

export async function clearCart(): Promise<CartSummary> {
  return notifyCartChange(await request<CartSummary>('/cart', { method: 'DELETE' }));
}

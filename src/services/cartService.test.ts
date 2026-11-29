import { beforeEach, describe, expect, it, vi } from 'vitest';

import { request } from './api';
import { addToCart, normalizeQuantity } from './cartService';
import type { CartSummary } from './types';

vi.mock('./api', () => ({ request: vi.fn() }));

describe('cartService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('posts the selected integer quantity', async () => {
    vi.mocked(request).mockResolvedValue({ lines: [], total: '0.00', count: 0 } as CartSummary);
    await addToCart(7, 3);
    expect(request).toHaveBeenCalledWith('/cart/items', {
      method: 'POST',
      body: { product_id: 7, quantity: 3 },
    });
  });

  it('emits the new count after a cart mutation', async () => {
    const listener = vi.fn();
    window.addEventListener('cafebara:cartchange', listener);
    vi.mocked(request).mockResolvedValue({ lines: [], total: '0.00', count: 2 } as CartSummary);

    await addToCart(7);

    const event = listener.mock.calls[0][0] as CustomEvent<{ count: number }>;
    expect(event.detail).toEqual({ count: 2 });
    window.removeEventListener('cafebara:cartchange', listener);
  });

  it('falls back to one for non-positive or fractional quantities', () => {
    expect(normalizeQuantity('4')).toBe(4);
    expect(normalizeQuantity('2.5')).toBe(1);
    expect(normalizeQuantity('0')).toBe(1);
    expect(normalizeQuantity(5)).toBe(5);
  });
});

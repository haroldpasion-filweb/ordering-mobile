import { beforeEach, describe, expect, it, vi } from 'vitest';

import { request, requestPage } from './api';
import { getHighlights, listCategories, listProducts } from './catalogService';

vi.mock('./api', () => ({ request: vi.fn(), requestPage: vi.fn() }));

describe('catalogService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reads public highlights without a bearer token', async () => {
    const highlights = {
      special_products: [{ id: 7, name: 'Latte', price: '60.00' }],
      featured_products: [],
      best_sellers: [{ product_id: 7, product_name: 'Latte', quantity: 4 }],
    };
    vi.mocked(request).mockResolvedValue(highlights);

    await expect(getHighlights()).resolves.toEqual(highlights);
    expect(request).toHaveBeenCalledWith('/products/highlights', { auth: false });
  });

  it('passes search, category and page to the public catalog', async () => {
    const pagination = { total: 1, page_count: 1, current_page: 1, per_page: 9 };
    vi.mocked(requestPage).mockResolvedValue({ items: [{ id: 7 }], pagination });

    await expect(listProducts({ q: ' latte ', categoryId: 3, page: 2 })).resolves.toEqual({
      products: [{ id: 7 }],
      pagination,
    });
    expect(requestPage).toHaveBeenCalledWith('/products?page=2&q=latte&category_id=3', { auth: false });
  });

  it('passes sort and price range to the public catalog', async () => {
    const pagination = { total: 1, page_count: 1, current_page: 1, per_page: 9 };
    vi.mocked(requestPage).mockResolvedValue({ items: [], pagination });

    await listProducts({
      q: '',
      sort: 'price',
      minAmount: ' 50 ',
      maxAmount: ' 200 ',
    });

    expect(requestPage).toHaveBeenCalledWith('/products?page=0&sort=price&min_amount=50&max_amount=200', {
      auth: false,
    });
  });

  it('reads active categories without a bearer token', async () => {
    const categories = [{ id: 3, name: 'Coffee' }];
    vi.mocked(request).mockResolvedValue(categories);

    await expect(listCategories()).resolves.toEqual(categories);
    expect(request).toHaveBeenCalledWith('/categories', { auth: false });
  });
});

import { request, requestPage } from './api';
import type { Page } from './api';
import type { Category, PaginationMeta, Product, ProductHighlights } from './types';

export interface ProductQuery {
  q?: string;
  categoryId?: number | string | null;
  minAmount?: string;
  maxAmount?: string;
  sort?: string;
  page?: number;
}

export async function listProducts(
  query: ProductQuery = {},
): Promise<{ products: Product[]; pagination?: PaginationMeta }> {
  const params = new URLSearchParams();
  params.set('page', String(query.page ?? 0));
  if (query.q?.trim()) {
    params.set('q', query.q.trim());
  }
  if (query.categoryId) {
    params.set('category_id', String(query.categoryId));
  }
  if (query.sort) {
    params.set('sort', query.sort);
  }
  if (query.minAmount?.trim()) {
    params.set('min_amount', query.minAmount.trim());
  }
  if (query.maxAmount?.trim()) {
    params.set('max_amount', query.maxAmount.trim());
  }
  const result: Page<Product[]> = await requestPage<Product[]>(`/products?${params.toString()}`, { auth: false });
  return { products: result.items, pagination: result.pagination };
}

export function listCategories(): Promise<Category[]> {
  return request<Category[]>('/categories', { auth: false });
}

export function getHighlights(): Promise<ProductHighlights> {
  return request<ProductHighlights>('/products/highlights', { auth: false });
}

export function getProduct(id: number): Promise<Product> {
  return request<Product>(`/products/${id}`, { auth: false });
}

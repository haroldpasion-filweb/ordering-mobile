import { request, requestPage } from './api';
import type { Page } from './api';
import type { Order, PaginationMeta } from './types';

export interface OrderItemInput {
  product_id: number;
  quantity: number;
}

export interface OrderQuery {
  status?: string;
  page?: number;
}

export async function listOrders({ status, page = 0 }: OrderQuery = {}): Promise<{
  orders: Order[];
  pagination?: PaginationMeta;
}> {
  const params = new URLSearchParams({ page: String(page) });
  if (status) {
    params.set('status', status);
  }
  const result: Page<Order[]> = await requestPage<Order[]>(`/orders?${params.toString()}`);
  return { orders: result.items, pagination: result.pagination };
}

export function getOrder(id: number): Promise<Order> {
  return request<Order>(`/orders/${id}`);
}

export function placeOrder(items: OrderItemInput[]): Promise<Order> {
  return request<Order>('/orders', { method: 'POST', body: { items } });
}

export function cancelOrder(id: number): Promise<Order> {
  return request<Order>(`/orders/${id}/cancel`, { method: 'POST' });
}

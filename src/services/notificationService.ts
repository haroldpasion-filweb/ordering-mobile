import { request, requestPage } from './api';
import type { Page } from './api';
import type { AppNotification, PaginationMeta } from './types';

export interface NotificationQuery {
  q?: string;
  category?: string;
  status?: string;
  read?: string;
  sort?: string;
  page?: number;
}

export async function listNotifications(
  query: NotificationQuery = {},
): Promise<{ notifications: AppNotification[]; pagination?: PaginationMeta }> {
  const params = new URLSearchParams();
  params.set('page', String(query.page ?? 0));
  if (query.q?.trim()) {
    params.set('q', query.q.trim());
  }
  if (query.category) {
    params.set('category', query.category);
  }
  if (query.status) {
    params.set('status', query.status);
  }
  if (query.read) {
    params.set('read', query.read);
  }
  if (query.sort) {
    params.set('sort', query.sort);
  }
  const result: Page<AppNotification[]> = await requestPage<AppNotification[]>(`/notifications?${params.toString()}`);
  return { notifications: result.items, pagination: result.pagination };
}

export async function unreadCount(): Promise<number> {
  const result = await request<{ count: number }>('/notifications/unread-count');
  return result.count;
}

export async function markRead(id: number): Promise<AppNotification> {
  const result = await request<AppNotification>(`/notifications/${id}/read`, { method: 'POST' });
  window.dispatchEvent(new Event('cafebara:notificationschange'));
  return result;
}

export async function markAllRead(): Promise<{ updated: number }> {
  const result = await request<{ updated: number }>('/notifications/read-all', { method: 'POST' });
  window.dispatchEvent(new Event('cafebara:notificationschange'));
  return result;
}

export async function removeNotification(id: number): Promise<{ deleted: boolean }> {
  const result = await request<{ deleted: boolean }>(`/notifications/${id}`, { method: 'DELETE' });
  window.dispatchEvent(new Event('cafebara:notificationschange'));
  return result;
}

export function notificationTarget(notification: AppNotification): string | null {
  const route = notification.target_route ?? '';
  if (route.includes('product/view')) {
    return notification.target_id ? `/products/${notification.target_id}` : '/products';
  }
  if (route.includes('loyalty') || route.includes('reward')) {
    return '/rewards';
  }
  if (route.includes('order')) {
    return notification.target_id ? `/orders/${notification.target_id}` : '/orders';
  }
  if (route.includes('favorite')) {
    return '/favorites';
  }
  return null;
}

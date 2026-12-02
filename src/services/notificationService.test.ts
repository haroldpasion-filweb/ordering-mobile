import { beforeEach, describe, expect, it, vi } from 'vitest';

import { request, requestPage } from './api';
import {
  listNotifications,
  markAllRead,
  markRead,
  notificationTarget,
  removeNotification,
  unreadCount,
} from './notificationService';
import type { AppNotification } from './types';

vi.mock('./api', () => ({ request: vi.fn(), requestPage: vi.fn() }));

function notification(targetRoute: string | null, targetId: number | null): AppNotification {
  return {
    id: 1,
    type: '',
    status: 'completed',
    message: '',
    target_route: targetRoute,
    target_id: targetId,
    category: '',
    created_at: 0,
    read_at: null,
    label: '',
    categoryLabel: '',
    targetUrl: null,
  };
}

describe('notificationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reads the unread count and paginated inbox', async () => {
    vi.mocked(request).mockResolvedValue({ count: 3 });
    await expect(unreadCount()).resolves.toBe(3);
    expect(request).toHaveBeenCalledWith('/notifications/unread-count');

    vi.mocked(requestPage).mockResolvedValue({ items: [], pagination: undefined });
    await listNotifications({ page: 2 });
    expect(requestPage).toHaveBeenCalledWith('/notifications?page=2');

    await listNotifications({
      q: 'order',
      category: 'order',
      status: 'completed',
      read: 'unread',
      sort: 'oldest',
    });
    expect(requestPage).toHaveBeenCalledWith(
      '/notifications?page=0&q=order&category=order&status=completed&read=unread&sort=oldest',
    );
  });

  it('marks read and deletes by notification id', async () => {
    const changed = vi.fn();
    window.addEventListener('cafebara:notificationschange', changed);
    vi.mocked(request).mockResolvedValue({ id: 4, read_at: 123 });
    await markRead(4);
    expect(request).toHaveBeenCalledWith('/notifications/4/read', { method: 'POST' });

    vi.mocked(request).mockResolvedValue({ deleted: true });
    await removeNotification(4);
    expect(request).toHaveBeenCalledWith('/notifications/4', { method: 'DELETE' });

    vi.mocked(request).mockResolvedValue({ updated: 3 });
    await expect(markAllRead()).resolves.toEqual({ updated: 3 });
    expect(request).toHaveBeenCalledWith('/notifications/read-all', { method: 'POST' });
    expect(changed).toHaveBeenCalledTimes(3);
    window.removeEventListener('cafebara:notificationschange', changed);
  });

  it('maps product notifications to mobile product detail', () => {
    expect(notificationTarget(notification('/product/view', 12))).toBe('/products/12');
    expect(notificationTarget(notification('/sales/orders', 8))).toBe('/orders/8');
    expect(notificationTarget(notification('/rewards', null))).toBe('/rewards');
    expect(notificationTarget(notification(null, null))).toBeNull();
  });
});

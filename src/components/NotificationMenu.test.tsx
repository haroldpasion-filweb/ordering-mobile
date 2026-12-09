import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';

import type * as NotificationService from '../services/notificationService';
import { listNotifications, markRead } from '../services/notificationService';
import type { AppNotification } from '../services/types';

import NotificationMenu from './NotificationMenu';

vi.mock('../services/notificationService', async (importOriginal) => {
  const actual = await importOriginal<typeof NotificationService>();
  return {
    ...actual,
    listNotifications: vi.fn(),
    markRead: vi.fn(),
  };
});

function notification(id: number, overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id,
    type: 'order_status',
    status: 'ready_for_pickup',
    message: `Order #${id} is ready for pickup.`,
    target_route: 'order/view',
    target_id: id,
    category: 'order',
    created_at: 1_765_000_000,
    read_at: null,
    label: 'Order update',
    categoryLabel: 'Order update',
    targetUrl: null,
    ...overrides,
  };
}

function renderMenu(unread = 2) {
  return render(
    <MemoryRouter initialEntries={['/products']}>
      <Routes>
        <Route path="/products" element={<NotificationMenu unread={unread} />} />
        <Route path="/notifications" element={<p>Inbox page</p>} />
        <Route path="/orders/:id" element={<p>Order page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(listNotifications).mockReset();
  vi.mocked(markRead).mockReset();
});

test('opens a dropdown with at most five unread notifications', async () => {
  vi.mocked(listNotifications).mockResolvedValue({
    notifications: [1, 2, 3, 4, 5, 6].map((id) => notification(id)),
  });
  renderMenu();

  fireEvent.click(screen.getByLabelText('Notifications, 2 unread'));

  await waitFor(() => expect(screen.getByText('Order #1 is ready for pickup.')).toBeInTheDocument());
  expect(listNotifications).toHaveBeenCalledWith({ read: 'unread', page: 0 });
  expect(screen.getByText('Order #5 is ready for pickup.')).toBeInTheDocument();
  expect(screen.queryByText('Order #6 is ready for pickup.')).toBeNull();
  expect(screen.getByText('View all notifications')).toBeInTheDocument();
});

test('opening a notification marks it read and goes to its target', async () => {
  vi.mocked(listNotifications).mockResolvedValue({ notifications: [notification(7)] });
  vi.mocked(markRead).mockResolvedValue(notification(7, { read_at: 1_765_000_100 }));
  renderMenu();

  fireEvent.click(screen.getByLabelText('Notifications, 2 unread'));
  fireEvent.click(await screen.findByText('Order #7 is ready for pickup.'));

  await waitFor(() => expect(screen.getByText('Order page')).toBeInTheDocument());
  expect(markRead).toHaveBeenCalledWith(7);
});

test('a notification without a mobile target opens the inbox', async () => {
  vi.mocked(listNotifications).mockResolvedValue({
    notifications: [notification(8, { target_route: null, target_id: null, message: 'Welcome to Cafébara' })],
  });
  vi.mocked(markRead).mockResolvedValue(notification(8, { read_at: 1_765_000_100 }));
  renderMenu();

  fireEvent.click(screen.getByLabelText('Notifications, 2 unread'));
  fireEvent.click(await screen.findByText('Welcome to Cafébara'));

  await waitFor(() => expect(screen.getByText('Inbox page')).toBeInTheDocument());
});

test('View all notifications navigates to the inbox', async () => {
  vi.mocked(listNotifications).mockResolvedValue({ notifications: [] });
  renderMenu(0);

  fireEvent.click(screen.getByLabelText('Notifications'));
  expect(await screen.findByText('No unread notifications.')).toBeInTheDocument();
  fireEvent.click(screen.getByText('View all notifications'));

  await waitFor(() => expect(screen.getByText('Inbox page')).toBeInTheDocument());
});

test('shows an error with retry when the list fails to load', async () => {
  vi.mocked(listNotifications).mockRejectedValueOnce(new Error('offline'));
  vi.mocked(listNotifications).mockResolvedValueOnce({ notifications: [notification(9)] });
  renderMenu();

  fireEvent.click(screen.getByLabelText('Notifications, 2 unread'));
  fireEvent.click(await screen.findByText('Retry'));

  expect(await screen.findByText('Order #9 is ready for pickup.')).toBeInTheDocument();
});

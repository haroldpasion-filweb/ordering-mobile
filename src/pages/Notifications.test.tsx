import { act, fireEvent, render, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';

import { listNotifications, removeNotification } from '../services/notificationService';

import Notifications from './Notifications';

const state = vi.hoisted(() => ({
  enter: null as (() => void) | null,
  presentToast: vi.fn(),
  presentAlert: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useIonToast: () => [state.presentToast, state.presentToast],
    useIonAlert: () => [state.presentAlert, state.presentAlert],
    useIonViewWillEnter: (callback: () => void) => {
      state.enter = callback;
    },
    IonSelect: ({
      value,
      onIonChange,
      children,
    }: {
      value?: string;
      onIonChange?: (event: { detail: { value?: string } }) => void;
      children?: ReactNode;
    }) => (
      <select value={value} onChange={(event) => onIonChange?.({ detail: { value: event.target.value } })}>
        {children}
      </select>
    ),
    IonSelectOption: ({ value, children }: { value?: string; children?: ReactNode }) => (
      <option value={value}>{children}</option>
    ),
  };
});

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useNavigate: () => state.navigate };
});

vi.mock('../components/AppHeader', () => ({ default: () => null }));

vi.mock('../services/notificationService', () => ({
  listNotifications: vi.fn(),
  unreadCount: vi.fn().mockResolvedValue(0),
  markRead: vi.fn(),
  markAllRead: vi.fn(),
  removeNotification: vi.fn(),
  notificationTarget: vi.fn(() => null),
}));

beforeEach(() => {
  vi.mocked(listNotifications).mockReset();
  vi.mocked(listNotifications).mockResolvedValue({ notifications: [], pagination: undefined });
});

test('Apply and Clear reload the inbox with the selected filters', async () => {
  const { baseElement } = render(<Notifications />);
  await act(async () => {
    state.enter?.();
  });

  await waitFor(() => expect(listNotifications).toHaveBeenCalled());

  const options = baseElement.querySelector('#inbox-filter-options');
  expect(options).toHaveAttribute('hidden');
  const toggle = [...baseElement.querySelectorAll('ion-button')].find(
    (button) => button.textContent === 'Show filters',
  );
  fireEvent.click(toggle!);
  expect(options).not.toHaveAttribute('hidden');
  const selects = baseElement.querySelectorAll('select');
  fireEvent.change(selects[3], { target: { value: 'oldest' } });
  const apply = [...baseElement.querySelectorAll('ion-button')].find((button) => button.textContent === 'Apply');
  fireEvent.click(apply!);

  await waitFor(() =>
    expect(listNotifications).toHaveBeenLastCalledWith({
      q: '',
      category: '',
      status: '',
      read: '',
      sort: 'oldest',
      page: 0,
    }),
  );
  fireEvent.click(toggle!);
  expect(options).toHaveAttribute('hidden');

  const clear = [...baseElement.querySelectorAll('ion-button')].find((button) => button.textContent === 'Clear');
  fireEvent.click(clear!);
  await waitFor(() => expect(listNotifications).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'latest' })));
});

test.each(['ion-item ion-button[color="danger"]', 'ion-item-option'])(
  'deleting a notification with %s confirms without navigating',
  async (selector) => {
    state.navigate.mockClear();
    state.presentToast.mockClear();
    vi.mocked(listNotifications).mockResolvedValue({
      notifications: [
        {
          id: 1,
          type: 'order',
          status: null,
          message: 'Order ready',
          target_route: null,
          target_id: null,
          category: 'order',
          created_at: 1,
          read_at: null,
          label: 'Order',
          categoryLabel: 'Order',
          targetUrl: null,
        },
      ],
    });
    vi.mocked(removeNotification).mockResolvedValue({ deleted: true });
    const { container } = render(<Notifications />);
    await act(async () => {
      state.enter?.();
    });
    await waitFor(() => expect(container.querySelector('ion-item ion-button[color="danger"]')).not.toBeNull());
    expect(container.querySelector('ion-label h3')?.textContent).toBe('Order');
    expect(container.querySelector('ion-label p')?.textContent).toBe('Order ready');
    expect(container.querySelector('ion-item-option')).not.toBeNull();
    fireEvent.click(container.querySelector(selector)!);
    const options = state.presentAlert.mock.lastCall?.[0];
    expect(options.header).toBe('Delete notification?');
    await act(async () => {
      options.buttons.find((button: { role?: string }) => button.role === 'destructive').handler();
    });
    await waitFor(() => expect(removeNotification).toHaveBeenCalledWith(1));
    expect(state.navigate).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(state.presentToast).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Notification deleted.', position: 'bottom' }),
      ),
    );
  },
);

test('show less collapses notifications without losing loaded rows', async () => {
  vi.mocked(listNotifications).mockResolvedValue({
    notifications: Array.from({ length: 6 }, (_, index) => ({
      id: index + 1,
      type: 'order',
      status: null,
      message: `Notification ${index + 1}`,
      target_route: null,
      target_id: null,
      category: 'order',
      created_at: 1,
      read_at: null,
      label: 'Order',
      categoryLabel: 'Order',
      targetUrl: null,
    })),
  });
  const { container } = render(<Notifications />);
  await act(async () => {
    state.enter?.();
  });
  await waitFor(() => expect(container.textContent).toContain('Notification 6'));
  const button = [...container.querySelectorAll('ion-button')].find((item) => item.textContent === 'Show less');
  fireEvent.click(button!);
  expect(container.textContent).not.toContain('Notification 6');
  fireEvent.click(button!);
  expect(container.textContent).toContain('Notification 6');
});

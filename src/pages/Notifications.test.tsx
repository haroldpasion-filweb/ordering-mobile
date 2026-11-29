import { act, fireEvent, render, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';

import { listNotifications } from '../services/notificationService';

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

  const clear = [...baseElement.querySelectorAll('ion-button')].find((button) => button.textContent === 'Clear');
  fireEvent.click(clear!);
  await waitFor(() => expect(listNotifications).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'latest' })));
});

import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

import { request } from './api';
import { notificationTarget } from './notificationService';
import type { AppNotification } from './types';

export const NOTIFICATION_CHANNEL = 'cafebara-updates';

let registeredToken: string | null = null;
let listening = false;

function pushSupported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('PushNotifications');
}

export function pushTargetPath(data: Record<string, string> | undefined): string {
  const target = notificationTarget({
    target_route: data?.route ?? null,
    target_id: data?.target_id ? Number(data.target_id) : null,
  } as AppNotification);
  return target ?? '/notifications';
}

/** Asks for permission, registers the device with the API and routes notification taps. No-op without Firebase. */
export async function startPush(onOpen: (path: string) => void): Promise<void> {
  if (!pushSupported()) return;
  try {
    if (!listening) {
      listening = true;
      await PushNotifications.addListener('registration', ({ value }) => {
        registeredToken = value;
        void request('/devices', { method: 'POST', body: { token: value } }).catch(() => undefined);
      });
      await PushNotifications.addListener('registrationError', () => undefined);
      await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
        onOpen(pushTargetPath(notification.data as Record<string, string> | undefined));
      });
      await PushNotifications.addListener('pushNotificationReceived', () => {
        window.dispatchEvent(new Event('cafebara:notificationschange'));
      });
    }
    let status = await PushNotifications.checkPermissions();
    if (status.receive === 'prompt' || status.receive === 'prompt-with-rationale') {
      status = await PushNotifications.requestPermissions();
    }
    if (status.receive !== 'granted') return;
    await PushNotifications.createChannel({
      id: NOTIFICATION_CHANNEL,
      name: 'Orders, rewards & announcements',
      importance: 4,
    });
    await PushNotifications.register();
  } catch {
    // Firebase is not configured on this build; in-app notifications keep working.
  }
}

/** Must run while the session token is still valid. */
export async function stopPush(): Promise<void> {
  const token = registeredToken;
  registeredToken = null;
  if (!token) return;
  await request('/devices/unregister', { method: 'POST', body: { token } }).catch(() => undefined);
}

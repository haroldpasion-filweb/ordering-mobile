import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

import { NOTIFICATION_CHANNEL } from './pushService';

const VOUCHER_REMINDER_ID = 4101;
const EXPIRY_REMINDER_ID = 4102;
const REMINDER_DELAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
let listening = false;

function supported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications');
}

/** When to warn about a reward ending: 24h before, or 1h before if it ends within a day. Null if too late. */
export function expiryReminderTime(expiresAtSeconds: number | null | undefined, now = Date.now()): number | null {
  if (!expiresAtSeconds) return null;
  const expiresAt = expiresAtSeconds * 1000;
  const dayBefore = expiresAt - REMINDER_DELAY_MS;
  if (dayBefore > now + 60_000) return dayBefore;
  const hourBefore = expiresAt - HOUR_MS;
  return hourBefore > now + 60_000 ? hourBefore : null;
}

export interface VoucherReminderTarget {
  name: string;
  expiresAt?: number | null;
}

/**
 * Keeps a single "use your treat" reminder scheduled 24h out while a reward is affordable, plus a
 * warning before that reward ends. Every call replaces both, so they only fire if the user stays away.
 */
export async function syncVoucherReminder(target: VoucherReminderTarget | null): Promise<void> {
  if (!supported()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: VOUCHER_REMINDER_ID }, { id: EXPIRY_REMINDER_ID }] });
    if (target === null) return;
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted' && (await LocalNotifications.requestPermissions()).display !== 'granted') return;
    await LocalNotifications.createChannel({ id: NOTIFICATION_CHANNEL, name: 'Orders, rewards & announcements', importance: 4 });
    const now = Date.now();
    const expiresAtMs = target.expiresAt ? target.expiresAt * 1000 : null;
    const notifications = [];
    const reminderAt = now + REMINDER_DELAY_MS;
    if (expiresAtMs === null || reminderAt < expiresAtMs) {
      notifications.push({
        id: VOUCHER_REMINDER_ID,
        title: 'Don’t forget your free treat',
        body: `You have enough points to redeem ${target.name}.`,
        channelId: NOTIFICATION_CHANNEL,
        schedule: { at: new Date(reminderAt), allowWhileIdle: true },
        extra: { route: 'loyalty/index' },
      });
    }
    const expiryAt = expiryReminderTime(target.expiresAt, now);
    if (expiryAt !== null) {
      notifications.push({
        id: EXPIRY_REMINDER_ID,
        title: 'Your reward is ending soon',
        body: `${target.name} ends on ${new Date(expiresAtMs as number).toLocaleString()}. Redeem it before it expires.`,
        channelId: NOTIFICATION_CHANNEL,
        schedule: { at: new Date(expiryAt), allowWhileIdle: true },
        extra: { route: 'loyalty/index' },
      });
    }
    if (notifications.length > 0) await LocalNotifications.schedule({ notifications });
  } catch {
    // Reminders are best effort.
  }
}

export async function cancelVoucherReminder(): Promise<void> {
  await syncVoucherReminder(null);
}

export function localReminderTarget(extra: { route?: string } | undefined): string | null {
  return extra?.route === 'loyalty/index' ? '/rewards' : null;
}

export async function listenForReminderTaps(onOpen: (path: string) => void): Promise<void> {
  if (!supported() || listening) return;
  listening = true;
  await LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const path = localReminderTarget(notification.extra as { route?: string } | undefined);
    if (path) onOpen(path);
  });
}

import { Capacitor } from '@capacitor/core';

type BadgePlugin = {
  set?: (options: { count: number }) => Promise<void> | void;
  clear?: () => Promise<void> | void;
};

async function getBadgePlugin(): Promise<BadgePlugin | null> {
  if (!Capacitor.isNativePlatform()) return null;
  const plugins = (Capacitor as unknown as { Plugins?: Record<string, BadgePlugin> }).Plugins;
  return plugins?.Badge ?? null;
}

export async function syncAppBadge(count: number): Promise<void> {
  const badge = await getBadgePlugin();
  if (!badge) return;
  try {
    if (count > 0 && badge.set) await badge.set({ count });
    else if (badge.clear) await badge.clear();
  } catch {
    // Plugin not installed/supported on platform; ignore.
  }
}

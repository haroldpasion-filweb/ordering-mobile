import { request } from './api';

const SCREENS: [RegExp, string][] = [
  [/^\/$/, 'home'],
  [/^\/products$/, 'products'],
  [/^\/products\/(\d+)$/, 'product'],
  [/^\/cart$/, 'cart'],
  [/^\/checkout$/, 'checkout'],
  [/^\/orders$/, 'orders'],
  [/^\/orders\/(\d+)$/, 'order'],
  [/^\/account$/, 'account'],
  [/^\/account\/settings$/, 'settings'],
  [/^\/rewards$/, 'rewards'],
  [/^\/favorites$/, 'favorites'],
  [/^\/notifications$/, 'notifications'],
  [/^\/contact$/, 'contact'],
];

let lastPath: string | null = null;

export function screenForPath(path: string): { screen: string; id?: number } | null {
  for (const [pattern, screen] of SCREENS) {
    const match = pattern.exec(path);
    if (match) return match[1] ? { screen, id: Number(match[1]) } : { screen };
  }
  return null;
}

// Only the screen name and numeric id are sent; failures never affect the app.
export function reportScreen(path: string): void {
  if (path === lastPath) return;
  lastPath = path;
  const payload = screenForPath(path);
  if (!payload) return;
  void request('/activity', { method: 'POST', body: payload }).catch(() => undefined);
}

export function resetScreenReport(): void {
  lastPath = null;
}

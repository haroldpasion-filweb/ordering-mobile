import { Preferences } from '@capacitor/preferences';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { applyTheme, getEffectiveTheme, getTheme, setTheme } from './themeService';

vi.mock('@capacitor/preferences', () => ({
  Preferences: { get: vi.fn(), set: vi.fn() },
}));

describe('themeService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.classList.remove('ion-palette-dark');
    delete document.documentElement.dataset.theme;
  });

  it('reads, resolves and persists the theme choice', async () => {
    vi.mocked(Preferences.get).mockResolvedValue({ value: 'dark' });
    await expect(getTheme()).resolves.toBe('dark');
    await expect(getEffectiveTheme()).resolves.toBe('dark');

    await setTheme('light');
    expect(Preferences.set).toHaveBeenCalledWith({ key: 'cafebara.app.theme', value: 'light' });
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(false);
  });

  it('applies the Ionic dark palette class', () => {
    applyTheme('dark');
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

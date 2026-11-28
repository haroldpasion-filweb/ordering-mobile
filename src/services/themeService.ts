import { Preferences } from '@capacitor/preferences';

export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'cafebara.app.theme';

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

export function applyTheme(theme: ThemeMode | null): void {
  const dark = theme ? theme === 'dark' : systemPrefersDark();
  document.documentElement.classList.toggle('ion-palette-dark', dark);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

export async function getTheme(): Promise<ThemeMode | null> {
  const { value } = await Preferences.get({ key: THEME_KEY });
  return value === 'light' || value === 'dark' ? value : null;
}

export async function getEffectiveTheme(): Promise<ThemeMode> {
  const stored = await getTheme();
  return stored ?? (systemPrefersDark() ? 'dark' : 'light');
}

export async function setTheme(theme: ThemeMode): Promise<void> {
  await Preferences.set({ key: THEME_KEY, value: theme });
  applyTheme(theme);
}

import { loadPrefs } from '../settings/prefs';

export function applyThemeFromPrefs() {
  const { theme, fontSize } = loadPrefs();

  const root = document.documentElement;

  const resolved =
    theme === 'system'
      ? window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark'
      : theme;

  root.dataset.theme = resolved;

  const scale = fontSize === 'small' ? 0.92 : fontSize === 'large' ? 1.08 : 1;
  root.style.setProperty('--fv-font-scale', String(scale));
}


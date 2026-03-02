import { useEffect } from 'react';
import { applyThemeFromPrefs } from './applyTheme';

export function ThemeBootstrap() {
  useEffect(() => {
    applyThemeFromPrefs();
    const onChange = () => applyThemeFromPrefs();
    window.addEventListener('prefs:changed', onChange);
    const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
    mq?.addEventListener?.('change', onChange);
    return () => {
      window.removeEventListener('prefs:changed', onChange);
      mq?.removeEventListener?.('change', onChange);
    };
  }, []);

  return null;
}


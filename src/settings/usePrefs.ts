import { useEffect, useMemo, useState } from 'react';
import { loadPrefs, savePrefs, type FaithVibePrefs } from './prefs';

export function usePrefs() {
  const [prefs, setPrefs] = useState<FaithVibePrefs>(() => loadPrefs());

  useEffect(() => {
    const onChange = () => setPrefs(loadPrefs());
    window.addEventListener('prefs:changed', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('prefs:changed', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);

  const set = (next: Partial<FaithVibePrefs>) => {
    const merged = { ...prefs, ...next };
    setPrefs(merged);
    savePrefs(merged);
  };

  const actions = useMemo(
    () => ({
      toggle: (key: keyof FaithVibePrefs) => set({ [key]: !prefs[key] } as any),
      set,
    }),
    [prefs]
  );

  return { prefs, ...actions };
}


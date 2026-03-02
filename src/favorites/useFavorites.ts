import { useEffect, useMemo, useState } from 'react';
import { loadFavorites } from './storage';

export function useFavorites() {
  const [store, setStore] = useState(() => loadFavorites());

  useEffect(() => {
    const onChange = () => setStore(loadFavorites());
    window.addEventListener('favorites:changed', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('favorites:changed', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);

  const wallpapers = useMemo(() => Object.values(store.wallpapers), [store.wallpapers]);
  const ringtones = useMemo(() => Object.values(store.ringtones), [store.ringtones]);

  return { store, wallpapers, ringtones };
}


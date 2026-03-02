import type { Ringtone, Wallpaper } from '../types';

const KEY = 'faithvibe_favorites_v1';

export type FavoritesStore = {
  wallpapers: Record<string, Wallpaper>;
  ringtones: Record<string, Ringtone>;
};

function empty(): FavoritesStore {
  return { wallpapers: {}, ringtones: {} };
}

export function loadFavorites(): FavoritesStore {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as FavoritesStore;
    return {
      wallpapers: parsed.wallpapers || {},
      ringtones: parsed.ringtones || {},
    };
  } catch {
    return empty();
  }
}

export function saveFavorites(store: FavoritesStore) {
  localStorage.setItem(KEY, JSON.stringify(store));
  // Let other components update instantly
  window.dispatchEvent(new Event('favorites:changed'));
}

export function isFavoriteWallpaper(id: string) {
  return Boolean(loadFavorites().wallpapers[id]);
}

export function isFavoriteRingtone(id: string) {
  return Boolean(loadFavorites().ringtones[id]);
}

export function toggleFavoriteWallpaper(wallpaper: Wallpaper) {
  const store = loadFavorites();
  if (store.wallpapers[wallpaper.id]) delete store.wallpapers[wallpaper.id];
  else store.wallpapers[wallpaper.id] = wallpaper;
  saveFavorites(store);
}

export function toggleFavoriteRingtone(ringtone: Ringtone) {
  const store = loadFavorites();
  if (store.ringtones[ringtone.id]) delete store.ringtones[ringtone.id];
  else store.ringtones[ringtone.id] = ringtone;
  saveFavorites(store);
}


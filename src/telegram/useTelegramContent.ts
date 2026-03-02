import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Ringtone, Wallpaper } from '../types';
import { loadPrefs } from '../settings/prefs';

type TelegramContentResponse = {
  // persisted store shape:
  offset?: number;
  wallpapers: Wallpaper[];
  ringtones: Ringtone[];
  nextOffset?: number;
  error?: string;
};

function uniqById<T extends { id: string }>(items: T[]) {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const it of items) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    out.push(it);
  }
  return out;
}

export function useTelegramContent() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tgWallpapers, setTgWallpapers] = useState<Wallpaper[]>([]);
  const [tgRingtones, setTgRingtones] = useState<Ringtone[]>([]);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      // Avoid UI flicker during background polling.
      if (tgWallpapers.length === 0 && tgRingtones.length === 0) setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/content`, {
          method: 'GET',
          signal,
        });
        const json = (await res.json()) as TelegramContentResponse;

        if (!res.ok || json.error) {
          throw new Error(json.error || `Request failed (${res.status})`);
        }

        setTgWallpapers(uniqById(json.wallpapers || []));
        setTgRingtones(uniqById(json.ringtones || []));
      } catch (e: any) {
        // Abort is expected during unmount/navigation.
        if (e?.name !== 'AbortError') setError(String(e?.message || e));
      } finally {
        setLoading(false);
      }
    },
    [tgRingtones.length, tgWallpapers.length]
  );

  useEffect(() => {
    // Fast local polling (no Telegram network call from browser).
    const controller = new AbortController();
    let cancelled = false;

    const loop = async () => {
      while (!cancelled) {
        await refresh(controller.signal);
        const prefs = loadPrefs();
        const delay = prefs.dataSaver ? 2500 : 700;
        await new Promise((r) => window.setTimeout(r, delay));
      }
    };

    void loop();

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wallpapers = useMemo(() => uniqById([...tgWallpapers]), [tgWallpapers]);
  const ringtones = useMemo(() => uniqById([...tgRingtones]), [tgRingtones]);

  return { wallpapers, ringtones, tgWallpapers, tgRingtones, loading, error, refresh };
}


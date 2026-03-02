import React from 'react';
import { Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { useFavorites } from '../favorites/useFavorites';
import { WallpaperCard } from '../components/WallpaperCard';

export const FavoritesScreen = () => {
  const { wallpapers, ringtones } = useFavorites();

  const hasAny = wallpapers.length > 0 || ringtones.length > 0;

  return (
    <div className="px-6 pt-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Favorites</h1>
        <p className="text-white/40 text-sm">Your liked wallpapers & ringtones</p>
      </header>

      {!hasAny ? (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10">
            <Heart size={32} className="text-white/20" />
          </div>
          <h2 className="text-xl font-bold mb-2">No Favorites Yet</h2>
          <p className="text-white/40 text-sm max-w-[280px]">
            Tap the heart icon on a wallpaper or ringtone to save it here.
          </p>
        </div>
      ) : (
        <>
          {wallpapers.length > 0 ? (
            <div className="mb-10">
              <h2 className="text-sm font-semibold text-white/70 mb-4">Wallpapers</h2>
              <div className="grid grid-cols-2 gap-4">
                {wallpapers.map((wp) => (
                  <WallpaperCard key={wp.id} wallpaper={wp} />
                ))}
              </div>
            </div>
          ) : null}

          {ringtones.length > 0 ? (
            <div className="mb-10">
              <h2 className="text-sm font-semibold text-white/70 mb-4">Ringtones</h2>
              <div className="space-y-3">
                {ringtones.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-3">
                      <img
                        src={r.coverUrl}
                        alt={r.title}
                        className="w-12 h-12 rounded-xl object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <p className="text-sm font-semibold">{r.title}</p>
                        <p className="text-xs text-white/40">{r.category}</p>
                      </div>
                    </div>
                    <span className="text-xs text-white/40 font-mono">{r.duration}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};

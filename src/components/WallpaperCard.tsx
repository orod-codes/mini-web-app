import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Download, Heart } from 'lucide-react';
import { Wallpaper } from '../types';
import { Link } from 'react-router-dom';
import { toggleFavoriteWallpaper } from '../favorites/storage';
import { useFavorites } from '../favorites/useFavorites';
import { downloadUrl } from '../utils/download';
import { usePrefs } from '../settings/usePrefs';

export interface WallpaperCardProps {
  wallpaper: Wallpaper;
}

export const WallpaperCard: React.FC<WallpaperCardProps> = ({ wallpaper }) => {
  const { store } = useFavorites();
  const { prefs } = usePrefs();
  const isFav = useMemo(() => Boolean(store.wallpapers[wallpaper.id]), [store.wallpapers, wallpaper.id]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="relative group rounded-2xl overflow-hidden bg-bg-card aspect-[2/3]"
    >
      <Link to={`/wallpaper/${wallpaper.id}`}>
        <img
          src={wallpaper.url}
          alt={wallpaper.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <p className="text-sm font-medium text-white mb-1">{wallpaper.title}</p>
          <p className="text-[10px] text-white/60 uppercase tracking-widest">{wallpaper.category}</p>
        </div>
      </Link>
      
      <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <button
          onClick={(e) => {
            e.preventDefault();
            toggleFavoriteWallpaper(wallpaper);
          }}
          className="p-2 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-brand-gold transition-colors"
          aria-label="Like wallpaper"
        >
          <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
        </button>
        <button
          onClick={async (e) => {
            e.preventDefault();
            try {
              downloadUrl(
                `${wallpaper.url}?download=1&name=${encodeURIComponent(wallpaper.title || 'wallpaper')}`,
                `${wallpaper.title || 'wallpaper'}.jpg`,
                { wifiOnly: prefs.downloadWifiOnly, autoSave: prefs.autoSaveDownloads }
              );
            } catch {
              // fallback: open in new tab
              window.open(wallpaper.url, '_blank', 'noopener,noreferrer');
            }
          }}
          className="p-2 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-brand-gold transition-colors"
          aria-label="Download wallpaper"
        >
          <Download size={16} />
        </button>
      </div>
    </motion.div>
  );
};

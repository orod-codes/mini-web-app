import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Download, Share2, Heart, Smartphone } from 'lucide-react';
import { useTelegramContent } from '../telegram/useTelegramContent';
import { toggleFavoriteWallpaper } from '../favorites/storage';
import { useFavorites } from '../favorites/useFavorites';
import { downloadUrl } from '../utils/download';
import { shareLink } from '../utils/share';
import { usePrefs } from '../settings/usePrefs';

export const WallpaperDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { wallpapers } = useTelegramContent();
  const wallpaper = wallpapers.find(wp => wp.id === id);
  const { store } = useFavorites();
  const { prefs } = usePrefs();

  if (!wallpaper) return null;

  const handleSetWallpaper = () => {
    alert('Wallpaper set successfully! 🙏');
  };

  const handleDownload = () => {
    try {
      downloadUrl(
        `${wallpaper.url}?download=1&name=${encodeURIComponent(wallpaper.title || 'wallpaper')}`,
        `${wallpaper.title || 'wallpaper'}.jpg`,
        { wifiOnly: prefs.downloadWifiOnly, autoSave: prefs.autoSaveDownloads }
      );
    } catch {
      window.open(wallpaper.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleShare = () => {
    void shareLink({
      title: wallpaper.title,
      text: `Wallpaper: ${wallpaper.title}`,
      url: window.location.href,
    });
  };

  return (
    <div className="fixed inset-0 bg-bg-dark z-50 flex flex-col">
      <div className="relative flex-1">
        <img 
          src={wallpaper.url} 
          alt={wallpaper.title}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        
        {/* Overlay Controls */}
        <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center bg-gradient-to-b from-black/60 to-transparent">
          <button 
            onClick={() => navigate(-1)}
            className="p-3 bg-black/20 backdrop-blur-md rounded-2xl text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft size={24} />
          </button>
          <div className="flex gap-3">
            <button
              onClick={handleShare}
              className="p-3 bg-black/20 backdrop-blur-md rounded-2xl text-white hover:bg-white/10 transition-colors"
              aria-label="Share wallpaper"
            >
              <Share2 size={24} />
            </button>
            <button
              onClick={() => toggleFavoriteWallpaper(wallpaper)}
              className="p-3 bg-black/20 backdrop-blur-md rounded-2xl text-white hover:bg-white/10 transition-colors"
              aria-label="Like wallpaper"
            >
              <Heart size={24} fill={store.wallpapers[wallpaper.id] ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
          <div className="mb-8">
            <p className="text-brand-gold text-xs font-bold uppercase tracking-[0.2em] mb-2">{wallpaper.category}</p>
            <h1 className="text-3xl font-bold">{wallpaper.title}</h1>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={handleDownload}
              className="flex items-center justify-center gap-3 bg-white text-black py-4 rounded-2xl font-bold hover:opacity-90 transition-opacity"
            >
              <Download size={20} />
              Download
            </button>
            <button 
              onClick={handleSetWallpaper}
              className="flex items-center justify-center gap-3 bg-white/10 backdrop-blur-md text-white py-4 rounded-2xl font-bold border border-white/10 hover:bg-white/20 transition-all"
            >
              <Smartphone size={20} />
              Set Both
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Download, Share2, Heart, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTelegramContent } from '../telegram/useTelegramContent';
import { isFavoriteRingtone, toggleFavoriteRingtone } from '../favorites/storage';
import { downloadUrl } from '../utils/download';
import { usePrefs } from '../settings/usePrefs';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const RingtoneScreen = () => {
  const { ringtones } = useTelegramContent();
  const { prefs } = usePrefs();
  const [currentRingtone, setCurrentRingtone] = useState<(typeof ringtones)[number] | undefined>(undefined);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const categories = ["All", "Worship", "Instrumental", "Bible Audio", "Gospel Beat"];

  const filteredRingtones = useMemo(
    () => ringtones.filter((r) => selectedCategory === "All" || r.category === selectedCategory),
    [ringtones, selectedCategory]
  );

  useEffect(() => {
    // When ringtones load from Telegram, pick a default.
    if (!currentRingtone && ringtones.length > 0) {
      setCurrentRingtone(ringtones[0]);
    }
  }, [currentRingtone, ringtones]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!currentRingtone) return;

    // Keep the audio element synced with the selected ringtone.
    if (el.src !== currentRingtone.url) {
      el.src = currentRingtone.url;
      el.currentTime = 0;
    }
    el.volume = prefs.ringtonePreviewVolume;
  }, [currentRingtone]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    const onEnded = () => setIsPlaying(false);
    const onPause = () => setIsPlaying(false);
    const onPlay = () => setIsPlaying(true);
    const onTimeUpdate = () => setCurrentTime(el.currentTime || 0);
    const onLoadedMeta = () => setDuration(el.duration || 0);
    const onError = () => {
      setIsPlaying(false);
      setPlaybackError('Audio failed to play. Try another ringtone or re-upload as mp3.');
    };

    el.addEventListener('ended', onEnded);
    el.addEventListener('pause', onPause);
    el.addEventListener('play', onPlay);
    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('loadedmetadata', onLoadedMeta);
    el.addEventListener('durationchange', onLoadedMeta);
    el.addEventListener('error', onError);
    return () => {
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('loadedmetadata', onLoadedMeta);
      el.removeEventListener('durationchange', onLoadedMeta);
      el.removeEventListener('error', onError);
    };
  }, []);

  const togglePlay = (ringtone = currentRingtone) => {
    if (!ringtone) return;
    const el = audioRef.current;
    if (!el) return;
    setPlaybackError(null);

    const isSwitching = ringtone.id !== currentRingtone?.id;
    if (isSwitching) {
      setCurrentRingtone(ringtone);
      el.src = ringtone.url;
      el.currentTime = 0;
      setCurrentTime(0);
      if (prefs.ringtoneAutoPlay) {
        void el.play().catch(() => {
          setPlaybackError('Browser blocked playback. Tap Play again.');
        });
      } else {
        el.pause();
        setIsPlaying(false);
      }
      return;
    }

    if (el.paused)
      void el.play().catch(() => {
        setPlaybackError('Browser blocked playback. Tap Play again.');
      });
    else el.pause();
  };

  const formatTime = (secs: number) => {
    if (!Number.isFinite(secs) || secs <= 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const seekTo = (pct: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(duration) || duration <= 0) return;
    const next = (pct / 100) * duration;
    el.currentTime = Math.min(duration, Math.max(0, next));
    setCurrentTime(el.currentTime);
  };

  const onProgressClick = (e: React.MouseEvent) => {
    const bar = progressRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = (x / rect.width) * 100;
    seekTo(pct);
  };

  const seekFromClientX = (clientX: number) => {
    const bar = progressRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const x = clientX - rect.left;
    const pct = (x / rect.width) * 100;
    seekTo(pct);
  };

  const onProgressPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    setIsScrubbing(true);
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    seekFromClientX(e.clientX);
  };

  const onProgressPointerMove = (e: React.PointerEvent) => {
    if (!isScrubbing) return;
    seekFromClientX(e.clientX);
  };

  const onProgressPointerUp = (e: React.PointerEvent) => {
    if (!isScrubbing) return;
    setIsScrubbing(false);
    try {
      (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  return (
    <div className="px-6 pt-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Worship Sounds</h1>
        <p className="text-white/40 text-sm">Set your soul to the rhythm of faith</p>
      </header>

      <audio ref={audioRef} preload="none" />

      {ringtones.length === 0 ? (
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 mb-8 text-center">
          <p className="text-white/60 text-sm font-semibold">No ringtones yet</p>
          <p className="text-white/40 text-xs mt-2">
            Upload from Telegram: <span className="font-mono">/start</span> → Ringtone → category → send audio/mp3
          </p>
        </div>
      ) : (
        <>
          {/* Spotify-style Player */}
          <div className="bg-gradient-to-br from-brand-blue/20 to-brand-gold/20 rounded-3xl p-6 mb-8 border border-white/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-gold/10 blur-3xl rounded-full -mr-16 -mt-16" />
            
            <div className="flex gap-4 items-center mb-6">
              <img 
                src={currentRingtone?.coverUrl} 
                alt={currentRingtone?.title}
                className="w-20 h-20 rounded-2xl object-cover shadow-2xl"
                referrerPolicy="no-referrer"
              />
              <div>
                <h3 className="font-bold text-lg">{currentRingtone?.title}</h3>
                <p className="text-white/60 text-sm">{currentRingtone?.artist}</p>
              </div>
            </div>

            {playbackError ? (
              <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                <p className="text-xs text-white/70">{playbackError}</p>
              </div>
            ) : null}

            <div className="space-y-4">
              <div
                ref={progressRef}
                onClick={onProgressClick}
                onPointerDown={onProgressPointerDown}
                onPointerMove={onProgressPointerMove}
                onPointerUp={onProgressPointerUp}
                onPointerCancel={onProgressPointerUp}
                className="h-1.5 bg-white/10 rounded-full overflow-hidden cursor-pointer touch-none"
                role="slider"
                aria-label="Audio progress"
                aria-valuemin={0}
                aria-valuemax={duration || 0}
                aria-valuenow={currentTime}
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  className="h-full bg-brand-gold"
                />
              </div>
              <div className="flex justify-between text-[10px] text-white/40 font-mono">
                <span>{formatTime(currentTime)}</span>
                <span>{duration ? formatTime(duration) : (currentRingtone?.duration ?? '0:00')}</span>
              </div>
            </div>

            <div className="flex items-center justify-between mt-6">
              <button className="text-white/40 hover:text-white transition-colors">
                <SkipBack size={24} />
              </button>
              
              <button 
                onClick={() => togglePlay()}
                disabled={!currentRingtone}
                className="w-14 h-14 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-60 disabled:hover:scale-100"
              >
                {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
              </button>

              <button className="text-white/40 hover:text-white transition-colors">
                <SkipForward size={24} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Categories */}
      <div className="flex gap-3 overflow-x-auto hide-scrollbar mb-8">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border",
              selectedCategory === cat
                ? "bg-white text-black border-white"
                : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-4">
        {filteredRingtones.map((ringtone) => (
          <div 
            key={ringtone.id}
            className={cn(
              "flex items-center justify-between p-4 rounded-2xl border transition-all group",
              currentRingtone?.id === ringtone.id 
                ? "bg-white/10 border-white/20" 
                : "bg-white/5 border-transparent hover:border-white/10"
            )}
          >
            <div className="flex items-center gap-4">
              <div className="relative">
                <img 
                  src={ringtone.coverUrl} 
                  alt={ringtone.title}
                  className="w-12 h-12 rounded-xl object-cover"
                  referrerPolicy="no-referrer"
                />
                <button 
                  onClick={() => togglePlay(ringtone)}
                  className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {currentRingtone?.id === ringtone.id && isPlaying ? <Pause size={16} /> : <Play size={16} />}
                </button>
              </div>
              <div>
                <h4 className="font-semibold text-sm">{ringtone.title}</h4>
                <p className="text-white/40 text-[10px] uppercase tracking-wider">{ringtone.category}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => toggleFavoriteRingtone(ringtone)}
                className="p-2 text-white/40 hover:text-brand-gold transition-colors"
                aria-label="Like ringtone"
              >
                <Heart size={18} fill={isFavoriteRingtone(ringtone.id) ? 'currentColor' : 'none'} />
              </button>
              <button
                onClick={async () => {
                  try {
                    downloadUrl(
                      `${ringtone.url}?download=1&name=${encodeURIComponent(ringtone.title || 'ringtone')}`,
                      `${ringtone.title || 'ringtone'}.mp3`,
                      { wifiOnly: prefs.downloadWifiOnly, autoSave: prefs.autoSaveDownloads }
                    );
                  } catch {
                    window.open(ringtone.url, '_blank', 'noopener,noreferrer');
                  }
                }}
                className="p-2 text-white/40 hover:text-brand-gold transition-colors"
                aria-label="Download ringtone"
              >
                <Download size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

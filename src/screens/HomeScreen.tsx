import React, { useEffect, useMemo, useState } from 'react';
import { Search, Bell } from 'lucide-react';
import { CategoryScroll } from '../components/CategoryScroll';
import { WallpaperCard } from '../components/WallpaperCard';
import { YOUTH_VERSES } from '../constants';
import { AnimatePresence, motion } from 'motion/react';
import { useTelegramContent } from '../telegram/useTelegramContent';
import { usePrefs } from '../settings/usePrefs';

export const HomeScreen = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const verses = useMemo(() => YOUTH_VERSES.filter(v => v.reference.trim().length > 0), []);
  const [verseIndex, setVerseIndex] = useState(0);
  const { wallpapers: allWallpapers } = useTelegramContent();
  const { prefs } = usePrefs();

  const filteredWallpapers = allWallpapers.filter(wp => {
    const matchesCategory = selectedCategory === "All" || wp.category === selectedCategory;
    const matchesSearch = wp.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  useEffect(() => {
    if (!prefs.showVerseCard || !prefs.autoRotateVerse) return;
    if (verses.length <= 1) return;
    const id = window.setInterval(() => {
      setVerseIndex((i) => (i + 1) % verses.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, [prefs.autoRotateVerse, prefs.showVerseCard, verses.length]);

  const currentVerse = verses.length > 0 ? verses[verseIndex % verses.length] : undefined;

  return (
    <div className="px-0 pt-8">
      <header className="px-6 mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Stay Blessed 🙏</h1>
          <p className="text-white/40 text-sm">Welcome back to FaithVibe</p>
        </div>
        <button className="p-3 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors">
          <Bell size={20} />
        </button>
      </header>

      {prefs.showVerseCard ? (
        <div className="px-6 mb-6">
          <div className="w-full rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentVerse?.reference ?? 'no-verse'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="px-4 py-4"
              >
                <p className="text-xs text-white/50 font-medium">
                  {currentVerse?.reference ?? '—'}
                </p>

                {currentVerse?.text ? (
                  <p className="mt-2 text-[15px] leading-relaxed text-white/90">
                    {`“${currentVerse.text}”`}
                  </p>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      ) : null}

      <div className="px-6 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={20} />
          <input
            type="text"
            placeholder="Search wallpapers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:border-brand-gold/50 transition-colors"
          />
        </div>
      </div>

      <CategoryScroll 
        selectedCategory={selectedCategory} 
        onSelect={setSelectedCategory} 
      />

      <div className="px-6 mt-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Featured Wallpapers</h2>
          <button className="text-brand-gold text-sm font-medium">View All</button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {filteredWallpapers.map((wp) => (
            <WallpaperCard key={wp.id} wallpaper={wp} />
          ))}
        </div>
        
        {filteredWallpapers.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-white/40">No wallpapers found in this category.</p>
          </div>
        )}
      </div>
    </div>
  );
};

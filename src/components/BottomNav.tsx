import { motion } from 'motion/react';
import { Home, Image as ImageIcon, Music, Heart, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const BottomNav = () => {
  const location = useLocation();

  const navItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: ImageIcon, label: 'Wallpapers', path: '/wallpapers' },
    { icon: Music, label: 'Ringtones', path: '/ringtones' },
    { icon: Heart, label: 'Favorites', path: '/favorites' },
    { icon: User, label: 'Profile', path: '/profile' },
  ];

  return (
    <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[calc(100%-48px)] max-w-md bg-black/60 backdrop-blur-2xl border border-white/10 px-6 py-3 flex justify-between items-center z-50 rounded-[32px] shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        const Icon = item.icon;
        
        return (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex flex-col items-center gap-1 transition-all duration-300 relative",
              isActive ? "text-brand-gold scale-110" : "text-white/40 hover:text-white/60"
            )}
          >
            <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
            {isActive && (
              <motion.div 
                layoutId="nav-dot"
                className="absolute -bottom-1.5 w-1 h-1 bg-brand-gold rounded-full"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
};

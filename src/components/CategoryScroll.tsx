import React from 'react';
import { CATEGORIES } from '../constants';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CategoryScrollProps {
  selectedCategory: string;
  onSelect: (category: string) => void;
}

export const CategoryScroll = ({ selectedCategory, onSelect }: CategoryScrollProps) => {
  return (
    <div className="flex gap-3 overflow-x-auto hide-scrollbar px-6 py-4">
      {["All", ...CATEGORIES].map((category) => (
        <button
          key={category}
          onClick={() => onSelect(category)}
          className={cn(
            "px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all border",
            selectedCategory === category
              ? "bg-brand-gold border-brand-gold text-black"
              : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
          )}
        >
          {category}
        </button>
      ))}
    </div>
  );
};

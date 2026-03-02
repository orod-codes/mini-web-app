import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const slides = [
  {
    title: "Express Your Faith Every Day",
    description: "Personalize your device with beautiful Christian art and inspiring verses.",
    image: "https://images.unsplash.com/photo-1504052434569-70ad58210b97?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Download Christian Wallpapers",
    description: "High-quality wallpapers designed for modern believers. From Jesus art to minimal crosses.",
    image: "https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Set Powerful Worship Ringtones",
    description: "Carry the sound of worship wherever you go with our curated ringtone collection.",
    image: "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&q=80&w=800"
  }
];

export const Onboarding = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(prev => prev + 1);
    } else {
      localStorage.setItem('hasSeenOnboarding', 'true');
      navigate('/');
    }
  };

  return (
    <div className="fixed inset-0 bg-bg-dark flex flex-col overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.5 }}
          className="flex-1 flex flex-col"
        >
          <div className="relative h-[60%] w-full">
            <img 
              src={slides[currentSlide].image} 
              alt={slides[currentSlide].title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bg-dark via-bg-dark/20 to-transparent" />
          </div>
          
          <div className="flex-1 px-8 pt-8 flex flex-col items-center text-center">
            <h2 className="text-3xl font-bold mb-4 leading-tight">
              {slides[currentSlide].title}
            </h2>
            <p className="text-white/60 leading-relaxed">
              {slides[currentSlide].description}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="px-8 pb-12 flex flex-col items-center gap-8">
        <div className="flex gap-2">
          {slides.map((_, i) => (
            <div 
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === currentSlide ? "w-8 bg-brand-gold" : "w-2 bg-white/20"
              }`}
            />
          ))}
        </div>
        
        <button
          onClick={handleNext}
          className="w-full py-4 bg-brand-gold text-black font-bold rounded-2xl flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
        >
          {currentSlide === slides.length - 1 ? "Get Started" : "Next"}
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
};

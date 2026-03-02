import React from 'react';
import { ArrowLeft, HelpCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const ProfileHelpScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="px-6 pt-8">
      <header className="mb-8 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-3 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors"
          aria-label="Back"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold">Help & Support</h1>
          <p className="text-white/40 text-sm">How to use FaithVibe</p>
        </div>
      </header>

      <div className="space-y-3">
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <p className="font-semibold mb-3">FAQ</p>
          <div className="space-y-3 text-sm text-white/50">
            <div>
              <p className="text-white/80 font-medium">Why doesn’t the app show my uploads?</p>
              <p>Make sure the bot runner is on: <span className="font-mono">npm run telegram:run</span> (or <span className="font-mono">dev:all</span>).</p>
            </div>
            <div>
              <p className="text-white/80 font-medium">Can the app set my phone wallpaper/ringtone automatically?</p>
              <p>Web apps can’t. Android native app can; iPhone is very limited.</p>
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <HelpCircle size={18} className="text-white/60" />
            <p className="font-semibold">Upload from Telegram</p>
          </div>
          <p className="text-sm text-white/50 leading-relaxed">
            In Telegram, send <span className="font-mono">/start</span>, choose Wallpaper or Ringtone, choose a category,
            then send the photo/audio. Your content shows up in the app automatically.
          </p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <p className="font-semibold mb-2">Manage content</p>
          <p className="text-sm text-white/50 leading-relaxed">
            In Telegram, send <span className="font-mono">/manage</span> to edit title/category or delete items.
          </p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <p className="font-semibold mb-2">Running</p>
          <p className="text-sm text-white/50 leading-relaxed">
            Use <span className="font-mono">npm run dev:all</span> to run the website + Telegram bot together.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => (window.location.href = 'mailto:support@faithvibe.app?subject=FaithVibe%20Support')}
            className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
          >
            <p className="font-semibold">Contact support</p>
            <p className="text-xs text-white/40 mt-1">Email form</p>
          </button>
          <button
            type="button"
            onClick={() => (window.location.href = 'mailto:bugs@faithvibe.app?subject=Bug%20Report%20(FaithVibe)')}
            className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
          >
            <p className="font-semibold">Report bug</p>
            <p className="text-xs text-white/40 mt-1">Email bug report</p>
          </button>
          <button
            type="button"
            onClick={() => (window.location.href = 'mailto:features@faithvibe.app?subject=Feature%20Suggestion%20(FaithVibe)')}
            className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
          >
            <p className="font-semibold">Suggest feature</p>
            <p className="text-xs text-white/40 mt-1">Email suggestion</p>
          </button>
          <button
            type="button"
            onClick={() => window.open('https://play.google.com/store', '_blank', 'noopener,noreferrer')}
            className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
          >
            <p className="font-semibold">Rate app</p>
            <p className="text-xs text-white/40 mt-1">Play Store link</p>
          </button>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <p className="font-semibold mb-3">Policies</p>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => alert('Terms & Conditions (placeholder)')}
              className="w-full text-left p-3 rounded-2xl bg-black/20 border border-white/10 hover:bg-white/10 transition-colors"
            >
              Terms & Conditions
            </button>
            <button
              type="button"
              onClick={() => alert('Privacy Policy (placeholder)')}
              className="w-full text-left p-3 rounded-2xl bg-black/20 border border-white/10 hover:bg-white/10 transition-colors"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


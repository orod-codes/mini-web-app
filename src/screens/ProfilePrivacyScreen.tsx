import React from 'react';
import { ArrowLeft, Shield, Trash2, Download, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { saveFavorites } from '../favorites/storage';
import { loadFavorites } from '../favorites/storage';
import { loadPrefs } from '../settings/prefs';
import { usePrefs } from '../settings/usePrefs';

export const ProfilePrivacyScreen = () => {
  const navigate = useNavigate();
  const { prefs, set } = usePrefs();

  const clearFavorites = () => {
    saveFavorites({ wallpapers: {}, ringtones: {} });
    alert('Favorites cleared.');
  };

  const clearLocalPrefs = () => {
    localStorage.removeItem('faithvibe_prefs_v1');
    window.dispatchEvent(new Event('prefs:changed'));
    alert('Preferences reset.');
  };

  const downloadMyData = async () => {
    const favorites = loadFavorites();
    const prefsNow = loadPrefs();
    let telegramContent: any = null;
    try {
      const res = await fetch('/api/content');
      telegramContent = await res.json();
    } catch {
      telegramContent = null;
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      prefs: prefsNow,
      favorites,
      telegramContent,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'faithvibe-data.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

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
          <h1 className="text-2xl font-bold">Privacy & Security</h1>
          <p className="text-white/40 text-sm">Local data controls</p>
        </div>
      </header>

      <div className="space-y-3">
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <Shield size={18} className="text-white/60" />
            <p className="font-semibold">Your data</p>
          </div>
          <p className="text-sm text-white/50 leading-relaxed">
            Favorites and settings are stored locally in your browser. Telegram uploads are stored by your bot on your machine.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadMyData}
          className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Download size={18} className="text-white/60" />
            <span className="font-medium">Download my data</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            // Web limitation: real biometric lock requires native app or WebAuthn flow.
            // We keep a toggle for future mobile build.
            set({ biometricLock: !prefs.biometricLock });
            alert('Biometric lock is a placeholder on web. Works fully in a native app build.');
          }}
          className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Lock size={18} className="text-white/60" />
            <span className="font-medium">Biometric lock</span>
          </div>
          <span className="text-xs text-white/40">{prefs.biometricLock ? 'On' : 'Off'}</span>
        </button>

        <button
          type="button"
          onClick={clearFavorites}
          className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Trash2 size={18} className="text-white/60" />
            <span className="font-medium">Clear favorites</span>
          </div>
        </button>

        <button
          type="button"
          onClick={clearLocalPrefs}
          className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Trash2 size={18} className="text-white/60" />
            <span className="font-medium">Reset preferences</span>
          </div>
        </button>
      </div>
    </div>
  );
};


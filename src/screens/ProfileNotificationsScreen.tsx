import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePrefs } from '../settings/usePrefs';

export const ProfileNotificationsScreen = () => {
  const navigate = useNavigate();
  const { prefs, toggle, set } = usePrefs();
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
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-white/40 text-sm">In-app notifications</p>
        </div>
      </header>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => toggle('muteAllNotifications')}
          className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-transparent hover:border-white/10 transition-all"
        >
          <div className="text-left">
            <p className="font-medium">Mute all notifications</p>
            <p className="text-xs text-white/40 mt-1">Disables all reminders inside the app</p>
          </div>
          <div className={['w-12 h-7 rounded-full p-1 transition-colors', prefs.muteAllNotifications ? 'bg-brand-gold' : 'bg-white/10'].join(' ')}>
            <div className={['w-5 h-5 rounded-full transition-transform', prefs.muteAllNotifications ? 'translate-x-5 bg-black' : 'translate-x-0 bg-white/70'].join(' ')} />
          </div>
        </button>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <p className="text-sm font-semibold mb-4">Reminders</p>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-sm">Daily Bible verse reminder</p>
                <p className="text-xs text-white/40">Time picker</p>
              </div>
              <input
                type="time"
                value={prefs.dailyVerseReminderTime}
                onChange={(e) => set({ dailyVerseReminderTime: e.target.value })}
                className="bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-sm"
                disabled={prefs.muteAllNotifications}
              />
              <input
                type="checkbox"
                checked={prefs.dailyVerseReminderEnabled}
                onChange={() => toggle('dailyVerseReminderEnabled')}
                disabled={prefs.muteAllNotifications}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-sm">Prayer reminder</p>
                <p className="text-xs text-white/40">Time picker</p>
              </div>
              <input
                type="time"
                value={prefs.prayerReminderTime}
                onChange={(e) => set({ prayerReminderTime: e.target.value })}
                className="bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-sm"
                disabled={prefs.muteAllNotifications}
              />
              <input
                type="checkbox"
                checked={prefs.prayerReminderEnabled}
                onChange={() => toggle('prayerReminderEnabled')}
                disabled={prefs.muteAllNotifications}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Weekly devotional notification</p>
                <p className="text-xs text-white/40">In-app reminder</p>
              </div>
              <input
                type="checkbox"
                checked={prefs.weeklyDevotionalEnabled}
                onChange={() => toggle('weeklyDevotionalEnabled')}
                disabled={prefs.muteAllNotifications}
              />
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <p className="text-sm font-semibold mb-4">Alerts</p>
          <div className="space-y-3">
            <label className="flex items-center justify-between">
              <span className="text-sm">New ringtone alert</span>
              <input type="checkbox" checked={prefs.newRingtoneAlert} onChange={() => toggle('newRingtoneAlert')} disabled={prefs.muteAllNotifications} />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-sm">New wallpaper alert</span>
              <input type="checkbox" checked={prefs.newWallpaperAlert} onChange={() => toggle('newWallpaperAlert')} disabled={prefs.muteAllNotifications} />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-sm">Special youth event notification</span>
              <input type="checkbox" checked={prefs.youthEventAlert} onChange={() => toggle('youthEventAlert')} disabled={prefs.muteAllNotifications} />
            </label>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
          <p className="text-sm text-white/50 leading-relaxed">
            Note: These are <span className="font-semibold">in-app</span> reminders. Browser push notifications need extra setup (PWA + permission).
          </p>
        </div>
      </div>
    </div>
  );
};


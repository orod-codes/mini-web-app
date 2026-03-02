export type FaithVibePrefs = {
  theme: 'dark' | 'light' | 'system';
  language: 'en' | 'am' | 'sw';
  fontSize: 'small' | 'medium' | 'large';

  showVerseCard: boolean;
  autoRotateVerse: boolean;
  ringtoneAutoPlay: boolean;
  ringtonePreviewVolume: number; // 0..1
  wallpaperQuality: 'hd' | 'fhd' | '4k';

  dataSaver: boolean;
  downloadWifiOnly: boolean;
  autoSaveDownloads: boolean;

  // Notifications (in-app reminders)
  muteAllNotifications: boolean;
  dailyVerseReminderEnabled: boolean;
  dailyVerseReminderTime: string; // "HH:MM"
  prayerReminderEnabled: boolean;
  prayerReminderTime: string;
  weeklyDevotionalEnabled: boolean;
  newRingtoneAlert: boolean;
  newWallpaperAlert: boolean;
  youthEventAlert: boolean;

  biometricLock: boolean;
};

const KEY = 'faithvibe_prefs_v1';

export const defaultPrefs: FaithVibePrefs = {
  theme: 'dark',
  language: 'en',
  fontSize: 'medium',

  showVerseCard: true,
  autoRotateVerse: true,
  ringtoneAutoPlay: true,
  ringtonePreviewVolume: 0.8,
  wallpaperQuality: 'fhd',

  dataSaver: false,
  downloadWifiOnly: false,
  autoSaveDownloads: true,

  muteAllNotifications: false,
  dailyVerseReminderEnabled: false,
  dailyVerseReminderTime: '08:00',
  prayerReminderEnabled: false,
  prayerReminderTime: '20:00',
  weeklyDevotionalEnabled: false,
  newRingtoneAlert: true,
  newWallpaperAlert: true,
  youthEventAlert: true,

  biometricLock: false,
};

export function loadPrefs(): FaithVibePrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultPrefs;
    const parsed = JSON.parse(raw) as Partial<FaithVibePrefs>;
    return { ...defaultPrefs, ...parsed };
  } catch {
    return defaultPrefs;
  }
}

export function savePrefs(prefs: FaithVibePrefs) {
  localStorage.setItem(KEY, JSON.stringify(prefs));
  window.dispatchEvent(new Event('prefs:changed'));
}


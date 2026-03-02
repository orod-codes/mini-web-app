import { useEffect, useRef } from 'react';
import { loadPrefs } from '../settings/prefs';

function nowHHMM(d: Date) {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function ReminderBootstrap() {
  const lastFiredRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const tick = () => {
      const prefs = loadPrefs();
      if (prefs.muteAllNotifications) return;

      const hhmm = nowHHMM(new Date());

      const fireOncePerMinute = (key: string, text: string) => {
        if (lastFiredRef.current[key] === hhmm) return;
        lastFiredRef.current[key] = hhmm;
        // Simple in-app notification.
        alert(text);
      };

      if (prefs.dailyVerseReminderEnabled && prefs.dailyVerseReminderTime === hhmm) {
        fireOncePerMinute('dailyVerse', '📖 Daily Bible Verse reminder');
      }
      if (prefs.prayerReminderEnabled && prefs.prayerReminderTime === hhmm) {
        fireOncePerMinute('prayer', '🙏 Prayer reminder');
      }
      // Weekly devotional: basic Sunday 09:00
      if (prefs.weeklyDevotionalEnabled) {
        const d = new Date();
        const isSunday = d.getDay() === 0;
        if (isSunday && hhmm === '09:00') {
          fireOncePerMinute('weeklyDevotional', '📖 Weekly devotional');
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 20_000);
    return () => window.clearInterval(id);
  }, []);

  return null;
}


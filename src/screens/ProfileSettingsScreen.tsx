import React from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePrefs } from '../settings/usePrefs';

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[10px] text-white/30 uppercase tracking-[0.3em] mt-8 mb-3">{children}</p>
);

const ToggleRow = ({
  label,
  value,
  onChange,
  description,
}: {
  label: string;
  value: boolean;
  onChange: () => void;
  description?: string;
}) => {
  return (
    <button
      type="button"
      onClick={onChange}
      className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-transparent hover:border-white/10 transition-all"
    >
      <div className="text-left">
        <p className="font-medium">{label}</p>
        {description ? <p className="text-xs text-white/40 mt-1">{description}</p> : null}
      </div>
      <div
        className={[
          'w-12 h-7 rounded-full p-1 transition-colors',
          value ? 'bg-brand-gold' : 'bg-white/10',
        ].join(' ')}
      >
        <div
          className={[
            'w-5 h-5 rounded-full transition-transform',
            value ? 'translate-x-5 bg-black' : 'translate-x-0 bg-white/70',
          ].join(' ')}
        />
      </div>
    </button>
  );
};

const SelectRow = ({
  label,
  value,
  options,
  onChange,
  description,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  description?: string;
}) => {
  return (
    <div className="w-full p-4 bg-white/5 rounded-2xl border border-transparent hover:border-white/10 transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="text-left">
          <p className="font-medium">{label}</p>
          {description ? <p className="text-xs text-white/40 mt-1">{description}</p> : null}
        </div>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

const SliderRow = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
  description,
  rightLabel,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  description?: string;
  rightLabel?: string;
}) => {
  return (
    <div className="w-full p-4 bg-white/5 rounded-2xl border border-transparent hover:border-white/10 transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="text-left">
          <p className="font-medium">{label}</p>
          {description ? <p className="text-xs text-white/40 mt-1">{description}</p> : null}
        </div>
        <p className="text-xs text-white/50 font-mono">{rightLabel ?? value.toFixed(2)}</p>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full mt-3 accent-brand-gold"
      />
    </div>
  );
};

export const ProfileSettingsScreen = () => {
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
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-white/40 text-sm">Customize your experience</p>
        </div>
      </header>

      <SectionTitle>App Preferences</SectionTitle>
      <div className="space-y-3">
        <SelectRow
          label="Theme"
          value={prefs.theme}
          onChange={(v) => set({ theme: v as any })}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
            { value: 'system', label: 'System' },
          ]}
          description="Dark / Light / System"
        />

        <SelectRow
          label="Language"
          value={prefs.language}
          onChange={(v) => set({ language: v as any })}
          options={[
            { value: 'en', label: 'English' },
            { value: 'am', label: 'Amharic' },
            { value: 'sw', label: 'Swahili' },
          ]}
          description="Language selection"
        />

        <SelectRow
          label="Font size"
          value={prefs.fontSize}
          onChange={(v) => set({ fontSize: v as any })}
          options={[
            { value: 'small', label: 'Small' },
            { value: 'medium', label: 'Medium' },
            { value: 'large', label: 'Large' },
          ]}
          description="Small / Medium / Large"
        />

        <SliderRow
          label="Default ringtone volume preview"
          value={prefs.ringtonePreviewVolume}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => set({ ringtonePreviewVolume: v })}
          rightLabel={`${Math.round(prefs.ringtonePreviewVolume * 100)}%`}
        />

        <SelectRow
          label="Wallpaper quality"
          value={prefs.wallpaperQuality}
          onChange={(v) => set({ wallpaperQuality: v as any })}
          options={[
            { value: 'hd', label: 'HD' },
            { value: 'fhd', label: 'Full HD' },
            { value: '4k', label: '4K' },
          ]}
          description="HD / Full HD / 4K (display preference)"
        />

        <ToggleRow
          label="Download only on Wi‑Fi"
          value={prefs.downloadWifiOnly}
          onChange={() => toggle('downloadWifiOnly')}
          description="Blocks downloads on mobile data (best-effort)"
        />

        <ToggleRow
          label="Auto save downloads"
          value={prefs.autoSaveDownloads}
          onChange={() => toggle('autoSaveDownloads')}
          description="If off, download buttons will open the file instead"
        />

        <ToggleRow
          label="Show verse card"
          value={prefs.showVerseCard}
          onChange={() => toggle('showVerseCard')}
          description="Show/hide the verse section on Home"
        />

        <ToggleRow
          label="Auto-rotate verse"
          value={prefs.autoRotateVerse}
          onChange={() => toggle('autoRotateVerse')}
          description="Automatically change the verse every few seconds"
        />

        <ToggleRow
          label="Ringtone autoplay"
          value={prefs.ringtoneAutoPlay}
          onChange={() => toggle('ringtoneAutoPlay')}
          description="Auto play when you pick a ringtone"
        />

        <ToggleRow
          label="Data saver"
          value={prefs.dataSaver}
          onChange={() => set({ dataSaver: !prefs.dataSaver })}
          description="Prefer fewer background refreshes"
        />
      </div>

      <div className="mt-10">
        <button
          type="button"
          onClick={() => alert('Coming soon')}
          className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors"
        >
          <span className="font-medium">Advanced</span>
          <ChevronRight size={18} className="text-white/20" />
        </button>
      </div>
    </div>
  );
};


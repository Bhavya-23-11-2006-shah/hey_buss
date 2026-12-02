import React from 'react';
import { useStore } from '../store/useStore';
import { useDisplay } from '../lib/useDisplay';
import { Localized } from '../utils/Localized';

export const SettingsPage: React.FC = () => {
  const profile = useStore((state) => state.profile);
  const setProfile = useStore((state) => state.setProfile);
  const shareLocationForSos = useStore((state) => state.shareLocationForSos);
  const setShareLocationForSos = useStore((state) => state.setShareLocationForSos);
  const { theme, setTheme, textScale, setTextScale, reduceMotion, setReduceMotion } = useDisplay();

  return (
    <Localized>
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      <header className="space-y-2">
        <h1 className="text-2xl font-black text-ink">Settings</h1>
        <p className="text-sm text-muted">Change display, language, motion, and location preferences. Passenger details are in Profile.</p>
      </header>

      <section className="card p-5 bg-white space-y-4" aria-labelledby="language-settings">
        <h2 id="language-settings" className="text-lg font-bold text-ink">Language</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" aria-pressed={profile.language === 'en'} onClick={() => setProfile({ language: 'en' })} className="min-h-[44px] px-4 border-2 border-cobalt rounded-btn font-bold">English</button>
          <button type="button" aria-pressed={profile.language === 'hi'} onClick={() => setProfile({ language: 'hi' })} className="min-h-[44px] px-4 border-2 border-cobalt rounded-btn font-bold">हिंदी</button>
        </div>
      </section>

      <section className="card p-5 bg-white space-y-4" aria-labelledby="display-settings">
        <h2 id="display-settings" className="text-lg font-bold text-ink">Display and motion</h2>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-ink">Colour theme</legend>
          <div className="flex flex-wrap gap-2">
            {(['light', 'dark', 'hc'] as const).map((value) => (
              <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)} className="min-h-[44px] px-4 border border-neutral-400 rounded-btn font-bold">
                {value === 'hc' ? 'High contrast' : value === 'dark' ? 'Dark' : 'Light'}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-ink">Text size</legend>
          <div className="flex flex-wrap gap-2">
            {[100, 125, 150, 200].map((value) => (
              <button key={value} type="button" aria-pressed={textScale === value} onClick={() => setTextScale(value)} className="min-h-[44px] min-w-[64px] px-3 border border-neutral-400 rounded-btn font-bold">
                {value}%
              </button>
            ))}
          </div>
        </fieldset>
        <label className="flex min-h-[44px] items-center gap-3 font-semibold text-ink">
          <input type="checkbox" checked={reduceMotion} onChange={(event) => setReduceMotion(event.target.checked)} className="h-5 w-5" />
          Reduce animation and motion
        </label>
      </section>

      <section className="card p-5 bg-white space-y-3" aria-labelledby="location-settings">
        <h2 id="location-settings" className="text-lg font-bold text-ink">Emergency location</h2>
        <p className="text-sm text-muted">Location is requested only if you choose to send an SOS. The demo cannot contact emergency services.</p>
        <label className="flex min-h-[44px] items-center gap-3 font-semibold text-ink">
          <input type="checkbox" checked={shareLocationForSos} onChange={(event) => setShareLocationForSos(event.target.checked)} className="h-5 w-5" />
          Include my location with Hey Buss SOS alerts
        </label>
      </section>
    </div>
    </Localized>
  );
};

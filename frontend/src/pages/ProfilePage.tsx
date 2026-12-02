import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import type { Need } from '../types';
import { Localized } from '../utils/Localized';

const NEED_OPTIONS: Array<{ id: Need; label: string; help: string }> = [
  { id: 'blind', label: 'Blind or low vision', help: 'Screen reader support and voice controls.' },
  { id: 'deaf', label: 'Deaf or hard of hearing', help: 'Captions and visual alerts.' },
  { id: 'wheelchair', label: 'Wheelchair user', help: 'Filter for trips with an accessible ramp bay.' },
];

const HELP_OPTIONS = [
  'I need the hydraulic ramp',
  'Please speak facing me directly',
  'Please wait until I am seated',
  'Announce my destination stop',
  'Guide me to the accessible bay',
];

export const ProfilePage: React.FC = () => {
  const profile = useStore((state) => state.profile);
  const setProfile = useStore((state) => state.setProfile);
  const toggleNeed = useStore((state) => state.toggleNeed);
  const toggleHowToHelp = useStore((state) => state.toggleHowToHelp);
  const emergencyPhone = useStore((state) => state.emergencyPhone);
  const setEmergencyPhone = useStore((state) => state.setEmergencyPhone);
  const [name, setName] = useState(profile.name);
  const [customInstruction, setCustomInstruction] = useState('');
  const [saved, setSaved] = useState(false);

  const saveIdentity = (event: React.FormEvent) => {
    event.preventDefault();
    setProfile({ name: name.trim() || 'Passenger' });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const addCustomInstruction = (event: React.FormEvent) => {
    event.preventDefault();
    const instruction = customInstruction.trim();
    if (!instruction || profile.howToHelp.includes(instruction)) return;
    toggleHowToHelp(instruction);
    setCustomInstruction('');
  };

  return (
    <Localized>
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      <header className="space-y-2">
        <h1 className="text-2xl font-black text-ink">Passenger Profile</h1>
        <p className="text-sm text-muted">These details and assistance choices stay on this device. They are shown on your demo ticket; no bus crew receives them.</p>
      </header>

      <form onSubmit={saveIdentity} className="card p-5 bg-white space-y-4">
        <div className="space-y-1">
          <label htmlFor="profile-name" className="block text-sm font-bold text-ink">Passenger name</label>
          <input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoComplete="name" className="input min-h-[44px]" />
        </div>
        <div className="space-y-1">
          <label htmlFor="emergency-phone" className="block text-sm font-bold text-ink">Emergency contact phone</label>
          <input id="emergency-phone" type="tel" inputMode="tel" autoComplete="tel" value={emergencyPhone} onChange={(event) => setEmergencyPhone(event.target.value)} className="input min-h-[44px]" />
          <p className="text-xs text-muted">Stored on this device only. Hey Buss does not call this number.</p>
        </div>
        <button type="submit" className="min-h-[44px] px-5 rounded-btn bg-cobalt text-white font-bold">Save passenger name</button>
        {saved && <p role="status" className="text-sm font-semibold text-success">Profile saved on this device.</p>}
      </form>

      <section className="card p-5 bg-white space-y-4" aria-labelledby="profile-needs-heading">
        <h2 id="profile-needs-heading" className="text-lg font-bold text-ink">Access needs</h2>
        {NEED_OPTIONS.map((option) => (
          <label key={option.id} className="flex min-h-[56px] items-start gap-3 border-b border-neutral-200 py-3">
            <input type="checkbox" checked={profile.needs.includes(option.id)} onChange={() => toggleNeed(option.id)} className="mt-1 h-5 w-5" />
            <span><strong className="block text-ink">{option.label}</strong><span className="text-sm text-muted">{option.help}</span></span>
          </label>
        ))}
      </section>

      <section className="card p-5 bg-white space-y-3" aria-labelledby="profile-fare-heading">
        <h2 id="profile-fare-heading" className="text-lg font-bold text-ink">Free disability fare</h2>
        <label className="flex min-h-[56px] items-start gap-3 py-2">
          <input
            type="checkbox"
            checked={profile.disabilityFareEligible === true}
            onChange={(event) => setProfile({ disabilityFareEligible: event.target.checked })}
            className="mt-1 h-5 w-5"
          />
          <span>
            <strong className="block text-ink">I am a passenger with a disability and request the free fare</strong>
            <span className="text-sm text-muted">Hey Buss will show ₹0 total with no app or convenience fee. This choice is saved on this device; no diagnosis details are requested.</span>
          </span>
        </label>
        <p className="text-xs text-muted">Live operator reservations are not connected yet, so this fare preference does not create a real booking today.</p>
      </section>

      <section className="card p-5 bg-white space-y-4" aria-labelledby="assistance-notes-heading">
        <h2 id="assistance-notes-heading" className="text-lg font-bold text-ink">Assistance instructions</h2>
        <p className="text-sm text-muted">Selected instructions are saved immediately and included on the local ticket.</p>
        <div className="space-y-2">
          {HELP_OPTIONS.map((instruction) => (
            <label key={instruction} className="flex min-h-[44px] items-center gap-3 text-sm font-semibold text-ink">
              <input type="checkbox" checked={profile.howToHelp.includes(instruction)} onChange={() => toggleHowToHelp(instruction)} className="h-5 w-5" />
              {instruction}
            </label>
          ))}
        </div>
        <form onSubmit={addCustomInstruction} className="flex flex-col sm:flex-row gap-2">
          <label htmlFor="custom-assistance" className="sr-only">Add a custom assistance instruction</label>
          <input id="custom-assistance" value={customInstruction} onChange={(event) => setCustomInstruction(event.target.value)} maxLength={120} className="input min-h-[44px] flex-1" placeholder="Add a custom instruction" />
          <button type="submit" disabled={!customInstruction.trim()} className="min-h-[44px] px-4 rounded-btn border border-cobalt text-cobalt font-bold disabled:opacity-50">Add instruction</button>
        </form>
        {profile.howToHelp.some((instruction) => !HELP_OPTIONS.includes(instruction)) && (
          <ul className="list-disc pl-6 text-sm text-ink">
            {profile.howToHelp.filter((instruction) => !HELP_OPTIONS.includes(instruction)).map((instruction) => <li key={instruction}>{instruction}</li>)}
          </ul>
        )}
      </section>
    </div>
    </Localized>
  );
};

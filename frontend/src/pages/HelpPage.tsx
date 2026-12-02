import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Button } from '../components/ui/Button';
import { DeafPhraseCards } from '../components/DeafPhraseCards';
import { speakText, vibrateDevice } from '../utils/speech';
import {
  AlertIcon,
  VolumeIcon,
} from '../components/Icons';
import { Localized } from '../utils/Localized';

export const HelpPage: React.FC = () => {
  const profile = useStore((state) => state.profile);
  const setDestinationBoardText = useStore((state) => state.setDestinationBoardText);

  // Type-to-speak text box
  const [customText, setCustomText] = useState('');

  const handleSpeakCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;
    vibrateDevice(60);
    speakText(customText.trim(), profile.language);
    setDestinationBoardText(`SPEAKING: "${customText.trim()}"`);
    setCustomText('');
  };

  const handleQuickSpeak = (phrase: string) => {
    vibrateDevice(50);
    speakText(phrase, profile.language);
    setDestinationBoardText(phrase);
  };

  // Quick phrase buttons for non-verbal / speech difficulty
  const quickPhrases = [
    'Please lower the wheelchair ramp.',
    'Is this bus going to Salt Lake Sector V?',
    'Please wait for me to take my seat.',
    'Which stop is next?',
    'I need assistance getting off at Howrah Station.',
  ];

  // FAQ list
  const faqs = [
    {
      q: 'How does the driver know I need assistance?',
      a: 'Your assistance profile is saved in this browser and shown on your ticket. This demo does not send it to a bus crew.',
    },
    {
      q: 'What if a bus arrives and it is too crowded?',
      a: 'Tap "Take the next one" on your tracking screen. Hey Buss checks the next available trip in this demo; if none is available, the booking is cancelled and its wheelchair bay is released.',
    },
    {
      q: 'How do I start voice assistance?',
      a: 'Use the Talk button to start the microphone. Browser microphone permission is required, and you can stop listening at any time.',
    },
    {
      q: 'What does the Emergency SOS button do?',
      a: 'Tap SOS, review the confirmation, then choose Send or Cancel. It creates a demo alert only and does not contact emergency services. Location is included only when you enable sharing and allow browser location access.',
    },
  ];

  return (
    <Localized>
    <div className="space-y-8 max-w-3xl mx-auto pb-16">
      {/* Page explanation */}
      <div className="bg-surface border border-neutral-300 p-3 rounded-card text-xs text-muted flex items-center justify-between">
        <span>❓ <strong>Help:</strong> Accessibility support, tap-to-speak phrases, voice command cheat sheet, and emergency transit contacts.</span>
      </div>

      {/* Emergency Hotline Banner */}
      <section className="card p-5 bg-red-50 border-2 border-danger space-y-2" aria-label="Emergency transit support">
        <div className="flex items-center gap-2 text-danger font-bold text-base">
          <AlertIcon size={20} />
          <span>Emergency Services</span>
        </div>
        <p className="text-sm text-ink font-medium">
          For immediate danger, call the official emergency numbers. Hey Buss SOS is not an emergency service.
        </p>
        <div className="text-2xl font-black font-mono text-danger tabular">
          <a href="tel:112">112</a> / <a href="tel:100">100</a>
        </div>
        <a className="text-xs underline text-muted" href="https://kolkatapolice.gov.in/contact/" target="_blank" rel="noreferrer">
          Kolkata Police emergency contact details
        </a>
      </section>

      {/* Type-to-Speak (Communication Aid) */}
      <section className="card p-6 bg-white space-y-4" aria-labelledby="type-speak-heading">
        <div className="space-y-1">
          <h2 id="type-speak-heading" className="text-xl font-bold text-ink">
            Type-to-Speak Device
          </h2>
          <p className="text-sm text-muted">
            Type a sentence and tap Speak to have your device say it aloud to someone nearby.
          </p>
        </div>

        <form onSubmit={handleSpeakCustom} className="flex gap-2">
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="e.g. Please let me know when Esplanade is approaching"
            className="input flex-1 font-medium"
            aria-label="Sentence to speak out loud"
          />
          <Button type="submit" variant="primary" leftIcon={<VolumeIcon size={18} />}>
            Speak
          </Button>
        </form>

        {/* Tap-to-Speak Preset Quick Phrases */}
        <div className="space-y-2 pt-2">
          <span className="text-xs font-bold uppercase text-muted tracking-wider block">
            Tap-to-Speak Quick Phrases:
          </span>
          <div className="flex flex-wrap gap-2">
            {quickPhrases.map((phrase, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleQuickSpeak(phrase)}
                className="px-3 py-2 bg-surface hover:bg-neutral-200 border border-neutral-300 rounded-btn text-xs font-bold text-ink transition-colors flex items-center gap-1.5"
              >
                <VolumeIcon size={14} className="text-cobalt" />
                <span>{phrase}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Deaf Phrase Cards Component */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">Visual Communication Cards</h2>
        <DeafPhraseCards />
      </section>

      {/* Voice Assistant Cheat Sheet */}
      <section className="card p-6 bg-surface space-y-4" aria-labelledby="voice-commands-heading">
        <div className="space-y-1">
          <h2 id="voice-commands-heading" className="text-xl font-bold text-ink">
            Voice Assistant Phrases
          </h2>
          <p className="text-sm text-muted">
            Ask one question or combine route, stop, time, and accessibility questions in one sentence. Say “help” for examples.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="p-3 bg-white border border-neutral-300 rounded-btn space-y-1">
            <span className="font-bold text-cobalt">Route and stops</span>
            <p className="text-xs text-muted">“What stops are listed on S12 from Esplanade to Salt Lake Sector V?”</p>
          </div>
          <div className="p-3 bg-white border border-neutral-300 rounded-btn space-y-1">
            <span className="font-bold text-cobalt">Times and next bus</span>
            <p className="text-xs text-muted">“Tell me the S12 timings and the next bus.”</p>
            <p className="text-xs text-muted">“Which are all the bus timings?”</p>
          </div>
          <div className="p-3 bg-white border border-neutral-300 rounded-btn space-y-1">
            <span className="font-bold text-cobalt">Accessibility</span>
            <p className="text-xs text-muted">“Which A4 departures have a ramp and a free wheelchair space?”</p>
          </div>
          <div className="p-3 bg-white border border-neutral-300 rounded-btn space-y-1">
            <span className="font-bold text-cobalt">Plan and book</span>
            <p className="text-xs text-muted">“Book a demo bus from Esplanade to Salt Lake Sector V at 9am.”</p>
          </div>
          <div className="p-3 bg-white border border-neutral-300 rounded-btn space-y-1">
            <span className="font-bold text-cobalt">Trip status</span>
            <p className="text-xs text-muted">“Where is my bus?” or “When is the next accessible bus on S12?” Use the Track page button to reassign an existing demo booking.</p>
          </div>
          <div className="p-3 bg-white border border-neutral-300 rounded-btn space-y-1">
            <span className="font-bold text-cobalt">Help and SOS</span>
            <p className="text-xs text-muted">“What can I ask?” or “Emergency SOS.”</p>
          </div>
        </div>
        <p className="text-xs text-muted">
          Route times and accessibility are sample data. Intermediate stop sequences, live arrivals, transfers, and operator-verified details are not available in this demo.
        </p>
      </section>

      {/* Large-Text FAQ */}
      <section className="space-y-4" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-2xl font-bold text-ink">
          Frequently Asked Questions
        </h2>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <div key={i} className="card p-5 bg-white space-y-2">
              <h3 className="text-lg font-bold text-ink">{faq.q}</h3>
              <p className="text-sm text-muted leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
    </Localized>
  );
};

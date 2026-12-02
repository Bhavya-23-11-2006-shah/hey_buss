import React, { useRef, useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Header } from '../Header';
import { DestinationBoard } from '../DestinationBoard';
import { SosButton } from '../SosButton';
import { DisplaySettingsBar } from '../ui/DisplaySettingsBar';
import {
  HomeIcon,
  BookIcon,
  MapIcon,
  TicketIcon,
  HelpIcon,
  UserIcon,
  SettingsIcon,
  MicIcon,
} from '../Icons';
import { useStore } from '../../store/useStore';
import { ApiResponseError, apiClient } from '../../api/client';
import {
  speakText,
  vibrateDevice,
  isSpeechRecognitionSupported,
  createSpeechRecognizer,
} from '../../utils/speech';
import { Localized } from '../../utils/Localized';
import { translateText } from '../../utils/i18n';

export const AppShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const profile = useStore((state) => state.profile);
  const sessionId = useStore((state) => state.sessionId);
  const setActiveBooking = useStore((state) => state.setActiveBooking);
  const setBookingTimestamp = useStore((state) => state.setBookingTimestamp);
  const setDestinationBoardText = useStore((state) => state.setDestinationBoardText);
  const setVoiceStatus = useStore((state) => state.setVoiceStatus);
  const setVoiceTranscript = useStore((state) => state.setVoiceTranscript);
  const isScreenFlashing = useStore((state) => state.isScreenFlashing);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const voiceSessionActiveRef = useRef(false);
  const voiceProcessingRef = useRef(false);
  const skipNextPageAnnouncementRef = useRef(false);

  // Announce page change to screen reader & TTS in Blind mode
  useEffect(() => {
    document.documentElement.lang = profile.language;
    const titles: Record<string, string> = {
      '/': 'A bus that is ready for you.',
      '/app': 'Home',
      '/app/book': 'Book',
      '/app/track': 'Track',
      '/app/tickets': 'Tickets',
      '/app/help': 'Help',
      '/app/profile': 'Profile',
      '/app/settings': 'Settings',
    };
    document.title = `${translateText(titles[location.pathname] || 'Hey Buss', profile.language)} | Hey Buss`;
  }, [location.pathname, profile.language]);

  useEffect(() => {
    if (skipNextPageAnnouncementRef.current) {
      skipNextPageAnnouncementRef.current = false;
      return;
    }
    if (profile.needs.includes('blind')) {
      const pageNames: Record<string, string> = {
        '/': 'Landing screen. A bus that is ready for you.',
        '/app': 'Home screen. Quick booking and assistance.',
        '/app/book': 'Book a bus. Three step accessible booking.',
        '/app/track': 'Live bus tracking and stop timeline.',
        '/app/tickets': 'My tickets screen. Boarding passes and trip history.',
        '/app/help': 'Help screen. Voice cheat sheet and emergency details.',
        '/app/profile': 'Assistance profile settings.',
        '/app/settings': 'App display and accessibility settings.',
      };
      const text = pageNames[location.pathname] || 'Screen loaded';
      if (voiceSessionActiveRef.current) {
        voiceProcessingRef.current = true;
        recognitionRef.current?.stop();
        speakText(text, profile.language, () => {
          voiceProcessingRef.current = false;
          if (voiceSessionActiveRef.current) {
            try { recognitionRef.current?.start(); } catch { /* already listening */ }
          }
        });
      } else {
        speakText(text, profile.language);
      }
    }
  }, [location.pathname, profile]);

  useEffect(() => () => {
    voiceSessionActiveRef.current = false;
    voiceProcessingRef.current = false;
    setVoiceStatus('idle');
    recognitionRef.current?.abort();
    window.speechSynthesis?.cancel();
  }, [setVoiceStatus]);

  // Voice handler
  const processVoiceTranscript = async (transcript: string) => {
    if (!transcript.trim()) return;
    if (voiceProcessingRef.current) return;
    voiceProcessingRef.current = true;
    setVoiceTranscript(transcript.trim());
    setVoiceStatus('processing');
    recognitionRef.current?.stop();
    setDestinationBoardText(`LISTENING: "${transcript}"`);

    const resumeListening = () => {
      voiceProcessingRef.current = false;
      if (!voiceSessionActiveRef.current) return;
      setVoiceStatus('listening');
      window.setTimeout(() => {
        const current = recognitionRef.current;
        if (!current || !voiceSessionActiveRef.current) return;
        try { current.start(); } catch { /* already listening */ }
      }, 300);
    };

    let clean = transcript.toLowerCase();
    const wakePhrases = ['hey buss', 'hey bus', 'hey boss', 'a bus', 'hey bas'];
    for (const wp of wakePhrases) {
      if (clean.startsWith(wp)) {
        clean = clean.replace(wp, '').trim();
      }
    }

    try {
      const response = await apiClient.sendVoiceIntent(clean || transcript, sessionId, profile);
      setDestinationBoardText(response.spokenReply);

      if (response.uiAction.type === 'SHOW_TRIPS' && response.uiAction.trips) {
        voiceSessionActiveRef.current = false;
        recognitionRef.current?.stop();
        setVoiceStatus('done');
        speakText(response.spokenReply, profile.language);
        if (location.pathname !== '/app/book') skipNextPageAnnouncementRef.current = true;
        navigate('/app/book', { state: { voiceResponse: response } });
      } else if (response.uiAction.type === 'ASK_CONFIRM' && response.uiAction.trips) {
        if (location.pathname !== '/app/book') skipNextPageAnnouncementRef.current = true;
        navigate('/app/book', { state: { voiceResponse: response } });
        speakText(response.spokenReply, profile.language, resumeListening);
      } else if (response.uiAction.type === 'BOOKED' && response.uiAction.booking) {
        voiceSessionActiveRef.current = false;
        recognitionRef.current?.stop();
        setVoiceStatus('done');
        speakText(response.spokenReply, profile.language);
        setActiveBooking(response.uiAction.booking);
        setBookingTimestamp(Date.now());
        if (location.pathname !== '/app/tickets') skipNextPageAnnouncementRef.current = true;
        navigate('/app/tickets');
      } else if (response.uiAction.type === 'SHOW_TRACKING') {
        voiceSessionActiveRef.current = false;
        recognitionRef.current?.stop();
        setVoiceStatus('done');
        speakText(response.spokenReply, profile.language);
        const path = useStore.getState().activeBooking ? '/app/tickets' : '/app/track';
        if (location.pathname !== path) skipNextPageAnnouncementRef.current = true;
        navigate(path);
      } else if (response.uiAction.type === 'SOS') {
        voiceSessionActiveRef.current = false;
        recognitionRef.current?.stop();
        setVoiceStatus('done');
        const sosMessage = profile.language === 'hi'
          ? 'SOS की पुष्टि खुल गई है। डेमो अलर्ट भेजने के लिए स्क्रीन पर पुष्टि करें। यह आपातकालीन सेवाओं से संपर्क नहीं करता। तत्काल खतरे में 112 पर कॉल करें।'
          : 'SOS confirmation is open. Confirm on screen to send a demo alert; this does not contact emergency services. If you are in immediate danger, call 112.';
        setDestinationBoardText(sosMessage);
        speakText(sosMessage, profile.language);
        window.dispatchEvent(new Event('hey-buss:request-sos'));
      } else {
        speakText(response.spokenReply, profile.language, resumeListening);
      }
    } catch (err) {
      console.warn('Voice processing error:', err);
      const providerUnavailable = err instanceof ApiResponseError && err.code === 'PROVIDERS_NOT_CONFIGURED';
      const errMsg = providerUnavailable
        ? profile.language === 'hi'
          ? 'लाइव बस बुकिंग अभी जुड़ी नहीं है। कोई बुकिंग नहीं हुई है।'
          : 'Live bus booking is not connected yet. No booking was made. Please contact the bus operator.'
        : err instanceof ApiResponseError
          ? err.message
          : profile.language === 'hi'
            ? 'लाइव सेवा से संपर्क नहीं हो पाया। कोई बुकिंग नहीं हुई है। फिर से बोलें या टाइप करके प्रयास करें।'
            : 'I could not reach the live bus service. No booking was made. Please try again or type your request.';
      if (providerUnavailable) {
        voiceSessionActiveRef.current = false;
        recognitionRef.current?.abort();
        recognitionRef.current = null;
        setIsListening(false);
        setVoiceStatus('error');
        setDestinationBoardText(errMsg);
        speakText(errMsg, profile.language);
      } else {
        setDestinationBoardText(errMsg);
        setVoiceStatus('processing');
        speakText(errMsg, profile.language, resumeListening);
      }
    } finally {
      if (!voiceSessionActiveRef.current) voiceProcessingRef.current = false;
    }
  };

  const startVoice = () => {
    vibrateDevice(80);
    if (!isSpeechRecognitionSupported()) {
      voiceSessionActiveRef.current = false;
      voiceProcessingRef.current = false;
      setIsListening(false);
      setVoiceStatus('error');
      const message = 'Speech recognition not supported in this browser. Please use keyboard or buttons.';
      setDestinationBoardText(message);
      speakText(message, profile.language);
      return;
    }

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }

      voiceSessionActiveRef.current = true;
      voiceProcessingRef.current = false;
      setVoiceStatus('permission');
      const rec = createSpeechRecognizer(
        profile.language,
        (transcript) => {
          processVoiceTranscript(transcript);
        },
        (error) => {
          if (error === 'aborted') return;
          voiceSessionActiveRef.current = false;
          voiceProcessingRef.current = false;
          setIsListening(false);
          setVoiceStatus('error');
          const message = error === 'not-allowed'
            ? 'Microphone access is blocked. Allow microphone access in your browser, then try again.'
            : error === 'no-speech'
              ? 'No speech was heard. Tap Retry voice or use the booking form to type your trip.'
              : error === 'audio-capture'
                ? 'No microphone was found. Connect a microphone, then retry or use the booking form.'
                : `Voice recognition stopped (${error}). Retry voice or use the booking form.`;
          setDestinationBoardText(message);
          speakText(message, profile.language);
        },
        () => {
          if (voiceSessionActiveRef.current && !voiceProcessingRef.current) {
            window.setTimeout(() => {
              try { rec?.start(); setVoiceStatus('listening'); } catch { /* already listening */ }
            }, 300);
          } else if (!voiceSessionActiveRef.current) {
            setIsListening(false);
          }
        },
        true,
        (interim) => setDestinationBoardText(`HEARING: "${interim}"`),
        () => {
          setIsListening(true);
          setVoiceStatus('listening');
          setDestinationBoardText(profile.language === 'hi' ? 'सुन रहा हूँ। आप कहाँ जाना चाहते हैं?' : 'Listening. Where would you like to go?');
        }
      );

      if (rec) {
        recognitionRef.current = rec;
        setDestinationBoardText(profile.language === 'hi' ? 'माइक्रोफ़ोन शुरू हो रहा है। अनुमति माँगे तो अनुमति दें।' : 'Starting microphone. Allow access if your browser asks.');
        rec.start();
      }
    } catch {
      voiceSessionActiveRef.current = false;
      voiceProcessingRef.current = false;
      setIsListening(false);
      setVoiceStatus('error');
      const message = 'Could not start the microphone. Check browser permission, then retry or use the booking form.';
      setDestinationBoardText(message);
      speakText(message, profile.language);
    }
  };

  const stopVoice = () => {
    voiceSessionActiveRef.current = false;
    voiceProcessingRef.current = false;
    setVoiceStatus('idle');
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
    window.speechSynthesis?.cancel();
    setIsListening(false);
  };

  useEffect(() => {
    const stop = () => stopVoice();
    const start = () => startVoice();
    window.addEventListener('hey-buss:stop-voice', stop);
    window.addEventListener('hey-buss:start-voice', start);
    return () => {
      window.removeEventListener('hey-buss:stop-voice', stop);
      window.removeEventListener('hey-buss:start-voice', start);
    };
  });

  const navItems = [
    { to: '/app', label: 'Home', icon: HomeIcon, end: true },
    { to: '/app/book', label: 'Book', icon: BookIcon },
    { to: '/app/track', label: 'Track', icon: MapIcon },
    { to: '/app/tickets', label: 'Tickets', icon: TicketIcon },
    { to: '/app/help', label: 'Help', icon: HelpIcon },
  ];

  const desktopExtraItems = [
    { to: '/app/profile', label: 'Profile', icon: UserIcon },
    { to: '/app/settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <Localized>
    <div
      className={`min-h-screen bg-white text-ink flex flex-col font-sans transition-colors duration-200 ${
        isScreenFlashing ? 'flash-alert' : ''
      }`}
    >
      {/* Skip to Content link on every page */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Screen Reader Live Region for status notifications */}
      <div aria-live="assertive" className="sr-only" role="status" />

      {/* Header with Wordmark, Talk button, Language, Settings */}
      <Header
        onTalkClick={isListening ? stopVoice : startVoice}
        isListening={isListening}
      />

      {/* Slim Signature Dark Destination Board Strip */}
      <DestinationBoard />

      {/* Accessibility Display Settings Bar (A-, A+, theme, motion, read aloud) */}
      <DisplaySettingsBar />

      {/* Main Container with Desktop Sidebar + Main Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        {/* Desktop Sidebar (visible on md: and above) */}
        <aside
          aria-label="Desktop navigation sidebar"
          className="hidden md:flex flex-col w-64 p-4 border-r border-neutral-300 bg-surface flex-shrink-0 space-y-6"
        >
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted px-3">
              Main Menu
            </span>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-btn font-bold text-base transition-colors ${
                      isActive
                        ? 'bg-cobalt text-white shadow-sm'
                        : 'text-ink hover:bg-neutral-200'
                    }`
                  }
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>

          <div className="pt-4 border-t border-neutral-300 space-y-1">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted px-3">
              Preferences
            </span>
            {desktopExtraItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-btn font-bold text-base transition-colors ${
                      isActive
                        ? 'bg-cobalt text-white shadow-sm'
                        : 'text-ink hover:bg-neutral-200'
                    }`
                  }
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>

          {/* Sidebar Passenger Card */}
          <div className="mt-auto p-3.5 bg-white border border-neutral-300 rounded-card space-y-1 text-xs">
            <div className="font-bold text-ink">
              {profile.name || 'Passenger'}
            </div>
            <div className="text-muted truncate">
              {profile.needs.length > 0 ? profile.needs.join(', ') : 'Standard transit'}
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full min-w-0 p-4 sm:p-6 lg:p-8 mb-nav md:mb-0 focus:outline-none"
        >
          <Outlet />
        </main>
      </div>

      {/* Floating Emergency SOS Button on every page */}
      <SosButton floating={true} />

      {/* Mobile Fixed Bottom Tab Bar (under 768px) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-neutral-300 pb-safe shadow-lg"
      >
        <div className="grid grid-cols-4 gap-1 px-2 py-1">
          <NavLink to="/app" end className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`} aria-label="Home"><HomeIcon size={20} /><span>Home</span></NavLink>
          <NavLink to="/app/book" className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`} aria-label="Book a bus"><BookIcon size={20} /><span>Book</span></NavLink>
          <NavLink to="/app/track" className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`} aria-label="Track bus"><MapIcon size={20} /><span>Track</span></NavLink>
          <NavLink to="/app/tickets" className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`} aria-label="My tickets"><TicketIcon size={20} /><span>Tickets</span></NavLink>
          <NavLink to="/app/help" className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`} aria-label="Help"><HelpIcon size={20} /><span>Help</span></NavLink>
          <NavLink to="/app/profile" className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`} aria-label="Passenger profile"><UserIcon size={20} /><span>Profile</span></NavLink>
          <NavLink to="/app/settings" className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`} aria-label="Settings"><SettingsIcon size={20} /><span>Settings</span></NavLink>
          <button type="button" onClick={isListening ? stopVoice : startVoice} className={`nav-tab ${isListening ? 'active text-danger' : ''}`} aria-label={isListening ? 'Stop voice session' : 'Start voice session'}><MicIcon size={20} /><span>{isListening ? 'Stop' : 'Talk'}</span></button>
        </div>
      </nav>
    </div>
    </Localized>
  );
};

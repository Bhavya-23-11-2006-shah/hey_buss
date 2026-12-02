import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { checkBackendHealth, MOCK_ROUTE_OPTIONS, MOCK_STOPS, MOCK_TRIPS } from '../api/client';
import { formatTravelDate, getKolkataTime, getKolkataToday, getNextDemoDeparture, toMinutes } from '../utils/schedule';
import { Button } from '../components/ui/Button';
import { StatTile } from '../components/ui/StatTile';
import { RouteBadge } from '../components/ui/RouteBadge';
import { StatusPill } from '../components/ui/StatusPill';
import {
  MicIcon,
  LocationIcon,
} from '../components/Icons';
import { Localized } from '../utils/Localized';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const profile = useStore((state) => state.profile);
  const activeBooking = useStore((state) => state.activeBooking);
  const voiceStatus = useStore((state) => state.voiceStatus);
  const destinationBoardText = useStore((state) => state.destinationBoardText);
  const voiceTranscript = useStore((state) => state.voiceTranscript);
  const activeRoute = activeBooking?.route || (activeBooking?.tripId.startsWith('HB-9') ? 'A4' : 'S12');
  const bookingIsCurrent = Boolean(activeBooking && !['CANCELLED', 'COMPLETED'].includes(activeBooking.status) && (
    !activeBooking.travelDate || activeBooking.travelDate > getKolkataToday() || (
      activeBooking.travelDate === getKolkataToday() && toMinutes(activeBooking.departs) >= toMinutes(getKolkataTime())
    )
  ));

  const [nextService, setNextService] = useState(() => getNextDemoDeparture(MOCK_TRIPS, new Date(), profile.needs.includes('wheelchair')));
  const [liveBookingUnavailable, setLiveBookingUnavailable] = useState(false);
  const isListening = ['permission', 'listening', 'processing'].includes(voiceStatus);
  const listeningTranscript = voiceTranscript || (/^(LISTENING|HEARING):/.test(destinationBoardText) ? destinationBoardText : '');
  const voiceError = voiceStatus === 'error' ? destinationBoardText : null;

  useEffect(() => {
    const refresh = () => setNextService(getNextDemoDeparture(MOCK_TRIPS, new Date(), profile.needs.includes('wheelchair')));
    refresh();
    const interval = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(interval);
  }, [profile.needs]);

  useEffect(() => {
    let active = true;
    void checkBackendHealth().then((health) => {
      if (active) setLiveBookingUnavailable(health.serviceMode === 'unavailable');
    });
    return () => { active = false; };
  }, []);

  // Quick destinations (real Kolkata copy)
  const quickDestinations = [
    { name: 'Salt Lake Sector V', note: 'IT Hub • Wide curb and boarding lane', time: '18 min' },
    { name: 'Airport Gate 3', note: 'Terminal bus stand • Staff assistance point', time: '35 min' },
  ];

  // 4-phrase voice cheat sheet
  const voiceCheatSheet = [
    '“Hey Buss, book the next bus from Esplanade to Salt Lake Sector V”',
    '“Where is my bus?”',
    '“Take the next one”',
    '“Emergency SOS”',
  ];
  const sampleDepartureTimes = MOCK_TRIPS.map((trip) => trip.departs).sort();
  const sampleServiceHours = `${sampleDepartureTimes[0]}–${sampleDepartureTimes[sampleDepartureTimes.length - 1]}`;

  const handleTalk = () => {
    window.dispatchEvent(new Event(isListening ? 'hey-buss:stop-voice' : 'hey-buss:start-voice'));
  };

  const handleQuickBook = (dest: string) => {
    navigate('/app/book', { state: { destination: dest } });
  };

  return (
    <Localized>
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      {/* Explanation Banner */}
      <div className="bg-surface border border-neutral-300 p-3 rounded-card text-xs text-muted flex items-center justify-between">
        <span>👋 <strong>Home:</strong> Quick voice booking, your upcoming ride, and Kolkata accessible stops.</span>
        <button
          onClick={() => navigate('/app/book')}
          className="text-cobalt font-bold underline text-xs"
        >
          Book a Bus →
        </button>
      </div>

      {/* Greeting by name */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-4xl font-black text-ink">
          Hello, {profile.name || 'Passenger'}
        </h1>
        <p className="text-muted text-base">
          {profile.language === 'hi'
            ? 'आप आज कहाँ यात्रा करना चाहते हैं?'
            : 'Where would you like to travel today in Kolkata?'}
        </p>
      </div>

      {/* Big Talk Card */}
      <section aria-label="Voice booking" className="card p-6 sm:p-8 bg-surface border-2 border-neutral-300 text-center space-y-4">
        <div className="max-w-md mx-auto space-y-3">
          <span className="text-xs font-mono font-bold uppercase text-muted tracking-wider">
            Voice Assistant
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-ink">
            Say “Hey Buss” to book or check your bus
          </h2>
          <p className="text-sm text-muted">
            Tap Talk once to allow the microphone. Then speak naturally; Hey Buss keeps listening through follow-up questions and stops when your request is complete. Tap Listening to stop sooner.
          </p>
        </div>

        {liveBookingUnavailable && (
          <p role="status" className="mx-auto max-w-lg rounded-btn border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-950">
            {profile.language === 'hi'
              ? 'माइक्रोफ़ोन आपकी बात सुन सकता है, लेकिन लाइव बस रूट और बुकिंग सेवा जुड़ी नहीं है। कोई बुकिंग नहीं होगी।'
              : 'The microphone can hear you, but live bus routes and reservations are not connected. No real booking can be made yet.'}
          </p>
        )}

        <button
          type="button"
          onClick={handleTalk}
          className={`w-32 h-32 sm:w-36 sm:h-36 mx-auto rounded-full flex flex-col items-center justify-center gap-1 border-4 border-white shadow-xl transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cobalt ${
            isListening
              ? 'bg-danger text-white animate-pulse'
              : 'bg-marigold text-ink hover:brightness-105'
          }`}
          style={{ backgroundColor: isListening ? '#E5213B' : '#FFB800' }}
          aria-label={isListening ? 'Stop hands-free voice session' : 'Start hands-free voice session'}
        >
          <MicIcon size={36} />
          <span className="text-sm font-black uppercase tracking-wider">
            {voiceStatus === 'permission' ? 'Starting…' : isListening ? 'Stop' : 'Talk'}
          </span>
        </button>

        <p role="status" className="text-sm font-semibold text-cobalt">
          {voiceStatus === 'permission' ? 'Starting microphone. Allow access if your browser asks.' : isListening ? 'Hands-free session active — say “Hey Buss” and continue speaking.' : 'One tap starts the session; no need to tap again between answers.'}
        </p>

        {listeningTranscript && (
          <p aria-live="polite" className="text-sm font-mono text-ink bg-white p-2 rounded border border-neutral-300 max-w-sm mx-auto">
            "{listeningTranscript}"
          </p>
        )}
        {voiceError && (
          <div role="alert" className="mx-auto max-w-lg rounded-btn border border-amber-300 bg-amber-50 p-3 text-left text-sm font-semibold text-amber-950 space-y-3">
            <p>{voiceError}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleTalk} className="min-h-[44px] px-4 rounded-btn bg-cobalt text-white font-bold">Retry voice</button>
              <button type="button" onClick={() => navigate('/app/book')} className="min-h-[44px] px-4 rounded-btn border border-cobalt text-cobalt font-bold">Type instead</button>
            </div>
          </div>
        )}
      </section>

      {/* Next Ride Ticket Card with live info */}
      <section aria-label="Upcoming or active ride" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">
            {bookingIsCurrent ? 'Your Active Ride' : 'Next Scheduled Accessible Service'}
          </h2>
          <RouteBadge route={bookingIsCurrent && activeBooking ? (activeBooking.route || activeRoute) : nextService.route} />
        </div>

        {bookingIsCurrent && activeBooking ? (
          <div className="card p-5 border-2 border-cobalt shadow-md space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xl font-black text-ink">
                  {activeBooking.from} → {activeBooking.to}
                </div>
                <div className="text-xs text-muted">Route {activeBooking.route || activeRoute} • Trip {activeBooking.tripId}</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-mono font-black text-ink tabular">{activeBooking.departs}</div>
                <StatusPill status={activeBooking.status} />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-neutral-200">
                <span className="text-xs text-muted">Travel date: {activeBooking.travelDate ? formatTravelDate(activeBooking.travelDate) : formatTravelDate(getKolkataToday())}</span>
              <Button size="sm" variant="primary" onClick={() => navigate('/app/tickets')}>
                View Pass & Track →
              </Button>
            </div>
          </div>
        ) : (
          <div className="card p-5 space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-lg font-bold text-ink">{nextService.from} → {nextService.to}</div>
                <div className="text-xs text-muted">Sample service hours across listed routes: {sampleServiceHours} (24-hour time)</div>
              </div>
              <div className="text-right">
                <span className="text-xl font-mono font-bold text-ink tabular">{nextService.isTomorrow ? 'First bus tomorrow' : 'Next today'}: {nextService.departs}</span>
                <span className="block text-xs font-bold text-ink">{formatTravelDate(nextService.date)} · Route {nextService.route} · sample timetable</span>
              </div>
            </div>
            <Button
              size="md"
              variant="secondary"
              fullWidth
              onClick={() => handleQuickBook('Salt Lake Sector V')}
            >
              Search This Route
            </Button>
          </div>
        )}
      </section>

      {/* Quick Actions (Nearby Accessible Stops) */}
      <section aria-label="Quick accessible stops" className="space-y-3">
        <h2 className="text-lg font-bold text-ink">
          Popular Accessible Destinations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {quickDestinations.map((dest) => (
            <button
              key={dest.name}
              type="button"
              onClick={() => handleQuickBook(dest.name)}
              className="card p-4 text-left hover:border-cobalt transition-colors group flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="font-bold text-base text-ink group-hover:text-cobalt flex items-center gap-2">
                  <LocationIcon size={18} className="text-cobalt flex-shrink-0" />
                  <span>{dest.name}</span>
                </div>
                <p className="text-xs text-muted">{dest.note}</p>
              </div>
              <span className="text-xs font-mono font-bold text-muted tabular flex-shrink-0">
                {dest.time}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Live Status Counts Strip */}
      <section aria-label="Kolkata network status" className="grid grid-cols-3 gap-3">
        <StatTile label="Sample Routes" value={String(MOCK_ROUTE_OPTIONS.length)} subtext="Demo schedule" />
        <StatTile label="Stops Listed" value={String(MOCK_STOPS.length)} subtext="Kolkata demo data" />
        <StatTile label="Trip Status" value="Demo" subtext="Sample timetable; check availability" />
      </section>

      {/* 4-Phrase Voice Cheat Sheet */}
      <section aria-label="Voice cheat sheet" className="card p-5 bg-surface space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
          Voice Commands Cheat Sheet
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
          {voiceCheatSheet.map((phrase, i) => (
            <div key={i} className="bg-white p-2.5 rounded-btn border border-neutral-300 font-medium text-ink flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cobalt flex-shrink-0" />
              <span>{phrase}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
    </Localized>
  );
};


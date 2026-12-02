import React, { Suspense, lazy, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { apiClient } from '../api/client';
import type { Booking } from '../types';
import { TicketCard } from '../components/ui/TicketCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { TicketIcon } from '../components/Icons';
import { speakText, vibrateDevice } from '../utils/speech';
import { getKolkataTime, getKolkataToday, toMinutes } from '../utils/schedule';
import { Localized } from '../utils/Localized';
import { translateText } from '../utils/i18n';

const TicketQRCode = lazy(() => import('../components/TicketQRCode'));

function bookingHasDeparted(booking: Booking): boolean {
  if (!booking.travelDate) return false;
  const today = getKolkataToday();
  return booking.travelDate < today || (booking.travelDate === today && toMinutes(booking.departs) < toMinutes(getKolkataTime()));
}

function asHistoryBooking(booking: Booking): Booking {
  if (booking.status === 'CANCELLED' || booking.status === 'COMPLETED') return booking;
  return bookingHasDeparted(booking) ? { ...booking, status: 'COMPLETED' } : booking;
}

export const TicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const activeBooking = useStore((state) => state.activeBooking);
  const bookingHistory = useStore((state) => state.bookingHistory);
  const setActiveBooking = useStore((state) => state.setActiveBooking);
  const profile = useStore((state) => state.profile);
  const setDestinationBoardText = useStore((state) => state.setDestinationBoardText);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>(id ? 'upcoming' : 'upcoming');

  const requestedBooking = id ? bookingHistory.find((booking) => booking.id === id) : activeBooking;
  const selectedBooking = requestedBooking ? asHistoryBooking(requestedBooking) : null;
  const pastBookings = bookingHistory
    .map(asHistoryBooking)
    .filter((booking) => booking.status === 'CANCELLED' || booking.status === 'COMPLETED')
    .sort((a, b) => (b.travelDate || '').localeCompare(a.travelDate || ''));

  const handleCancelBooking = async (booking: Booking) => {
    if (!window.confirm(translateText(`Cancel the booking from ${booking.from} to ${booking.to}?`, profile.language))) return;
    vibrateDevice(100);
    try {
      const cancelled = await apiClient.undoBooking(booking.id, booking);
      setActiveBooking(cancelled);
      const msg = 'Booking cancelled. The ticket is saved in your travel history.';
      setDestinationBoardText(msg);
      speakText(msg, profile.language);
    } catch {
      const cancelled = { ...booking, status: 'CANCELLED' as const, message: 'Cancellation saved on this device; the backend did not confirm it.' };
      setActiveBooking(cancelled);
      const message = 'Cancellation saved on this device. The backend did not confirm the cancellation.';
      setDestinationBoardText(message);
      speakText(message, profile.language);
    }
  };

  const handleShare = async (booking: Booking) => {
    vibrateDevice(50);
    const text = translateText(`Hey Buss boarding pass: ${booking.route || 'Route'} from ${booking.from} to ${booking.to} at ${booking.departs} on ${booking.travelDate || 'date unavailable'}. Booking ID: ${booking.id}.`, profile.language);
    try {
      if (navigator.share) await navigator.share({ title: translateText('My Hey Buss Ticket', profile.language), text });
      else {
        await navigator.clipboard.writeText(text);
        setDestinationBoardText('Ticket details copied to clipboard.');
      }
    } catch {
      setDestinationBoardText('Sharing was cancelled or unavailable.');
    }
  };

  const renderTicket = (booking: Booking, showQr = false) => (
    <TicketCard
      key={booking.id}
      booking={booking}
      showQr={showQr}
      qrElement={showQr ? (
        <Suspense fallback={<div className="w-32 h-32 bg-neutral-100 animate-pulse" aria-label="Loading ticket QR" />}>
          <TicketQRCode data={`HEYBUSS:${booking.id}:${booking.from}:${booking.to}`} />
        </Suspense>
      ) : undefined}
      onUndo={booking.id === activeBooking?.id && booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED'
        ? () => void handleCancelBooking(booking)
        : undefined}
      onShare={() => void handleShare(booking)}
    />
  );

  return (
    <Localized>
    <div className="space-y-6 max-w-2xl mx-auto pb-16">
      <div className="bg-surface border border-neutral-300 p-3 rounded-card text-xs text-muted">
        <span>Tickets and travel history are saved on this device. Demo bookings do not confirm a real transit reservation.</span>
      </div>

      {!id && (
        <div className="flex border-b border-neutral-300" role="tablist" aria-label="Ticket views">
          <button type="button" role="tab" aria-selected={activeTab === 'upcoming'} onClick={() => setActiveTab('upcoming')} className={`min-h-[44px] flex-1 py-3 text-center font-bold text-base border-b-2 ${activeTab === 'upcoming' ? 'border-cobalt text-cobalt font-black' : 'border-transparent text-muted hover:text-ink'}`}>
            Upcoming Rides
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'past'} onClick={() => setActiveTab('past')} className={`min-h-[44px] flex-1 py-3 text-center font-bold text-base border-b-2 ${activeTab === 'past' ? 'border-cobalt text-cobalt font-black' : 'border-transparent text-muted hover:text-ink'}`}>
            Past Travel History
          </button>
        </div>
      )}

      {(id || activeTab === 'upcoming') && (
        <div className="space-y-4">
          {id && !selectedBooking ? (
            <EmptyState icon={<TicketIcon size={36} />} heading="Ticket not found on this device" body="This demo stores ticket history in this browser. Reopen the ticket from the same device or choose Tickets to see saved rides." action={{ label: 'My Tickets', onClick: () => navigate('/app/tickets') }} />
          ) : selectedBooking ? (
            <>
              {renderTicket(selectedBooking, true)}
              {selectedBooking.status !== 'CANCELLED' && selectedBooking.status !== 'COMPLETED' && (
                <Button size="md" variant="primary" fullWidth onClick={() => navigate('/app/track')}>View demo bus tracking</Button>
              )}
            </>
          ) : (
            <EmptyState icon={<TicketIcon size={36} />} heading="No active tickets right now" body="Book a demo trip to create a ticket saved in this browser." action={{ label: 'Book a Bus Now', onClick: () => navigate('/app/book') }} />
          )}
        </div>
      )}

      {!id && activeTab === 'past' && (
        <div className="space-y-4">
          {pastBookings.length ? pastBookings.map((booking) => renderTicket(booking)) : (
            <EmptyState icon={<TicketIcon size={36} />} heading="No past trips yet" body="Cancelled and departed tickets will appear here." />
          )}
        </div>
      )}
    </div>
    </Localized>
  );
};

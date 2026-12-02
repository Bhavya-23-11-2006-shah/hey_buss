import React from 'react';
import type { Booking } from '../../types';
import { RouteBadge } from './RouteBadge';
import { StatusPill } from './StatusPill';
import { LocationIcon, ClockIcon, WheelchairIcon, ShareIcon } from '../Icons';
import { formatTravelDate } from '../../utils/schedule';
import { useStore } from '../../store/useStore';
import { getFareQuote } from '../../utils/fares';
import { Localized } from '../../utils/Localized';

interface TicketCardProps {
  booking: Booking;
  onUndo?: () => void;
  onShare?: () => void;
  showQr?: boolean;
  qrElement?: React.ReactNode;
  className?: string;
}

export const TicketCard: React.FC<TicketCardProps> = ({
  booking,
  onUndo,
  onShare,
  showQr = false,
  qrElement,
  className = '',
}) => {
  const emergencyPhone = useStore((state) => state.emergencyPhone);
  return (
    <Localized>
    <div
      className={`card overflow-hidden animate-ticket-in border-2 border-neutral-300 ${className}`}
      aria-label={`Bus ticket for ${booking.from} to ${booking.to}`}
    >
      {/* Header strip */}
      <div className="bg-surface border-b border-neutral-300 p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <RouteBadge route={booking.route || (booking.tripId.startsWith('HB-9') ? 'A4' : 'S12')} className="text-sm font-black" />
          <span className="font-bold text-xs uppercase text-muted tracking-wider">
            E-Boarding Pass
          </span>
        </div>

        <div className="font-mono text-xs font-bold text-muted tabular">
          ID: {booking.id}
        </div>

      </div>

      {/* Main Ticket Info */}
      <div className="p-5 space-y-4">
        {/* Route Times and Status */}
        <div className="flex items-baseline justify-between border-b border-dashed border-neutral-300 pb-3">
          <div>
            <div className="text-xs uppercase font-bold text-muted">Departure</div>
            <div className="text-3xl font-black text-ink font-mono tabular flex items-center gap-1.5">
              <ClockIcon size={22} className="text-cobalt" />
              <span>{booking.departs}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase font-bold text-muted mb-1">Status</div>
            <StatusPill status={booking.status} />
          </div>
        </div>

        {/* Boarding and Destination Stops */}
        <div className="space-y-3">
          <div className="flex items-start gap-2.5">
            <LocationIcon size={20} className="text-cobalt mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-xs uppercase font-bold text-muted">Boarding Stop</div>
              <div className="text-lg font-bold text-ink">{booking.from}</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <LocationIcon size={20} className="text-success mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-xs uppercase font-bold text-muted">Destination</div>
              <div className="text-lg font-bold text-ink">{booking.to}</div>
            </div>
          </div>
        </div>

        <p className="text-xs font-semibold text-muted">Demo pass for the listed route and departure on this travel date. Transit verification is not connected.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm font-semibold text-ink">
          <div>Travel date: {booking.travelDate ? formatTravelDate(booking.travelDate) : 'Date unavailable'}</div>
          <div>Vehicle: {booking.vehicleNumber || 'Not assigned in demo'}</div>
          <div>Bay: {booking.bayLabel || 'Not listed in this demo'}</div>
          <div>Fare: {booking.fareLabel || getFareQuote(booking.profile).fareLabel}</div>
        </div>

        {/* Passenger Profile Instructions */}
        <div className="bg-surface p-3.5 rounded-btn border border-neutral-200 text-xs space-y-1">
          <div className="font-bold text-ink flex items-center gap-1.5">
            <WheelchairIcon size={16} className="text-cobalt" />
            <span>Passenger: {booking.profile.name}</span>
          </div>
          <div className="text-muted">
            {booking.profile.howToHelp.length > 0
              ? booking.profile.howToHelp.join(' • ')
              : 'Standard assistance requested'}
          </div>
          <p className="text-xs text-muted">Saved on this device. This demo does not send assistance requests to a real bus crew.</p>
        </div>

        {/* QR Code Section */}
        {showQr && qrElement && (
          <div className="pt-3 border-t border-neutral-200 flex flex-col items-center justify-center">
            <div className="p-3 bg-white border border-neutral-300 rounded-btn shadow-sm mb-2">
              {qrElement}
            </div>
            <span className="text-[11px] font-mono text-muted uppercase">
              Demo boarding QR • staff verification is not connected
            </span>
            <div className="mt-2 text-center text-xs text-muted">For immediate danger call <a href="tel:112" className="font-bold text-danger underline">112</a> or <a href="tel:100" className="font-bold text-danger underline">100</a>. Hey Buss is not an emergency service.</div>
            {emergencyPhone && <div className="mt-1 text-center text-xs text-muted">Emergency contact: <a href={`tel:${emergencyPhone.replace(/[^+\d]/g, '')}`} className="font-bold underline">{emergencyPhone}</a></div>}
          </div>
        )}
      </div>

      {/* Footer buttons if provided */}
      {(onUndo || onShare) && (
        <div className="bg-surface border-t border-neutral-300 px-5 py-3 flex items-center justify-between gap-3">
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="text-xs font-bold text-cobalt flex items-center gap-1.5 hover:underline"
            >
              <ShareIcon size={15} />
              <span>Share Ticket</span>
            </button>
          )}

          {onUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="text-xs font-bold text-danger hover:underline ml-auto"
            >
              Cancel Booking
            </button>
          )}
        </div>
      )}
    </div>
    </Localized>
  );
};

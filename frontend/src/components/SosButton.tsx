import React, { useState } from 'react';
import { apiClient } from '../api/client';
import { useStore } from '../store/useStore';
import { vibrateDevice, speakText } from '../utils/speech';
import { Localized } from '../utils/Localized';

interface SosButtonProps {
  floating?: boolean;
}

export const SosButton: React.FC<SosButtonProps> = ({ floating = true }) => {
  const activeBooking = useStore((state) => state.activeBooking);
  const profile = useStore((state) => state.profile);
  const shareLocationForSos = useStore((state) => state.shareLocationForSos);
  const triggerScreenFlash = useStore((state) => state.triggerScreenFlash);
  const setDestinationBoardText = useStore((state) => state.setDestinationBoardText);
  const [showConfirm, setShowConfirm] = useState(false);
  const [sosCancelled, setSosCancelled] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sosMocked, setSosMocked] = useState(false);
  const [locationAvailable, setLocationAvailable] = useState(false);
  const [sosError, setSosError] = useState<string | null>(null);

  const openConfirmation = () => {
    if (isSending || sosSent) return;
    setSosError(null);
    setSosCancelled(false);
    setShowConfirm(true);
    setDestinationBoardText('SOS confirmation open. Hey Buss does not contact emergency services.');
    speakText('SOS confirmation. Confirm to send an alert to the Hey Buss demo dashboard. This does not contact emergency services.', profile.language);
  };

  React.useEffect(() => {
    const open = () => openConfirmation();
    window.addEventListener('hey-buss:request-sos', open);
    return () => window.removeEventListener('hey-buss:request-sos', open);
  });

  const triggerSos = async () => {
    setShowConfirm(false);
    setIsSending(true);
    vibrateDevice([200, 100, 200]);
    triggerScreenFlash();

    let lat: number | null = null;
    let lng: number | null = null;
    if (shareLocationForSos && 'geolocation' in navigator) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000, enableHighAccuracy: true });
        });
        lat = position.coords.latitude;
        lng = position.coords.longitude;
      } catch {
        // Do not claim that a location was sent when permission or device access fails.
      }
    }

    try {
      const result = await apiClient.sendSos(activeBooking?.id, lat, lng, profile);
      setSosMocked(result.mocked);
      setLocationAvailable(result.locationAvailable);
      setSosSent(true);
      const message = result.mocked
        ? 'Demo alert only. No staff or emergency service was contacted.'
        : 'Hey Buss accepted the SOS demo alert. Emergency services were not contacted.';
      setDestinationBoardText(message);
      speakText(message, profile.language);
    } catch {
      const message = 'Hey Buss could not confirm an alert. Call emergency services directly if you are in danger.';
      setSosError(message);
      setDestinationBoardText(message);
      speakText(message, profile.language);
    } finally {
      setIsSending(false);
    }
  };

  const trigger = (
    <button
      type="button"
      onClick={openConfirmation}
      disabled={isSending || sosSent}
      className="min-h-[48px] px-4 py-2 rounded-full font-black text-white shadow-lg flex items-center gap-2 border-2 border-white bg-danger hover:bg-red-700 disabled:opacity-70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger"
      aria-label={isSending ? 'Sending SOS alert' : 'Open SOS confirmation'}
    >
      <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-white" />
      <span>{isSending ? 'Sending SOS…' : sosSent ? 'SOS Sent' : 'SOS'}</span>
    </button>
  );

  return (
    <Localized>
    <>
      {floating ? (
        <aside aria-label="Emergency SOS" className="relative mx-auto my-4 w-fit md:fixed md:bottom-6 md:right-6 md:z-40 md:mx-0 md:my-0">
          {trigger}
        </aside>
      ) : trigger}

      {sosCancelled && <p role="status" className="mx-auto my-2 w-fit rounded bg-surface px-3 py-2 text-sm font-bold text-ink">SOS cancelled. No alert was sent.</p>}

      {showConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="sos-confirm-heading" className="bg-white border-2 border-danger p-6 max-w-md w-full rounded-card shadow-2xl space-y-4">
            <h2 id="sos-confirm-heading" className="text-2xl font-black text-danger">Confirm SOS alert</h2>
            <p className="text-sm font-semibold text-ink">This sends an alert to the Hey Buss demo endpoint. It does not call emergency services or a real transit control room.</p>
            <p className="text-sm font-bold text-ink">For immediate danger, call <a href="tel:112" className="text-danger underline">112</a> or <a href="tel:100" className="text-danger underline">100</a>.</p>
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button type="button" onClick={() => { setShowConfirm(false); setSosCancelled(true); setDestinationBoardText('SOS cancelled. No alert was sent.'); speakText('SOS cancelled. No alert was sent.', profile.language); }} className="min-h-[48px] flex-1 rounded-btn border border-neutral-400 font-bold text-ink">Cancel</button>
              <button type="button" onClick={() => void triggerSos()} className="min-h-[48px] flex-1 rounded-btn bg-danger text-white font-black">Send SOS alert</button>
            </div>
          </section>
        </div>
      )}

      {sosSent && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="sos-result-heading" className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <section className="bg-white border-2 border-danger p-6 max-w-md w-full rounded-card shadow-2xl space-y-4">
            <h2 id="sos-result-heading" className="text-2xl font-black text-danger">{sosMocked ? 'DEMO ALERT ONLY' : 'SOS ALERT ACCEPTED'}</h2>
            <p className="text-base font-bold text-ink">{sosMocked ? 'This local demo alert was not sent to staff or emergency services.' : 'The Hey Buss demo endpoint accepted the alert. It does not contact emergency services.'}</p>
            {!locationAvailable && !sosMocked && <p className="text-sm text-ink">Device location was unavailable or not shared; no coordinates were sent.</p>}
            <p className="text-sm font-bold text-ink">For immediate danger, call <a href="tel:112" className="text-danger underline">112</a> or <a href="tel:100" className="text-danger underline">100</a>.</p>
            <p className="text-xs text-muted">Hey Buss is not an emergency service.</p>
            <button type="button" onClick={() => { setSosSent(false); setDestinationBoardText('HEY BUSS - A BUS THAT IS READY FOR YOU'); }} className="min-h-[48px] w-full rounded-btn bg-cobalt text-white font-black">Close alert details</button>
          </section>
        </div>
      )}

      {sosError && (
        <div role="alert" className="fixed bottom-4 right-4 max-w-sm bg-danger text-white p-4 rounded font-bold shadow-lg z-50 space-y-2">
          <p>{sosError}</p>
          <p>Emergency services: <a href="tel:112" className="underline">112</a> / <a href="tel:100" className="underline">100</a>.</p>
        </div>
      )}
    </>
    </Localized>
  );
};

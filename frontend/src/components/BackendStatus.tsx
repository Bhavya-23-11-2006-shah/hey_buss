import React, { useEffect, useState } from 'react';
import { ALLOW_DEMO_FALLBACK, checkBackendHealth, IS_REAL_BACKEND } from '../api/client';
import { Localized } from '../utils/Localized';

type BackendStatusValue = 'checking' | 'connected' | 'sample' | 'unavailable' | 'degraded' | 'error' | 'mock';

export const BackendStatus: React.FC = () => {
  const [status, setStatus] = useState<BackendStatusValue>(
    IS_REAL_BACKEND ? 'checking' : ALLOW_DEMO_FALLBACK ? 'mock' : 'unavailable'
  );

  useEffect(() => {
    let active = true;
    const onBackendMode = (event: Event) => {
      const mode = (event as CustomEvent<{ mode?: string }>).detail?.mode;
      if (mode === 'mock') setStatus('degraded');
      if (mode === 'error') setStatus('error');
      if (mode === 'connected') setStatus('connected');
    };
    window.addEventListener('hey-buss:backend-mode', onBackendMode);

    const refreshStatus = async () => {
      if (!IS_REAL_BACKEND) {
        setStatus(ALLOW_DEMO_FALLBACK ? 'mock' : 'unavailable');
        return;
      }

      const health = await checkBackendHealth();
      if (!active) return;
      if (!health.ok) {
        setStatus(ALLOW_DEMO_FALLBACK ? 'mock' : 'unavailable');
      } else if (health.serviceMode === 'sample') {
        setStatus('sample');
      } else if (health.serviceMode === 'unavailable') {
        setStatus('unavailable');
      } else {
        setStatus('connected');
      }
    };

    void refreshStatus();
    const interval = window.setInterval(() => void refreshStatus(), 30_000);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('hey-buss:backend-mode', onBackendMode);
    };
  }, []);

  const label = status === 'checking'
    ? 'Checking backend…'
    : status === 'connected'
      ? 'Backend connected'
      : status === 'sample'
        ? 'Demo mode · sample data'
        : status === 'unavailable'
          ? 'Transit service unavailable'
      : status === 'degraded'
        ? 'Using demo data'
        : status === 'error'
          ? 'Backend request failed'
      : 'Demo mode · sample data';
  const color = status === 'connected' ? 'bg-blue-700' : status === 'error' ? 'bg-red-700' : status === 'unavailable' || status === 'mock' || status === 'degraded' || status === 'sample' ? 'bg-amber-700' : 'bg-neutral-500';
  const detail = status === 'connected'
    ? 'The backend responded. Transit data and booking availability still require an authorized live provider.'
    : status === 'sample'
      ? 'This demo uses sample schedules and simulated bus positions. Use test details only. Bookings are demonstrations only; no real bus, payment, crew notification, or emergency alert is involved.'
      : status === 'unavailable'
        ? 'No live transit or booking provider is configured. Searches and bookings are disabled; no bus or alert is confirmed.'
      : status === 'degraded'
        ? 'One or more API requests failed; this screen is using demo data until a request succeeds.'
        : status === 'error'
          ? 'A backend request failed; its result was not confirmed.'
    : status === 'mock'
      ? IS_REAL_BACKEND
        ? 'The configured backend did not respond. This environment may use clearly labelled sample data.'
        : 'VITE_API_URL is not set; this non-production environment uses sample data.'
      : 'Checking the configured backend health endpoint.';

  return (
    <Localized>
    <div className="flex justify-center border-t border-neutral-200 px-2 pb-2 pt-1">
      <span
        role="status"
        aria-live="polite"
        title={detail}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700"
      >
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${color}`} />
        {label}
      </span>
    </div>
    </Localized>
  );
};

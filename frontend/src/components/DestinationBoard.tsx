import React from 'react';
import { useStore } from '../store/useStore';
import { Localized } from '../utils/Localized';

export const DestinationBoard: React.FC = () => {
  const destinationBoardText = useStore((state) => state.destinationBoardText);
  const profile = useStore((state) => state.profile);
  const voiceStatus = useStore((state) => state.voiceStatus);
  const isDeaf = profile.needs.includes('deaf');
  const voiceActive = voiceStatus === 'permission' || voiceStatus === 'listening' || voiceStatus === 'processing';

  const isIdle =
    !destinationBoardText ||
    destinationBoardText === 'HEY BUSS - A BUS THAT IS READY FOR YOU';

  return (
    <Localized>
    <section
      aria-label="Transit Destination Board and Live Speech Captions"
      className="w-full dest-board py-2 border-b border-black/20"
      style={{ backgroundColor: '#0B1330' }}
    >
      <div className="max-w-5xl mx-auto px-4 flex items-center gap-3">
        <div className="flex-shrink-0 px-2 py-1 bg-black/40 border border-marigold/40 rounded text-[11px] font-bold tracking-wider text-marigold">
          <span>{voiceActive ? (voiceStatus === 'permission' ? 'MICROPHONE' : voiceStatus === 'processing' ? 'PROCESSING' : 'LISTENING') : 'TRANSIT DEMO'}</span>
        </div>

        {/* Caption Display */}
        <div
          role="status"
          aria-live="polite"
          className="flex-1 min-w-0 text-marigold text-xs sm:text-sm font-bold tracking-wider"
        >
          {isIdle ? (
            <div className="whitespace-normal">
              Hey Buss · Sample transit information · Voice assistance starts only when you tap Talk.
            </div>
          ) : (
            <div className="flex items-center gap-2 py-0.5 truncate">
              <span className="text-white text-[10px] font-mono uppercase font-bold tracking-widest bg-white/20 px-1.5 py-0.5 rounded">
                CAPTIONS
              </span>
              <span className="text-marigold truncate">
                {destinationBoardText}
              </span>
            </div>
          )}
        </div>

        {voiceActive && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('hey-buss:stop-voice'))}
            className="min-h-[44px] min-w-[72px] px-3 py-2 rounded border border-white text-white font-bold text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Stop voice session"
          >
            Stop voice
          </button>
        )}
        {voiceStatus === 'error' && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('hey-buss:start-voice'))}
            className="min-h-[44px] px-3 py-2 rounded border border-white text-white font-bold text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Retry voice
          </button>
        )}

        {/* Deaf mode badge if enabled */}
        {isDeaf && (
          <div className="hidden sm:flex flex-shrink-0 px-2 py-0.5 bg-marigold text-ink text-[10px] font-black uppercase rounded">
            Captions ON
          </div>
        )}
      </div>
    </section>
    </Localized>
  );
};

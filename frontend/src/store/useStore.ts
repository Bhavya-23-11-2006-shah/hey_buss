import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Booking, Need, Profile, Trip } from '../types';

interface AppState {
  // Session ID for voice dialog
  sessionId: string;

  // Passenger Profile
  profile: Profile;
  isOnboarded: boolean;
  shareLocationForSos: boolean;
  setShareLocationForSos: (enabled: boolean) => void;
  setProfile: (profile: Partial<Profile>) => void;
  toggleNeed: (need: Need) => void;
  toggleHowToHelp: (help: string) => void;
  completeOnboarding: () => void;

  // Active view/screen navigation: 'landing' | 'onboarding' | 'home' | 'ticket'
  currentScreen: 'landing' | 'onboarding' | 'home' | 'ticket';
  setScreen: (screen: 'landing' | 'onboarding' | 'home' | 'ticket') => void;

  // Active Booking & Selected Trip
  selectedTrip: Trip | null;
  setSelectedTrip: (trip: Trip | null) => void;
  activeBooking: Booking | null;
  bookingHistory: Booking[];
  setActiveBooking: (booking: Booking | null) => void;
  emergencyPhone: string;
  setEmergencyPhone: (phone: string) => void;

  // Timestamp retained for compatibility with earlier versions.
  bookingTimestamp: number | null;
  setBookingTimestamp: (ts: number | null) => void;

  // Dot-matrix destination board caption
  destinationBoardText: string;
  setDestinationBoardText: (text: string) => void;
  voiceStatus: 'idle' | 'permission' | 'listening' | 'processing' | 'error' | 'done';
  setVoiceStatus: (status: AppState['voiceStatus']) => void;
  voiceTranscript: string;
  setVoiceTranscript: (transcript: string) => void;

  // Alert flash for Deaf mode
  isScreenFlashing: boolean;
  triggerScreenFlash: () => void;

  // Safe arrival flag
  reachedSafely: boolean;
  setReachedSafely: (reached: boolean) => void;
}

const DEFAULT_PROFILE: Profile = {
  name: 'Passenger',
  language: 'en',
  needs: ['wheelchair'],
  howToHelp: ['I need the ramp', 'Please speak facing me'],
  disabilityFareEligible: false,
};

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      sessionId: `sess-${Math.random().toString(36).substring(2, 9)}`,

      profile: DEFAULT_PROFILE,
      isOnboarded: false,
      shareLocationForSos: false,
      emergencyPhone: '',
      setEmergencyPhone: (phone) => set({ emergencyPhone: phone }),
      setShareLocationForSos: (enabled) => set({ shareLocationForSos: enabled }),

      setProfile: (updated) =>
        set((state) => ({
          profile: { ...state.profile, ...updated },
        })),

      toggleNeed: (need) =>
        set((state) => {
          const current = state.profile.needs;
          const next = current.includes(need)
            ? current.filter((n) => n !== need)
            : [...current, need];
          return { profile: { ...state.profile, needs: next } };
        }),

      toggleHowToHelp: (help) =>
        set((state) => {
          const current = state.profile.howToHelp;
          const next = current.includes(help)
            ? current.filter((h) => h !== help)
            : [...current, help];
          return { profile: { ...state.profile, howToHelp: next } };
        }),

      completeOnboarding: () =>
        set({
          isOnboarded: true,
          currentScreen: 'home',
        }),

      currentScreen: 'landing',
      setScreen: (screen) => set({ currentScreen: screen }),

      selectedTrip: null,
      setSelectedTrip: (trip) => set({ selectedTrip: trip }),

      activeBooking: null,
      bookingHistory: [],
      setActiveBooking: (booking) => set((state) => {
        if (!booking) return { activeBooking: null };
        const existing = state.bookingHistory.find((item) => item.id === booking.id);
        const normalized: Booking = {
          ...existing,
          ...booking,
          travelDate: booking.travelDate || existing?.travelDate || new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Kolkata',
          }).format(new Date()),
          route: booking.route || existing?.route || (booking.tripId.startsWith('HB-9') ? 'A4' : 'S12'),
        };
        const bookingHistory = existing
          ? state.bookingHistory.map((item) => item.id === normalized.id ? normalized : item)
          : [normalized, ...state.bookingHistory];
        return { activeBooking: normalized, bookingHistory };
      }),

      bookingTimestamp: null,
      setBookingTimestamp: (ts) => set({ bookingTimestamp: ts }),

      destinationBoardText: 'HEY BUSS - A BUS THAT IS READY FOR YOU',
      setDestinationBoardText: (text) => set({ destinationBoardText: text }),
      voiceStatus: 'idle',
      setVoiceStatus: (status) => set({ voiceStatus: status }),
      voiceTranscript: '',
      setVoiceTranscript: (transcript) => set({ voiceTranscript: transcript }),

      isScreenFlashing: false,
      triggerScreenFlash: () => {
        set({ isScreenFlashing: true });
        setTimeout(() => set({ isScreenFlashing: false }), 1500);
      },

      reachedSafely: false,
      setReachedSafely: (reached) => set({ reachedSafely: reached }),
    }),
    {
      name: 'hey-buss-storage',
      partialize: (state) => ({
        profile: state.profile,
        isOnboarded: state.isOnboarded,
        shareLocationForSos: state.shareLocationForSos,
        emergencyPhone: state.emergencyPhone,
        activeBooking: state.activeBooking,
        bookingHistory: state.bookingHistory,
        bookingTimestamp: state.bookingTimestamp,
      }),
    }
  )
);

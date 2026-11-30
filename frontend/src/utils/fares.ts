import type { Profile } from '../types';

export const FREE_DISABILITY_FARE_LABEL = '₹0 total — free disability fare';

export function getFareQuote(profile: Pick<Profile, 'disabilityFareEligible'>) {
  if (profile.disabilityFareEligible === true) {
    return {
      fareAmountPaise: 0,
      fareCurrency: 'INR' as const,
      fareLabel: FREE_DISABILITY_FARE_LABEL,
    };
  }

  return { fareLabel: 'Fare paid on board (demo)' };
}

import type { Trip } from '../types';

export const SERVICE_START = '07:00';
export const SERVICE_END = '17:00';
export const MAX_ALTERNATIVE_WAIT_MINUTES = 180;
export const KOLKATA_TIME_ZONE = 'Asia/Kolkata';

export function getKolkataToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: KOLKATA_TIME_ZONE }).format(now);
}

export function getKolkataTime(now = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: KOLKATA_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);
}

export function getKolkataDateForTime(time: string, now = new Date()): string {
  const today = getKolkataToday(now);
  if (toMinutes(time) >= toMinutes(getKolkataTime(now))) return today;
  const tomorrow = new Date(`${today}T12:00:00+05:30`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return new Intl.DateTimeFormat('en-CA', { timeZone: KOLKATA_TIME_ZONE }).format(tomorrow);
}

export function toMinutes(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

export function formatTravelDate(date: string): string {
  const parsed = new Date(`${date}T12:00:00+05:30`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: KOLKATA_TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function getNextDemoDeparture(
  trips: readonly Pick<Trip, 'route' | 'from' | 'to' | 'departs' | 'status' | 'ramp' | 'baysFree'>[],
  now = new Date(),
  needsWheelchair = false,
) {
  const entries = [...trips]
    .filter((trip) => trip.status !== 'FULL' && trip.status !== 'CANCELLED')
    .filter((trip) => !needsWheelchair || (trip.ramp && trip.baysFree > 0))
    .sort((a, b) => toMinutes(a.departs) - toMinutes(b.departs));

  const today = getKolkataToday(now);
  const currentMinutes = toMinutes(getKolkataTime(now));
  const next = entries.find((entry) => toMinutes(entry.departs) > currentMinutes);
  if (next) return { ...next, date: today, isTomorrow: false };

  const first = entries[0];
  if (!first) throw new Error('No sample departure is available for the selected accessibility needs.');
  const tomorrow = new Date(`${today}T12:00:00+05:30`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowDate = new Intl.DateTimeFormat('en-CA', { timeZone: KOLKATA_TIME_ZONE }).format(tomorrow);
  return { ...first, date: tomorrowDate, isTomorrow: true };
}

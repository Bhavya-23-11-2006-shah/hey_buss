import { Booking, Profile, Stop, Trip } from './types'

export const stops: Stop[] = [
  { id: 'esplanade', name: 'Esplanade', lat: 22.5657, lng: 88.3433, note: 'Ramp at Gate 2; step-free waiting area.' },
  { id: 'sealdah', name: 'Sealdah', lat: 22.5660, lng: 88.3683, note: 'Low-floor boarding at the east entrance.' },
  { id: 'park-circus', name: 'Park Circus', lat: 22.5391, lng: 88.3710, note: 'Sheltered stop beside the footbridge.' },
  { id: 'howrah', name: 'Howrah Station', lat: 22.5850, lng: 88.3468, note: 'Accessible bay outside the main gate.' },
  { id: 'salt-lake', name: 'Salt Lake Sector V', lat: 22.5735, lng: 88.4312, note: 'Wide curb and clear boarding lane.' },
  { id: 'college-street', name: 'College Street', lat: 22.5751, lng: 88.3624, note: 'Quiet platform with tactile paving.' },
  { id: 'tollygunge', name: 'Tollygunge', lat: 22.4998, lng: 88.3421, note: 'Ramp space at the south entrance.' },
  { id: 'airport', name: 'Airport Gate 3', lat: 22.6540, lng: 88.4462, note: 'Low curb and staff assistance point.' },
  { id: 'park-street', name: 'Park Street', lat: 22.5548, lng: 88.3511, note: 'Sample stop; accessibility details need operator verification.' },
  { id: 'gariahat', name: 'Gariahat', lat: 22.5183, lng: 88.3663, note: 'Sample stop; accessibility details need operator verification.' },
  { id: 'jadavpur-8b', name: 'Jadavpur 8B', lat: 22.4964, lng: 88.3692, note: 'Sample stop; accessibility details need operator verification.' },
  { id: 'new-town-aa1', name: 'New Town Action Area I', lat: 22.5794, lng: 88.4701, note: 'Sample stop; accessibility details need operator verification.' },
  { id: 'victoria-memorial', name: 'Victoria Memorial', lat: 22.5448, lng: 88.3426, note: 'Sample stop; accessibility details need operator verification.' },
  { id: 'shyambazar', name: 'Shyambazar', lat: 22.6013, lng: 88.3737, note: 'Sample stop; accessibility details need operator verification.' },
]

export const trips: Trip[] = [
  { id: 'HB-805', route: 'S12', from: 'Esplanade', to: 'Salt Lake Sector V', departs: '07:30', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-805' },
  { id: 'HB-801', route: 'S12', from: 'Esplanade', to: 'Salt Lake Sector V', departs: '08:30', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'WB04A-801' },
  { id: 'HB-802', route: 'S12', from: 'Esplanade', to: 'Salt Lake Sector V', departs: '08:48', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'WB04A-802' },
  { id: 'HB-803', route: 'S12', from: 'Esplanade', to: 'Salt Lake Sector V', departs: '09:00', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'WB04A-803' },
  { id: 'HB-804', route: 'S12', from: 'Esplanade', to: 'Salt Lake Sector V', departs: '09:18', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'WB04A-804' },
  { id: 'HB-806', route: 'S12', from: 'Esplanade', to: 'Salt Lake Sector V', departs: '10:00', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-806' },
  { id: 'HB-807', route: 'S12', from: 'Esplanade', to: 'Salt Lake Sector V', departs: '15:30', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-807' },
  { id: 'HB-903', route: 'A4', from: 'Howrah Station', to: 'Airport Gate 3', departs: '07:50', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-903' },
  { id: 'HB-901', route: 'A4', from: 'Howrah Station', to: 'Airport Gate 3', departs: '09:35', delayMin: 0, status: 'ON_TIME', ramp: false, baysFree: 0, vehicleNumber: 'WB19-901' },
  { id: 'HB-902', route: 'A4', from: 'Howrah Station', to: 'Airport Gate 3', departs: '10:10', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'WB19-902' },
  { id: 'HB-904', route: 'A4', from: 'Howrah Station', to: 'Airport Gate 3', departs: '12:15', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-904' },
  { id: 'HB-905', route: 'A4', from: 'Howrah Station', to: 'Airport Gate 3', departs: '16:30', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-905' },
  { id: 'HB-1003', route: 'D1', from: 'Sealdah', to: 'Shyambazar', departs: '07:45', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1003' },
  { id: 'HB-1001', route: 'D1', from: 'Sealdah', to: 'Shyambazar', departs: '09:40', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-1001' },
  { id: 'HB-1002', route: 'D1', from: 'Sealdah', to: 'Shyambazar', departs: '10:15', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1002' },
  { id: 'HB-1004', route: 'D1', from: 'Sealdah', to: 'Shyambazar', departs: '12:00', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-1004' },
  { id: 'HB-1005', route: 'D1', from: 'Sealdah', to: 'Shyambazar', departs: '16:20', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1005' },
  { id: 'HB-1103', route: 'D2', from: 'Park Street', to: 'Victoria Memorial', departs: '08:10', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1103' },
  { id: 'HB-1101', route: 'D2', from: 'Park Street', to: 'Victoria Memorial', departs: '11:10', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-1101' },
  { id: 'HB-1102', route: 'D2', from: 'Park Street', to: 'Victoria Memorial', departs: '11:40', delayMin: 0, status: 'ON_TIME', ramp: false, baysFree: 0, vehicleNumber: 'DEMO-1102' },
  { id: 'HB-1104', route: 'D2', from: 'Park Street', to: 'Victoria Memorial', departs: '13:00', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1104' },
  { id: 'HB-1105', route: 'D2', from: 'Park Street', to: 'Victoria Memorial', departs: '16:40', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-1105' },
  { id: 'HB-1203', route: 'D3', from: 'Gariahat', to: 'Jadavpur 8B', departs: '07:25', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1203' },
  { id: 'HB-1201', route: 'D3', from: 'Gariahat', to: 'Jadavpur 8B', departs: '12:20', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1201' },
  { id: 'HB-1202', route: 'D3', from: 'Gariahat', to: 'Jadavpur 8B', departs: '12:50', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-1202' },
  { id: 'HB-1204', route: 'D3', from: 'Gariahat', to: 'Jadavpur 8B', departs: '10:30', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-1204' },
  { id: 'HB-1205', route: 'D3', from: 'Gariahat', to: 'Jadavpur 8B', departs: '15:50', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1205' },
  { id: 'HB-1303', route: 'D4', from: 'New Town Action Area I', to: 'Airport Gate 3', departs: '07:15', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1303' },
  { id: 'HB-1301', route: 'D4', from: 'New Town Action Area I', to: 'Airport Gate 3', departs: '14:15', delayMin: 0, status: 'ON_TIME', ramp: false, baysFree: 0, vehicleNumber: 'DEMO-1301' },
  { id: 'HB-1302', route: 'D4', from: 'New Town Action Area I', to: 'Airport Gate 3', departs: '14:45', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1302' },
  { id: 'HB-1304', route: 'D4', from: 'New Town Action Area I', to: 'Airport Gate 3', departs: '11:45', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 2, vehicleNumber: 'DEMO-1304' },
  { id: 'HB-1305', route: 'D4', from: 'New Town Action Area I', to: 'Airport Gate 3', departs: '16:55', delayMin: 0, status: 'ON_TIME', ramp: true, baysFree: 1, vehicleNumber: 'DEMO-1305' },
]

export const bookings = new Map<string, Booking>()

const stopAliases: Record<string, string[]> = {
  'Sealdah': ['sealdah', 'shealdah', 'sialdah'],
  'Howrah Station': ['howrah', 'haora', 'howrah station'],
  'Tollygunge': ['tollygunge', 'tollygunj'],
  'Salt Lake Sector V': ['sector v', 'sector five', 'salt lake sector v', 'salt lake'],
  'Park Street': ['park street', 'park st'],
  'Gariahat': ['gariahat', 'gariahat crossing'],
  'Jadavpur 8B': ['jadavpur 8b', 'jadavpur eight b', 'jadavpur'],
  'New Town Action Area I': ['new town action area i', 'new town action area one', 'new town'],
  'Victoria Memorial': ['victoria memorial', 'victoria'],
  'Shyambazar': ['shyambazar', 'shyam bazar'],
}

function normaliseStopName(value: string): string {
  return value
    .toLocaleLowerCase('en-IN')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j]
      row[j] = a[i - 1] === b[j - 1]
        ? previous
        : Math.min(previous + 1, row[j - 1] + 1, current + 1)
      previous = current
    }
  }
  return row[b.length]
}

export function resolveStop(value: string | undefined): string | undefined {
  if (!value) return undefined
  const input = normaliseStopName(value)
  const names = stops.map(stop => stop.name)
  const candidates = names.flatMap(name => [
    { name, alias: name },
    ...(stopAliases[name] || []).map(alias => ({ name, alias })),
  ])
  const exact = candidates.find(candidate => normaliseStopName(candidate.alias) === input)
  if (exact) return exact.name
  const fuzzy = candidates
    .map(candidate => ({ ...candidate, distance: editDistance(input, normaliseStopName(candidate.alias)) }))
    .sort((a, b) => a.distance - b.distance)[0]
  return fuzzy && fuzzy.distance <= Math.max(2, Math.floor(input.length * 0.3))
    ? fuzzy.name
    : value.trim()
}

export function minutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function kolkataToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now)
}

export function kolkataMinutes(now = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now)
  return minutes(parts)
}

export function nextServiceDateForTime(time: string, now = new Date()): string {
  const today = kolkataToday(now)
  const date = new Date(`${today}T12:00:00+05:30`)
  if (minutes(time) < kolkataMinutes(now)) date.setDate(date.getDate() + 1)
  return kolkataToday(date)
}

export function isAccessible(trip: Trip, needs: Profile['needs']): boolean {
  return !needs.includes('wheelchair') || (trip.ramp && trip.baysFree > 0)
}

export function findAlternatives(time: string, needs: Profile['needs'], from?: string, to?: string, travelDate?: string) {
  const target = minutes(time)
  const routeTrips = trips.filter(t =>
    (!from || t.from === from) && (!to || t.to === to)
  )
  const requestedTrip = routeTrips.find(t => t.departs === time) || null
  const isToday = travelDate === kolkataToday()
  const allAvailable = routeTrips
    .filter(t => t.status !== 'FULL' && t.status !== 'CANCELLED')
    .filter(t => isAccessible(t, needs))
    .sort((a, b) => minutes(a.departs) - minutes(b.departs))
  const available = allAvailable.filter(t => !isToday || minutes(t.departs) >= kolkataMinutes())
  const sorted = available
  const exact = allAvailable.find(t => t.departs === time && (!isToday || minutes(t.departs) >= kolkataMinutes())) || null
  const nearby = sorted.filter(t => Math.abs(minutes(t.departs) - target) <= 180)
  const earlier = nearby.filter(t => minutes(t.departs) < target).at(-1) || null
  const later = nearby.find(t => minutes(t.departs) > target) || null
  const firstService = allAvailable[0]
  const lastService = allAvailable.at(-1)
  const noNearbyService = !exact && !earlier && !later
  let reason = allAvailable.length ? 'Here are the closest accessible buses.' : 'No listed departures meet the selected accessibility needs.'
  if (isToday && requestedTrip && target < kolkataMinutes()) {
    reason = `${time} has already passed today. Choose a later departure or another date.`
  } else if (isToday && allAvailable.length && !available.length) {
    reason = `This sample service runs from ${firstService?.departs} to ${lastService?.departs}. No more buses are listed today.`
  } else if (noNearbyService && firstService && target < minutes(firstService.departs)) {
    reason = `This sample service runs from ${firstService.departs} to ${lastService?.departs}. The first bus is ${firstService.departs}; no bus is available within three hours of ${time}.`
  } else if (lastService && target > minutes(lastService.departs)) {
    reason = `This sample service runs from ${firstService?.departs} to ${lastService.departs}. No later departure is listed for this date.`
  } else if (requestedTrip && !exact) reason = `${time} is full or does not meet the accessibility requirements.`
  else if (exact) reason = `${time} is available.`
  if (earlier) reason += ` ${earlier.departs} has a free ramp bay.`
  else if (later) reason += ` ${later.departs} has a free ramp bay.`
  return { exact, earlier, later, trips: nearby, available, reason }
}


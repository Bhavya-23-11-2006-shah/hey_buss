import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import http from 'node:http'
import path from 'node:path'
import fs from 'node:fs'
import { Server } from 'socket.io'
import { z } from 'zod'
import { bookings, findAlternatives, isAccessible, stops, trips, minutes, kolkataToday, kolkataMinutes } from './store'
import { Booking, Profile, Trip } from './types'
import { handleIntent } from './voice'
import { MockSmsAdapter } from './sms'
import { getServiceModeStatus, isSampleServiceMode } from './serviceMode'
import { getFareQuote } from './fares'

const app = express()
const server = http.createServer(app)
const configuredOrigins = process.env.FRONTEND_ORIGIN
  ?.split(',')
  .map(origin => origin.trim())
  .filter(Boolean)
const allowedOrigins: string | string[] = configuredOrigins?.length
  ? configuredOrigins
  : process.env.NODE_ENV === 'production' ? [] : '*'
const io = new Server(server, { cors: { origin: allowedOrigins, methods: ['GET', 'POST'] } })

app.use(helmet({ contentSecurityPolicy: false }))
app.set('trust proxy', 1)
app.use(cors({ origin: allowedOrigins }))
app.use(express.json({ limit: '32kb' }))

app.use('/api', (_req, res, next) => {
  if (isSampleServiceMode()) return next()
  return res.status(503).json({
    error: 'Live transit, booking, crew-alert, and emergency-alert providers are not configured. No service action was completed.',
    code: 'PROVIDERS_NOT_CONFIGURED',
  })
})

const profileSchema = z.object({
  name: z.string().min(1).max(80),
  language: z.enum(['en', 'hi', 'bn']),
  needs: z.array(z.enum(['blind', 'deaf', 'wheelchair'])).max(3),
  howToHelp: z.array(z.string().max(120)).max(10),
  disabilityFareEligible: z.boolean().default(false),
})
const bookingBody = z.object({
  tripId: z.string(),
  from: z.string().min(1),
  to: z.string().min(1),
  travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
    const date = new Date(`${value}T12:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  }, 'Invalid travel date').optional(),
  profile: profileSchema,
})
const eventBody = z.object({ type: z.enum(['AT_STOP', 'BUS_HERE', 'ASSISTING', 'TAKE_NEXT']) })
const sms = new MockSmsAdapter()

app.get('/health', (_req, res) => res.json({ ok: true, service: getServiceModeStatus() }))
app.get('/api/stops', (_req, res) => res.json(stops))

app.get('/api/trips/search', (req, res) => {
  const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).safeParse(req.query.time)
  if (!time.success) return res.status(400).json({ error: 'Invalid time' })
  const needs = String(req.query.needs || '').split(',').filter(Boolean)
  const parsedNeeds = z.array(z.enum(['blind', 'deaf', 'wheelchair'])).safeParse(needs)
  if (!parsedNeeds.success) return res.status(400).json({ error: 'Invalid needs' })
  const from = typeof req.query.from === 'string' ? req.query.from : undefined
  const to = typeof req.query.to === 'string' ? req.query.to : undefined
  const travelDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).safeParse(req.query.travelDate)
  if (req.query.travelDate && !travelDate.success) return res.status(400).json({ error: 'Invalid travel date' })
  if (travelDate.success && (Number.isNaN(Date.parse(`${travelDate.data}T12:00:00Z`)) || new Date(`${travelDate.data}T12:00:00Z`).toISOString().slice(0, 10) !== travelDate.data)) {
    return res.status(400).json({ error: 'Invalid travel date' })
  }
  res.json(findAlternatives(time.data, parsedNeeds.data, from, to, travelDate.success ? travelDate.data : undefined))
})

function emitBooking(booking: Booking) {
  // Passenger profile and assistance details must never go to every connected socket.
  // Per-booking realtime delivery stays disabled until authenticated private rooms exist.
  void booking
}

function nextAccessibleTrip(current: Trip, profile: Profile): Trip | null {
  const candidates = trips
    .filter(t => t.status !== 'FULL' && t.status !== 'CANCELLED')
    .filter(t => t.route === current.route && t.from === current.from && t.to === current.to)
    .filter(t => isAccessible(t, profile.needs))
    .filter(t => minutes(t.departs) > minutes(current.departs))
    .sort((a, b) => minutes(a.departs) - minutes(b.departs))
  return candidates[0] || null
}

app.post('/api/bookings', (req, res) => {
  const parsed = bookingBody.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid booking data' })
  const trip = trips.find(t => t.id === parsed.data.tripId)
  const travelDate = parsed.data.travelDate || kolkataToday()
  if (!trip || trip.status === 'FULL' || trip.status === 'CANCELLED') {
    return res.status(409).json({ error: 'Trip is not available' })
  }
  if (trip.from !== parsed.data.from || trip.to !== parsed.data.to) {
    return res.status(409).json({ error: 'This trip does not serve the selected stops' })
  }
  if (!isAccessible(trip, parsed.data.profile.needs)) {
    return res.status(409).json({ error: 'Trip is not accessible' })
  }
  if (travelDate < kolkataToday() || (travelDate === kolkataToday() && minutes(trip.departs) < kolkataMinutes())) {
    return res.status(409).json({ error: 'This departure has already passed. Choose a later bus or travel date.' })
  }

  if (parsed.data.profile.needs.includes('wheelchair')) {
    if (trip.baysFree <= 0) return res.status(409).json({ error: 'No wheelchair bay available' })
    trip.baysFree -= 1
  }
  const id = `B-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`
  const booking: Booking = {
    id, tripId: trip.id, from: parsed.data.from, to: parsed.data.to,
    departs: trip.departs, status: 'CONFIRMED', profile: parsed.data.profile,
    route: trip.route,
    travelDate,
    vehicleNumber: trip.vehicleNumber || 'Not assigned in demo',
    bayLabel: parsed.data.profile.needs.includes('wheelchair')
      ? 'Accessible ramp bay reserved (demo; bay number is not assigned)'
      : 'No wheelchair bay requested',
    ...getFareQuote(parsed.data.profile),
  }
  bookings.set(id, booking)
  emitBooking(booking)
  res.status(201).json(booking)
})

app.post('/api/bookings/:id/event', (req, res) => {
  const parsed = eventBody.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid event' })
  const booking = bookings.get(req.params.id)
  if (!booking) return res.status(404).json({ error: 'Booking not found' })

  if (parsed.data.type === 'TAKE_NEXT') {
    const current = trips.find(t => t.id === booking.tripId)!
    const next = nextAccessibleTrip(current, booking.profile)
    if (next) {
      if (booking.profile.needs.includes('wheelchair')) {
        if (next.baysFree <= 0) return res.status(409).json({ error: 'No replacement bay available' })
        const old = trips.find(t => t.id === booking.tripId)
        if (old) old.baysFree += 1
        next.baysFree -= 1
      }
      booking.tripId = next.id
      booking.departs = next.departs
      booking.status = 'REASSIGNED'
      booking.message = `You have been moved to the ${next.departs} bus on route ${next.route}.`
    } else {
      if (booking.profile.needs.includes('wheelchair')) {
        const old = trips.find(t => t.id === booking.tripId)
        if (old) old.baysFree += 1
      }
      booking.status = 'CANCELLED'
      booking.message = 'No accessible next bus is available. Your booking is cancelled.'
    }
  } else {
    booking.status = parsed.data.type
  }
  bookings.set(booking.id, booking)
  emitBooking(booking)
  res.json(booking)
})

app.post('/api/bookings/:id/undo', (req, res) => {
  const booking = bookings.get(req.params.id)
  if (!booking) return res.status(404).json({ error: 'Booking not found' })
  if (booking.status !== 'CANCELLED') {
    if (booking.profile.needs.includes('wheelchair')) {
      const trip = trips.find(t => t.id === booking.tripId)
      if (trip) trip.baysFree += 1
    }
  }
  booking.status = 'CANCELLED'
  booking.message = 'Booking cancelled by the passenger.'
  bookings.set(booking.id, booking)
  emitBooking(booking)
  res.json(booking)
})

const sosBody = z.object({
  bookingId: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(80).optional(),
  howToHelp: z.array(z.string().trim().min(1).max(120)).max(10).optional(),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
}).refine(data => Boolean(data.bookingId || data.name), {
  message: 'A booking or passenger name is required',
}).refine(data => (data.lat === null) === (data.lng === null), {
  message: 'Latitude and longitude must both be supplied or both be null',
})

app.post('/api/sos', async (req, res) => {
  const parsed = sosBody.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid SOS data' })
  const booking = parsed.data.bookingId ? bookings.get(parsed.data.bookingId) : undefined
  if (parsed.data.bookingId && !booking) return res.status(404).json({ error: 'Booking not found' })
  const payload = {
    ...(booking ? { bookingId: booking.id } : {}),
    name: booking?.profile.name || parsed.data.name!,
    lat: parsed.data.lat,
    lng: parsed.data.lng,
    howToHelp: booking?.profile.howToHelp || parsed.data.howToHelp || [],
  }
  void sms.send(payload).catch(error => console.error('SOS notification adapter failed', error))
  res.json({ ok: true, mocked: true, locationAvailable: payload.lat !== null })
})

app.post('/api/demo/delay', (_req, res) => {
  const trip = trips.find(t => t.id === 'HB-803')!
  trip.status = 'DELAYED'
  trip.delayMin = 12
  io.emit('bus:delay', { tripId: trip.id, delayMin: trip.delayMin })
  for (const booking of bookings.values()) {
    if (booking.tripId === trip.id && booking.status !== 'CANCELLED') emitBooking(booking)
  }
  res.json({ ok: true })
})
app.post('/api/demo/full', (_req, res) => {
  const trip = trips.find(t => t.id === 'HB-803')!
  trip.status = 'FULL'
  if (trip.ramp && trip.baysFree > 0) trip.baysFree = 0
  io.emit('bus:delay', { tripId: trip.id, delayMin: trip.delayMin })
  for (const booking of bookings.values()) {
    if (booking.tripId === trip.id && booking.status !== 'CANCELLED') emitBooking(booking)
  }
  res.json({ ok: true })
})
app.post('/api/demo/reset', (_req, res) => {
  const defaults: Record<string, { status: Trip['status']; delay: number; bays: number }> = {
    'HB-801': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-802': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-803': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-804': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-805': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-806': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-807': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-901': { status: 'ON_TIME', delay: 0, bays: 0 },
    'HB-902': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-903': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-904': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-905': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1001': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-1002': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1003': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1004': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-1005': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1101': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-1102': { status: 'ON_TIME', delay: 0, bays: 0 },
    'HB-1103': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1104': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1105': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-1201': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1202': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-1203': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1204': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-1205': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1301': { status: 'ON_TIME', delay: 0, bays: 0 },
    'HB-1302': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1303': { status: 'ON_TIME', delay: 0, bays: 1 },
    'HB-1304': { status: 'ON_TIME', delay: 0, bays: 2 },
    'HB-1305': { status: 'ON_TIME', delay: 0, bays: 1 },
  }
  for (const trip of trips) {
    trip.status = defaults[trip.id].status
    trip.delayMin = defaults[trip.id].delay
    trip.baysFree = defaults[trip.id].bays
  }
  res.json({ ok: true })
})

const voiceSchema = z.object({
  transcript: z.string().max(1000),
  sessionId: z.string().min(1).max(100),
  profile: profileSchema,
})
const voiceWindow = new Map<string, number[]>()
app.post('/api/voice/intent', async (req, res) => {
  const parsed = voiceSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid voice request' })
  const voiceRequest = parsed.data
  const now = Date.now()
  const rateKey = req.ip || 'unknown'
  for (const [key, timestamps] of voiceWindow) {
    const active = timestamps.filter(timestamp => now - timestamp < 10_000)
    if (active.length) voiceWindow.set(key, active)
    else voiceWindow.delete(key)
  }
  const hits = (voiceWindow.get(rateKey) || []).filter(t => now - t < 10000)
  if (hits.length >= 12) return res.status(429).json({ error: 'Please wait before trying again' })
  hits.push(now)
  voiceWindow.set(rateKey, hits)
  const result = await handleIntent(voiceRequest.transcript!, voiceRequest.sessionId!, voiceRequest.profile!, emitBooking)
  res.json(result)
})

app.post('/api/conductor/auth', (req, res) => {
  const schema = z.object({ pin: z.string() })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ ok: false })
  res.json({ ok: Boolean(process.env.CONDUCTOR_PIN) && parsed.data.pin === process.env.CONDUCTOR_PIN })
})

const publicDir = path.join(__dirname, '..', 'public')
if (isSampleServiceMode()) {
  app.use(express.static(publicDir))
  app.get('/conductor', (_req, res) => res.sendFile(path.join(publicDir, 'conductor.html')))
  app.get('/admin', (_req, res) => res.sendFile(path.join(publicDir, 'admin.html')))
  app.get('/test', (_req, res) => res.sendFile(path.join(publicDir, 'test.html')))
}

if (isSampleServiceMode()) {
  let stopIndex = 0
  setInterval(() => {
    stopIndex = (stopIndex + 1) % stops.length
    for (const trip of trips.filter(t => t.status !== 'CANCELLED')) {
      const stopsAway = (stopIndex + trips.indexOf(trip)) % 6
      io.emit('bus:position', {
        tripId: trip.id,
        lat: stops[(stopIndex + trips.indexOf(trip)) % stops.length].lat,
        lng: stops[(stopIndex + trips.indexOf(trip)) % stops.length].lng,
        stopsAway,
        etaMin: stopsAway * 3 + trip.delayMin,
      })
    }
  }, 2000)
}

const port = Number(process.env.PORT || 4000)
server.listen(port, '0.0.0.0', () => {
  console.log(`Hey Buss backend listening on port ${port}`)
})


import test from 'node:test'
import assert from 'node:assert/strict'
import { handleIntent } from '../src/voice'
import { findAlternatives, kolkataMinutes, kolkataToday, minutes, nextServiceDateForTime, trips } from '../src/store'
import type { Profile } from '../src/types'

const profile: Profile = {
  name: 'Voice Test',
  language: 'en',
  needs: ['wheelchair'],
  howToHelp: ['Need the ramp'],
}

test('voice booking understands a short next-bus request and confirms it', async () => {
  const trip = trips.find(item => item.id === 'HB-801')!
  const original = { status: trip.status, baysFree: trip.baysFree }
  trip.status = 'ON_TIME'
  trip.baysFree = 2
  const routeTrips = trips
    .filter(item => item.from === 'Esplanade' && item.to === 'Salt Lake Sector V')
    .sort((a, b) => minutes(a.departs) - minutes(b.departs))
  const expectedTrip = routeTrips.find(item => minutes(item.departs) >= kolkataMinutes()) || routeTrips[0]

  try {
    const sessionId = `voice-next-${Date.now()}`
    const prompt = await handleIntent('book next bus from Esplanade to Salt Lake', sessionId, profile)
    assert.equal(prompt.uiAction.type, 'ASK_CONFIRM')
    assert.equal(prompt.uiAction.trips?.exact?.id, expectedTrip.id)
    assert.equal(prompt.entities.from, 'Esplanade')

    const confirmed = await handleIntent('yes', sessionId, profile)
    assert.equal(confirmed.uiAction.type, 'BOOKED')
    assert.equal(confirmed.uiAction.booking?.tripId, expectedTrip.id)
  } finally {
    trip.status = original.status
    trip.baysFree = original.baysFree
  }
})

test('voice booking carries stop and time answers through to confirmation', async () => {
  const trip = trips.find(item => item.id === 'HB-803')!
  const original = { status: trip.status, baysFree: trip.baysFree }
  trip.status = 'ON_TIME'
  trip.baysFree = 1

  try {
    const sessionId = `voice-followup-${Date.now()}`
    const first = await handleIntent('book bus from Esplanade to Salt Lake', sessionId, profile)
    assert.match(first.spokenReply, /time/i)

    const second = await handleIntent('9 am', sessionId, profile)
    assert.equal(second.uiAction.type, 'ASK_CONFIRM')
    assert.equal(second.uiAction.trips?.exact?.id, 'HB-803')

    const confirmed = await handleIntent('yes', sessionId, profile)
    assert.equal(confirmed.uiAction.type, 'BOOKED')
    assert.equal(confirmed.uiAction.booking?.tripId, 'HB-803')
  } finally {
    trip.status = original.status
    trip.baysFree = original.baysFree
  }
})

test('Hindi voice booking understands Devanagari stops, time, and confirmation', async () => {
  const hindiProfile: Profile = { ...profile, language: 'hi', needs: [] }
  const sessionId = `voice-hindi-${Date.now()}`

  const stopPrompt = await handleIntent('बस बुक करें एस्प्लेनेड से साल्ट लेक सेक्टर वी तक', sessionId, hindiProfile)
  assert.equal(stopPrompt.uiAction.type, 'NONE')
  assert.match(stopPrompt.spokenReply, /समय/)

  const timePrompt = await handleIntent('सुबह नौ बजे', sessionId, hindiProfile)
  assert.equal(timePrompt.uiAction.type, 'ASK_CONFIRM')
  assert.equal(timePrompt.entities.from, 'Esplanade')
  assert.equal(timePrompt.entities.to, 'Salt Lake Sector V')
  assert.equal(timePrompt.entities.time, '09:00')
  assert.match(timePrompt.spokenReply, /बुकिंग पक्की/)
  assert.doesNotMatch(timePrompt.spokenReply, /\b(?:Kya|karoon|ke liye)\b/i)

  const confirmed = await handleIntent('हाँ', sessionId, hindiProfile)
  assert.equal(confirmed.uiAction.type, 'BOOKED')
  assert.match(confirmed.spokenReply, /बुकिंग पक्की हो गई/)
  assert.doesNotMatch(confirmed.spokenReply, /\bBooked\b/i)
})

test('Hindi voice booking understands the added New Town and airport demo stops', async () => {
  const hindiProfile: Profile = { ...profile, language: 'hi', needs: [] }
  const sessionId = `voice-hindi-new-stops-${Date.now()}`

  const stopPrompt = await handleIntent('बस बुक करें न्यू टाउन से एयरपोर्ट तक', sessionId, hindiProfile)
  assert.match(stopPrompt.spokenReply, /समय/)

  const timePrompt = await handleIntent('दोपहर दो बजे', sessionId, hindiProfile)
  assert.equal(timePrompt.uiAction.type, 'ASK_CONFIRM')
  assert.equal(timePrompt.entities.from, 'New Town Action Area I')
  assert.equal(timePrompt.entities.to, 'Airport Gate 3')
  assert.equal(timePrompt.uiAction.trips?.later?.id, 'HB-1301')
  assert.match(timePrompt.spokenReply, /एयरपोर्ट गेट तीन/)

  const confirmed = await handleIntent('हाँ', sessionId, hindiProfile)
  assert.equal(confirmed.uiAction.type, 'BOOKED')
  assert.equal(confirmed.uiAction.booking?.tripId, 'HB-1301')
  assert.match(confirmed.spokenReply, /न्यू टाउन.*एयरपोर्ट गेट तीन/)
})

test('Hindi SOS phrase is recognized and answered in Devanagari', async () => {
  const hindiProfile: Profile = { ...profile, language: 'hi' }
  const response = await handleIntent('आपातकालीन मदद भेजें', `voice-hindi-sos-${Date.now()}`, hindiProfile)
  assert.equal(response.uiAction.type, 'SOS')
  assert.match(response.spokenReply, /सहायता अनुरोध/)
  assert.doesNotMatch(response.spokenReply, /\b(?:Main|madad|bhej)\b/i)
})

test('a general Hindi request for help does not trigger SOS', async () => {
  const hindiProfile: Profile = { ...profile, language: 'hi' }
  const response = await handleIntent('मुझे मदद चाहिए', `voice-hindi-help-${Date.now()}`, hindiProfile)
  assert.equal(response.intent, 'HELP')
  assert.notEqual(response.uiAction.type, 'SOS')
})

test('voice reads the free disability fare before confirmation and records zero', async () => {
  const trip = trips.find(item => item.id === 'HB-801')!
  const original = { status: trip.status, baysFree: trip.baysFree }
  trip.status = 'ON_TIME'
  trip.baysFree = 2

  try {
    const sessionId = `voice-free-fare-${Date.now()}`
    const eligibleProfile = { ...profile, disabilityFareEligible: true }
    const prompt = await handleIntent('book bus from Esplanade to Salt Lake Sector V at 8:30 am', sessionId, eligibleProfile)
    assert.equal(prompt.uiAction.type, 'ASK_CONFIRM')
    assert.match(prompt.spokenReply, /zero rupees/i)

    const confirmed = await handleIntent('yes', sessionId, eligibleProfile)
    assert.equal(confirmed.uiAction.booking?.fareAmountPaise, 0)
    assert.equal(confirmed.uiAction.booking?.fareCurrency, 'INR')
    assert.match(confirmed.uiAction.booking?.fareLabel || '', /₹0 total/)
    assert.match(confirmed.spokenReply, /zero rupees/i)
  } finally {
    trip.status = original.status
    trip.baysFree = original.baysFree
  }
})

test('a stop number is not mistaken for a departure time', async () => {
  const sessionId = `voice-gate-number-${Date.now()}`
  const first = await handleIntent('book a bus from Howrah Station', sessionId, profile)
  assert.match(first.spokenReply, /where are you going/i)

  const second = await handleIntent('Airport Gate 3', sessionId, profile)
  assert.match(second.spokenReply, /what time/i)
  assert.equal(second.uiAction.type, 'NONE')
})

test('same-day search excludes departures that have already passed', () => {
  const result = findAlternatives('09:00', ['wheelchair'], 'Esplanade', 'Salt Lake Sector V', kolkataToday())
  assert.ok(result.trips.every(trip => Number(trip.departs.slice(0, 2)) * 60 + Number(trip.departs.slice(3)) >= kolkataMinutes()))
  assert.equal(result.exact === null, kolkataMinutes() > 9 * 60)
})

test('voice scheduling moves a past time to tomorrow in Kolkata time', () => {
  const morning = new Date('2026-11-30T02:00:00.000Z')
  const evening = new Date('2026-11-30T12:00:00.000Z')
  assert.equal(nextServiceDateForTime('09:00', morning), '2026-11-30')
  assert.equal(nextServiceDateForTime('09:00', evening), '2026-12-01')
})

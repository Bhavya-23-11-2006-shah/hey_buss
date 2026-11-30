import test from 'node:test'
import assert from 'node:assert/strict'
import { handleIntent } from '../src/voice'
import { findAlternatives, kolkataMinutes, kolkataToday, nextServiceDateForTime, trips } from '../src/store'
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

  try {
    const sessionId = `voice-next-${Date.now()}`
    const prompt = await handleIntent('book next bus from Esplanade to Salt Lake', sessionId, profile)
    assert.equal(prompt.uiAction.type, 'ASK_CONFIRM')
    assert.equal(prompt.uiAction.trips?.exact?.id, 'HB-801')
    assert.equal(prompt.entities.from, 'Esplanade')

    const confirmed = await handleIntent('yes', sessionId, profile)
    assert.equal(confirmed.uiAction.type, 'BOOKED')
    assert.equal(confirmed.uiAction.booking?.tripId, 'HB-801')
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

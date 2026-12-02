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

test('voice booking handles sentence-case requests and clearly identifies the demo reservation', async () => {
  const trip = trips.find(item => item.id === 'HB-803')!
  const original = { status: trip.status, baysFree: trip.baysFree }
  trip.status = 'ON_TIME'
  const nonWheelchairProfile = { ...profile, needs: [] }

  try {
    const sessionId = `voice-demo-confirm-${Date.now()}`
    const prompt = await handleIntent('Book a bus from Esplanade to Salt Lake at 9 am', sessionId, nonWheelchairProfile)
    assert.equal(prompt.uiAction.type, 'ASK_CONFIRM')
    assert.equal(prompt.entities.time, '09:00')
    assert.equal(prompt.entities.travelDate, nextServiceDateForTime('09:00'))
    assert.match(prompt.spokenReply, /demo only, not a real reservation/i)
    assert.match(prompt.spokenReply, new RegExp(prompt.entities.travelDate === kolkataToday() ? 'today' : 'tomorrow', 'i'))

    const confirmed = await handleIntent('Yes, please', sessionId, nonWheelchairProfile)
    assert.equal(confirmed.uiAction.type, 'BOOKED')
    assert.equal(confirmed.uiAction.booking?.travelDate, prompt.entities.travelDate)
    assert.match(confirmed.spokenReply, /demo booking confirmed/i)
    assert.match(confirmed.spokenReply, /no real ticket was reserved/i)
  } finally {
    trip.status = original.status
    trip.baysFree = original.baysFree
  }
})

test('voice recognizes Hindi confirmation and refusal phrasing', async () => {
  const hindiProfile: Profile = { ...profile, language: 'hi', needs: [] }

  const declinedSession = `voice-hindi-decline-phrase-${Date.now()}`
  await handleIntent('बस बुक करें एस्प्लेनेड से साल्ट लेक सेक्टर वी तक', declinedSession, hindiProfile)
  const declinePrompt = await handleIntent('सुबह नौ बजे', declinedSession, hindiProfile)
  assert.equal(declinePrompt.uiAction.type, 'ASK_CONFIRM')
  const declined = await handleIntent('बुक मत करें', declinedSession, hindiProfile)
  assert.equal(declined.intent, 'CANCEL')
  assert.equal(declined.uiAction.type, 'NONE')
  assert.notEqual((await handleIntent('हाँ', declinedSession, hindiProfile)).uiAction.type, 'BOOKED')

  const hinglishSession = `voice-hinglish-decline-phrase-${Date.now()}`
  await handleIntent('Book a bus from Esplanade to Salt Lake at 9 am', hinglishSession, hindiProfile)
  const hinglishDecline = await handleIntent('mat book karo', hinglishSession, hindiProfile)
  assert.equal(hinglishDecline.intent, 'CANCEL')
  assert.notEqual((await handleIntent('haan', hinglishSession, hindiProfile)).uiAction.type, 'BOOKED')

  const confirmedSession = `voice-hindi-confirm-phrase-${Date.now()}`
  await handleIntent('बस बुक करें एस्प्लेनेड से साल्ट लेक सेक्टर वी तक', confirmedSession, hindiProfile)
  await handleIntent('सुबह नौ बजे', confirmedSession, hindiProfile)
  const confirmed = await handleIntent('ठीक है', confirmedSession, hindiProfile)
  assert.equal(confirmed.uiAction.type, 'BOOKED')
  assert.match(confirmed.spokenReply, /डेमो बुकिंग पक्की हो गई/)
  assert.match(confirmed.spokenReply, /वास्तविक बस टिकट नहीं/)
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
  assert.match(response.spokenReply, /पुष्टि|डेमो अलर्ट/)
  assert.doesNotMatch(response.spokenReply, /\b(?:Main|madad|bhej)\b/i)
})

test('a general Hindi request for help does not trigger SOS', async () => {
  const hindiProfile: Profile = { ...profile, language: 'hi' }
  const response = await handleIntent('मुझे मदद चाहिए', `voice-hindi-help-${Date.now()}`, hindiProfile)
  assert.equal(response.intent, 'HELP')
  assert.notEqual(response.uiAction.type, 'SOS')
})

test('asking for help finding a bus does not open SOS', async () => {
  const response = await handleIntent('Help me find a bus from Esplanade to Salt Lake', `voice-help-bus-${Date.now()}`, profile)

  assert.notEqual(response.uiAction.type, 'SOS')
})

test('voice answers combined route, stop, schedule, and wheelchair questions without booking', async () => {
  const response = await handleIntent(
    'What are all stops on route S12, what are its timings, is there a wheelchair ramp, and what is the next bus?',
    `voice-route-info-${Date.now()}`,
    profile
  )

  assert.equal(response.intent, 'ROUTE_INFO')
  assert.equal(response.uiAction.type, 'NONE')
  assert.equal(response.needsConfirmation, false)
  assert.match(response.spokenReply, /Esplanade.*Salt Lake Sector V/)
  assert.match(response.spokenReply, /Intermediate stops are not configured/)
  assert.match(response.spokenReply, /07:30.*15:30/)
  assert.match(response.spokenReply, /7 of 7 listed departures show a ramp and free bay/)
  assert.match(response.spokenReply, /The next listed sample departure|tomorrow at/)
  assert.match(response.spokenReply, /sample data, not live service/)
})

test('a general timing question reads the sample departures grouped by route', async () => {
  const response = await handleIntent('Which are all the bus timings?', `voice-all-times-${Date.now()}`, profile)

  assert.equal(response.intent, 'ROUTE_INFO')
  assert.equal(response.uiAction.type, 'NONE')
  assert.match(response.spokenReply, /S12 \(Esplanade to Salt Lake Sector V\): 07:30, 08:30, 08:48, 09:00, 09:18, 10:00, 15:30/)
  assert.match(response.spokenReply, /A4 \(Howrah Station to Airport Gate 3\): 07:50, 09:35, 10:10, 12:15, 16:30/)
  assert.match(response.spokenReply, /demo timetable, not live service/i)
})

test('a general Hindi timing question reads sample departures in Hindi', async () => {
  const hindiProfile: Profile = { ...profile, language: 'hi' }
  const response = await handleIntent('सभी बसों का समय बताइए', `voice-all-times-hi-${Date.now()}`, hindiProfile)

  assert.equal(response.intent, 'ROUTE_INFO')
  assert.match(response.spokenReply, /सभी नमूना मार्गों के सूचीबद्ध प्रस्थान समय/)
  assert.match(response.spokenReply, /एस्प्लेनेड से साल्ट लेक सेक्टर पाँच/)
  assert.match(response.spokenReply, /डेमो समय-सारणी है, लाइव सेवा नहीं/)
})

test('voice keeps route context for follow-ups, switches routes, and expands explicit all-route questions', async () => {
  const sessionId = `voice-route-context-${Date.now()}`
  const first = await handleIntent('Tell me the timings for route S12', sessionId, profile)
  assert.match(first.spokenReply, /07:30.*15:30/)

  const tomorrow = await handleIntent('What about tomorrow?', sessionId, profile)
  assert.equal(tomorrow.entities.from, 'Esplanade')
  assert.equal(tomorrow.entities.to, 'Salt Lake Sector V')
  assert.match(tomorrow.spokenReply, /Listed departure times: 07:30.*15:30/)
  assert.match(tomorrow.spokenReply, /repeats daily/)

  const accessibility = await handleIntent('Does it have ramp access?', sessionId, profile)
  assert.equal(accessibility.entities.from, 'Esplanade')
  assert.match(accessibility.spokenReply, /ramp and free bay/)

  await handleIntent('What about route A4?', sessionId, profile)
  const switchedRoute = await handleIntent('And the timings?', sessionId, profile)
  assert.equal(switchedRoute.entities.from, 'Howrah Station')
  assert.equal(switchedRoute.entities.to, 'Airport Gate 3')
  assert.match(switchedRoute.spokenReply, /Listed departure times: 07:50.*16:30/)
  assert.doesNotMatch(switchedRoute.spokenReply, /07:30.*15:30/)

  const allRoutes = await handleIntent('What are all routes and timings?', sessionId, profile)
  assert.match(allRoutes.spokenReply, /S12 \(Esplanade to Salt Lake Sector V\)/)
  assert.match(allRoutes.spokenReply, /A4 \(Howrah Station to Airport Gate 3\)/)
})

test('a short next-departure follow-up uses the current route context', async () => {
  const sessionId = `voice-short-next-followup-${Date.now()}`
  await handleIntent('Tell me the timings for route S12', sessionId, profile)

  const next = await handleIntent('And next?', sessionId, profile)
  assert.equal(next.intent, 'ROUTE_INFO')
  assert.equal(next.uiAction.type, 'NONE')
  assert.equal(next.entities.from, 'Esplanade')
  assert.match(next.spokenReply, /next listed sample departure/i)
  assert.doesNotMatch(next.spokenReply, /Listed departure times:/)
})

test('Hindi route context handles tomorrow follow-ups', async () => {
  const sessionId = `voice-route-context-hi-${Date.now()}`
  const hindiProfile: Profile = { ...profile, language: 'hi' }
  await handleIntent('मार्ग S12 का समय बताइए', sessionId, hindiProfile)

  const response = await handleIntent('कल भी?', sessionId, hindiProfile)
  assert.equal(response.entities.from, 'Esplanade')
  assert.equal(response.entities.to, 'Salt Lake Sector V')
  assert.match(response.spokenReply, /सूचीबद्ध प्रस्थान समय/)
  assert.match(response.spokenReply, /कल के लाइव बदलाव उपलब्ध नहीं हैं/)
})

test('voice next-departure answers roll over to tomorrow after the last listed trip', async () => {
  const now = kolkataMinutes()
  const routeTrips = trips
    .filter(trip => trip.route === 'S12' && trip.status !== 'FULL' && trip.status !== 'CANCELLED')
    .filter(trip => trip.ramp && trip.baysFree > 0)
    .sort((a, b) => minutes(a.departs) - minutes(b.departs))
  const nextToday = routeTrips.find(trip => minutes(trip.departs) >= now)
  const expected = nextToday || routeTrips[0]
  const response = await handleIntent('When is the next bus for route S12?', `voice-next-info-${Date.now()}`, profile)

  assert.ok(expected)
  assert.match(response.spokenReply, new RegExp(
    nextToday ? `today is ${expected.departs}` : `tomorrow at ${expected.departs}`
  ))
})

test('voice jokes are short and do not start booking or SOS actions', async () => {
  const response = await handleIntent('Tell me a bus joke', `voice-joke-${Date.now()}`, profile)

  assert.equal(response.intent, 'HELP')
  assert.match(response.spokenReply, /bus bring a calendar/i)
  assert.equal(response.uiAction.type, 'NONE')
  assert.equal(response.needsConfirmation, false)
})

test('canceling an unconfirmed voice trip prevents a later yes from booking it', async () => {
  const trip = trips.find(item => item.id === 'HB-803')!
  const original = { status: trip.status, baysFree: trip.baysFree }
  trip.status = 'ON_TIME'
  trip.baysFree = 1

  try {
    const sessionId = `voice-cancel-pending-${Date.now()}`
    const prompt = await handleIntent('book bus from Esplanade to Salt Lake at 9 am', sessionId, profile)
    assert.equal(prompt.uiAction.type, 'ASK_CONFIRM')

    const cancelled = await handleIntent('cancel', sessionId, profile)
    assert.equal(cancelled.intent, 'CANCEL')
    assert.equal(cancelled.needsConfirmation, false)
    assert.match(cancelled.spokenReply, /no booking was made/i)

    const lateYes = await handleIntent('yes', sessionId, profile)
    assert.notEqual(lateYes.uiAction.type, 'BOOKED')
    assert.equal(trip.baysFree, 1)
  } finally {
    trip.status = original.status
    trip.baysFree = original.baysFree
  }
})

test('saying no to a voice booking prevents a later yes from booking it', async () => {
  const trip = trips.find(item => item.id === 'HB-803')!
  const original = { status: trip.status, baysFree: trip.baysFree }
  trip.status = 'ON_TIME'
  trip.baysFree = 1

  try {
    const sessionId = `voice-decline-pending-${Date.now()}`
    const prompt = await handleIntent('book bus from Esplanade to Salt Lake at 9 am', sessionId, profile)
    assert.equal(prompt.uiAction.type, 'ASK_CONFIRM')

    const declined = await handleIntent('no', sessionId, profile)
    assert.equal(declined.intent, 'CANCEL')
    assert.equal(declined.needsConfirmation, false)

    const lateYes = await handleIntent('yes', sessionId, profile)
    assert.notEqual(lateYes.uiAction.type, 'BOOKED')
    assert.equal(trip.baysFree, 1)
  } finally {
    trip.status = original.status
    trip.baysFree = original.baysFree
  }
})

test('an SOS interrupts an unconfirmed booking so a later yes cannot book', async () => {
  const trip = trips.find(item => item.id === 'HB-803')!
  const original = { status: trip.status, baysFree: trip.baysFree }
  trip.status = 'ON_TIME'
  trip.baysFree = 1

  try {
    const sessionId = `voice-sos-interrupt-${Date.now()}`
    const prompt = await handleIntent('book bus from Esplanade to Salt Lake at 9 am', sessionId, profile)
    assert.equal(prompt.uiAction.type, 'ASK_CONFIRM')

    const sos = await handleIntent('emergency SOS', sessionId, profile)
    assert.equal(sos.uiAction.type, 'SOS')

    const laterYes = await handleIntent('yes', sessionId, profile)
    assert.notEqual(laterYes.uiAction.type, 'BOOKED')
    assert.equal(trip.baysFree, 1)
  } finally {
    trip.status = original.status
    trip.baysFree = original.baysFree
  }
})

test('Hindi route questions return known endpoint stops and sample accessibility data', async () => {
  const hindiProfile: Profile = { ...profile, language: 'hi' }
  const response = await handleIntent(
    'S12 के सभी स्टॉप और समय बताएं, क्या व्हीलचेयर रैंप है?',
    `voice-hindi-route-info-${Date.now()}`,
    hindiProfile
  )

  assert.equal(response.intent, 'ROUTE_INFO')
  assert.equal(response.entities.from, 'Esplanade')
  assert.equal(response.entities.to, 'Salt Lake Sector V')
  assert.match(response.spokenReply, /बीच के स्टॉप की सूची उपलब्ध नहीं है/)
  assert.match(response.spokenReply, /07:30.*15:30/)
  assert.match(response.spokenReply, /डेमो डेटा है, लाइव सेवा नहीं/)
})

test('route information does not invent a direct route for an unserved stop pair', async () => {
  const response = await handleIntent(
    'What route goes from Park Street to Salt Lake Sector V?',
    `voice-no-direct-route-${Date.now()}`,
    profile
  )

  assert.equal(response.intent, 'ROUTE_INFO')
  assert.match(response.spokenReply, /no direct route/i)
  assert.equal(response.uiAction.type, 'NONE')
})

test('a stop shared by multiple routes prompts for a route instead of mixing timetables', async () => {
  const response = await handleIntent(
    'What are the departures from Airport Gate 3?',
    `voice-ambiguous-stop-${Date.now()}`,
    profile
  )

  assert.equal(response.intent, 'ROUTE_INFO')
  assert.match(response.spokenReply, /A4/)
  assert.match(response.spokenReply, /D4/)
  assert.match(response.spokenReply, /Name the route or both your starting stop and destination/)
  assert.doesNotMatch(response.spokenReply, /Listed departure times/)
})

test('a general next-accessible-bus command is not treated as a route question', async () => {
  const response = await handleIntent('Take the next accessible bus', `voice-next-accessible-${Date.now()}`, profile)

  assert.equal(response.intent, 'TAKE_NEXT')
  assert.notEqual(response.intent, 'ROUTE_INFO')
})

test('voice actions handle capitalized cancellation and tracking requests', async () => {
  const trip = trips.find(item => item.id === 'HB-803')!
  const original = { status: trip.status, baysFree: trip.baysFree }
  trip.status = 'ON_TIME'
  const nonWheelchairProfile = { ...profile, needs: [] }

  try {
    const sessionId = `voice-capitalized-cancel-${Date.now()}`
    const prompt = await handleIntent('Book a bus from Esplanade to Salt Lake at 9 am', sessionId, nonWheelchairProfile)
    assert.equal(prompt.uiAction.type, 'ASK_CONFIRM')

    const cancelled = await handleIntent('Cancel', sessionId, nonWheelchairProfile)
    assert.equal(cancelled.intent, 'CANCEL')
    assert.notEqual((await handleIntent('yes', sessionId, nonWheelchairProfile)).uiAction.type, 'BOOKED')

    const tracking = await handleIntent('Where is my bus?', `voice-capitalized-track-${Date.now()}`, profile)
    assert.equal(tracking.intent, 'TRACK_BUS')
    assert.equal(tracking.uiAction.type, 'SHOW_TRACKING')
  } finally {
    trip.status = original.status
    trip.baysFree = original.baysFree
  }
})

test('voice parses common 12-hour and 24-hour time variations', async () => {
  const cases = [
    { phrase: '12 am', expected: '00:00' },
    { phrase: '12 pm', expected: '12:00' },
    { phrase: '9pm', expected: '21:00' },
    { phrase: '21:15', expected: '21:15' },
    { phrase: "9 o'clock", expected: '09:00' },
  ]

  for (const [index, scenario] of cases.entries()) {
    const response = await handleIntent(
      `Book bus from Esplanade to Salt Lake at ${scenario.phrase}`,
      `voice-time-variant-${index}-${Date.now()}`,
      { ...profile, needs: [] }
    )
    assert.equal(response.entities.time, scenario.expected, scenario.phrase)
  }
})

test('voice reports accessibility for the specifically requested departure', async () => {
  const unavailable = await handleIntent(
    'Does D4 have a ramp at 14:15?',
    `voice-specific-access-no-${Date.now()}`,
    profile
  )
  assert.equal(unavailable.intent, 'ROUTE_INFO')
  assert.match(unavailable.spokenReply, /14:15 sample departure does not have both/i)

  const available = await handleIntent(
    'Does D4 have a ramp at 14:45?',
    `voice-specific-access-yes-${Date.now()}`,
    profile
  )
  assert.equal(available.intent, 'ROUTE_INFO')
  assert.match(available.spokenReply, /14:45 sample departure has a listed ramp/i)
})

test('voice states when demo fare and duration data are unavailable', async () => {
  const response = await handleIntent(
    'How much is the fare and how long is the S12 trip?',
    `voice-missing-route-metrics-${Date.now()}`,
    profile
  )

  assert.equal(response.intent, 'ROUTE_INFO')
  assert.match(response.spokenReply, /does not contain real fare amounts/)
  assert.match(response.spokenReply, /does not include trip durations/)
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

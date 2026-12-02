import test from 'node:test'
import assert from 'node:assert/strict'
import { findAlternatives, resolveStop, trips } from '../src/store'

test('9:00 full trip returns accessible earlier and later alternatives', () => {
  const trip = trips.find(t => t.id === 'HB-803')!
  trip.status = 'FULL'
  trip.baysFree = 0

  const result = findAlternatives('09:00', ['wheelchair'], 'Esplanade', 'Salt Lake Sector V')

  assert.equal(result.exact, null)
  assert.equal(result.earlier?.id, 'HB-802')
  assert.equal(result.later?.id, 'HB-804')
  assert.match(result.reason, /09:00 is full/)
})

test('new Kolkata demo stops resolve to accessible sample departures', () => {
  const destination = resolveStop('New Town')
  assert.equal(destination, 'New Town Action Area I')

  const result = findAlternatives(
    '14:45',
    ['wheelchair'],
    destination,
    'Airport Gate 3',
  )

  assert.equal(result.exact?.id, 'HB-1302')
  assert.equal(result.exact?.ramp, true)
  assert.equal(result.exact?.baysFree, 1)
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FREE_DISABILITY_FARE_LABEL, getFareQuote } from '../src/fares'

test('disability fare eligibility makes the full app fare zero', () => {
  assert.deepEqual(getFareQuote({ disabilityFareEligible: true }), {
    fareAmountPaise: 0,
    fareCurrency: 'INR',
    fareLabel: FREE_DISABILITY_FARE_LABEL,
  })
})

test('missing or false eligibility does not invent a zero fare', () => {
  assert.deepEqual(getFareQuote({}), { fareLabel: 'Fare paid on board (demo)' })
  assert.deepEqual(getFareQuote({ disabilityFareEligible: false }), { fareLabel: 'Fare paid on board (demo)' })
})

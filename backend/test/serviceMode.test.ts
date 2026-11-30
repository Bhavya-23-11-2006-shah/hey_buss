import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getServiceModeStatus, isSampleServiceMode } from '../src/serviceMode'

test('sample fixtures require explicit opt-in in non-production mode', () => {
  assert.equal(isSampleServiceMode({ NODE_ENV: 'development' }), false)
  assert.equal(isSampleServiceMode({ NODE_ENV: 'development', SERVICE_MODE: 'demo' }), true)
  assert.equal(getServiceModeStatus({ NODE_ENV: 'development', SERVICE_MODE: 'demo' }).mode, 'sample')
})

test('production disables sample fixtures even when demo mode is requested', () => {
  assert.equal(isSampleServiceMode({ NODE_ENV: 'production' }), false)
  assert.equal(isSampleServiceMode({ NODE_ENV: 'production', SERVICE_MODE: 'demo' }), false)
  assert.equal(getServiceModeStatus({ NODE_ENV: 'production' }).mode, 'unavailable')
})

test('unknown service modes fail closed', () => {
  assert.equal(isSampleServiceMode({ NODE_ENV: 'development', SERVICE_MODE: 'live' }), false)
  assert.equal(getServiceModeStatus({ NODE_ENV: 'development', SERVICE_MODE: 'live' }).transitAvailable, false)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getServiceModeStatus, isSampleServiceMode } from '../src/serviceMode'

test('sample fixtures require explicit demo opt-in', () => {
  assert.equal(isSampleServiceMode({ NODE_ENV: 'development' }), false)
  assert.equal(isSampleServiceMode({ NODE_ENV: 'development', SERVICE_MODE: 'demo' }), true)
  assert.equal(getServiceModeStatus({ NODE_ENV: 'development', SERVICE_MODE: 'demo' }).mode, 'sample')
})

test('production uses sample fixtures only when demo mode is explicitly requested', () => {
  assert.equal(isSampleServiceMode({ NODE_ENV: 'production' }), false)
  assert.equal(isSampleServiceMode({ NODE_ENV: 'production', SERVICE_MODE: 'demo' }), true)
  assert.equal(getServiceModeStatus({ NODE_ENV: 'production', SERVICE_MODE: 'demo' }).mode, 'sample')
  assert.equal(getServiceModeStatus({ NODE_ENV: 'production' }).mode, 'unavailable')
})

test('unknown service modes fail closed', () => {
  assert.equal(isSampleServiceMode({ NODE_ENV: 'development', SERVICE_MODE: 'live' }), false)
  assert.equal(getServiceModeStatus({ NODE_ENV: 'development', SERVICE_MODE: 'live' }).transitAvailable, false)
})

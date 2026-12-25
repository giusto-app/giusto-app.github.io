import { describe, expect, test } from 'bun:test'
import { channelRate, shouldRenew } from './outputChannel'

describe('channelRate', () => {
  const load = 1_798_149_937_000

  test('never repeats a rate within a page, nor just after a reload', () => {
    const rates = Array.from({ length: 200 }, (_, n) => channelRate(load, n))
    expect(new Set(rates).size).toBe(200)
    expect(channelRate(load + 1000, 0)).not.toBe(channelRate(load, 0))
  })

  test('is never a rate another context gets by default', () => {
    for (let n = 0; n < 900; n++) {
      expect(channelRate(load, n)).toBeGreaterThan(48000)
      expect(channelRate(load, n)).toBeLessThan(49000)
    }
  })
})

describe('shouldRenew', () => {
  test('after a break, when idle or when only drones play', () => {
    expect(shouldRenew({ wasAway: true, ageS: 10, claims: [] })).toBe(true)
    expect(shouldRenew({ wasAway: true, ageS: 10, claims: ['drone:a', 'drone:b'] })).toBe(true)
  })

  test('never under a practice take', () => {
    expect(shouldRenew({ wasAway: true, ageS: 9999, claims: ['practice'] })).toBe(false)
    expect(shouldRenew({ wasAway: true, ageS: 9999, claims: ['drone:a', 'practice'] })).toBe(false)
  })

  test('an old channel is renewed only between sounds', () => {
    expect(shouldRenew({ wasAway: false, ageS: 299, claims: [] })).toBe(false)
    expect(shouldRenew({ wasAway: false, ageS: 300, claims: [] })).toBe(true)
    expect(shouldRenew({ wasAway: false, ageS: 3000, claims: ['drone:a'] })).toBe(false)
  })
})

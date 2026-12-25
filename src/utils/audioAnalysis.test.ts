import { describe, expect, test } from 'bun:test'
import { NoteDetector } from './audioAnalysis'
import { afterCountIn, countInNumber, shouldStop } from './takeControl'

const RATE = 44100
const tone = (hz: number, ms: number, level = 0.2) =>
  Float32Array.from({ length: Math.round((RATE * ms) / 1000) }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / RATE))
const join = (...parts: Float32Array[]) => {
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) { all.set(p, at); at += p.length }
  return all
}

describe('NoteDetector', () => {
  const take = join(tone(440, 200), tone(466.16, 200), new Float32Array(RATE / 2), tone(587.33, 200))

  test('finds the same notes however the sound is cut up', () => {
    const whole = new NoteDetector(RATE)
    whole.push(take)
    const notes = whole.finish()
    expect(notes.map(n => n.midiNote)).toEqual([69, 70, 74])
    for (const size of [128, 1000, 1024, 5000]) {
      const live = new NoteDetector(RATE)
      for (let i = 0; i < take.length; i += size) live.push(take.subarray(i, i + size))
      expect(live.finish()).toEqual(notes)
    }
  })

  test('a quiet hum is neither a note nor playing', () => {
    const d = new NoteDetector(RATE)
    d.push(tone(120, 1000, 0.001))
    expect(d.finish()).toEqual([])
    expect(d.lastPlayedMs).toBeNull()
  })

  test('a string left ringing faintly does not count as playing', () => {
    const d = new NoteDetector(RATE)
    d.push(join(tone(440, 500), tone(440, 3000, 0.004)))
    expect(d.lastPlayedMs).toBeLessThan(600)
    expect(shouldStop(d, 0)).toBe(true)
  })
})

describe('take control', () => {
  test('waits for the player to begin, then stops after the silence', () => {
    expect(shouldStop({ elapsedMs: 60_000, lastPlayedMs: null }, 3000)).toBe(false)
    expect(shouldStop({ elapsedMs: 60_000, lastPlayedMs: 2900 }, 3000)).toBe(false)
    expect(shouldStop({ elapsedMs: 9000, lastPlayedMs: 7000 }, 3000)).toBe(false)
    expect(shouldStop({ elapsedMs: 9500, lastPlayedMs: 7000 }, 3000)).toBe(true)
  })

  test('drops what ended during the count-in, keeps a note begun early', () => {
    const note = (startMs: number, endMs: number) => ({ midiNote: 69, avgFrequency: 440, avgCents: 0, startMs, endMs })
    expect(afterCountIn([note(500, 900), note(2900, 3200), note(3200, 3400)], 3000)).toHaveLength(2)
  })

  test('counts 3, 2, 1, play', () => {
    expect([0, 999, 1000, 2500, 3000, 4000].map(t => countInNumber(t, 3000))).toEqual([3, 3, 2, 1, 0, 0])
  })
})

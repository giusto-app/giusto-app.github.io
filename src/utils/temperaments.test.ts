import { describe, expect, test } from 'bun:test'
import { INSTRUMENTS, openStringTargets } from './instruments'
import { frequencyToNote } from './noteUtils'
import { TEMPERAMENT_KEYS, TEMPERAMENTS, temperamentLabel, temperamentOffsets } from './temperaments'

const A = 9
const D = 2

const centsFromEqual = (ratio: number, semitones: number) => 1200 * Math.log2(ratio) - 100 * semitones

describe('temperamentOffsets', () => {
  test('the tonic sits at 0 in every temperament and key', () => {
    for (const key of TEMPERAMENT_KEYS) {
      for (let tonic = 0; tonic < 12; tonic++) {
        expect(temperamentOffsets(key, tonic)[tonic]).toBe(0)
      }
    }
  })

  test('a table anchored on C is the table as written', () => {
    expect(temperamentOffsets('just', 0)).toEqual(TEMPERAMENTS.just.offsets)
  })

  test('an open A at concert pitch reads in tune in Just (it read +15.6)', () => {
    expect(frequencyToNote(440, temperamentOffsets('just', A)).cents).toBeCloseTo(0, 6)
  })

  test('a pure D major triad on the tonic reads 0 throughout in Just', () => {
    const offsets = temperamentOffsets('just', D)
    const tonic = 440 * Math.pow(2, -7 / 12)
    for (const ratio of [1, 5 / 4, 3 / 2]) {
      expect(frequencyToNote(tonic * ratio, offsets).cents).toBeCloseTo(0, 2)
    }
  })

  test('a pure minor third (6:5) reads 0 in Just', () => {
    const offsets = temperamentOffsets('just', D)
    const tonic = 440 * Math.pow(2, -7 / 12)
    expect(frequencyToNote(tonic * 6 / 5, offsets).cents).toBeCloseTo(0, 2)
  })

  test('Pythagorean on A agrees with the open strings tuned in pure fifths', () => {
    const offsets = temperamentOffsets('pythagorean', A)
    for (const instrument of [INSTRUMENTS.violin, INSTRUMENTS.viola, INSTRUMENTS.cello]) {
      for (const string of openStringTargets(instrument, 440)) {
        expect(frequencyToNote(string.frequency, offsets).cents).toBeCloseTo(0, 2)
      }
    }
  })
})

test('every Just offset matches its ratio', () => {
  const ratios = [1, 25 / 24, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 16 / 9, 15 / 8]
  ratios.forEach((ratio, i) => {
    expect(TEMPERAMENTS.just.offsets[i]).toBeCloseTo(centsFromEqual(ratio, i), 2)
  })
})

describe('temperamentLabel', () => {
  test('names the anchor, except for equal temperament which has none', () => {
    expect(temperamentLabel('just', D)).toBe('Just on D')
    expect(temperamentLabel('just', 1, 'Db')).toBe('Just on Db')
    expect(temperamentLabel('equal', D)).toBe('Equal')
  })
})

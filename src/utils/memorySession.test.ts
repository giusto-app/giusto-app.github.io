import { describe, expect, test } from 'bun:test'
import { advance, countsForSchedule } from './memorySession'
import { createCard, scheduleNext, todayIso } from './spaceRepetition'

describe('advance', () => {
  test('a recalled card is done', () => expect(advance(['a', 'b', 'c'], 3)).toEqual(['b', 'c']))
  test('a failed card returns after two others', () => expect(advance(['a', 'b', 'c', 'd'], 1)).toEqual(['b', 'c', 'a', 'd']))
  test('a failed last card returns at once', () => expect(advance(['a'], 1)).toEqual(['a']))
})

describe('countsForSchedule', () => {
  const today = todayIso()
  const fresh = createCard('p', 'Piece', 'Bars 1–3')

  test('the first attempt always counts', () => expect(countsForSchedule(fresh, 3, today)).toBe(true))

  test('extra practice does not push the review away, forgetting brings it back', () => {
    const good = scheduleNext(fresh, 4, 100)
    expect(countsForSchedule(good, 4, today)).toBe(false)
    expect(countsForSchedule(good, 1, today)).toBe(true)
  })

  test('failing again the same day is not recorded twice', () => {
    expect(countsForSchedule(scheduleNext(fresh, 1, 20), 1, today)).toBe(false)
  })
})

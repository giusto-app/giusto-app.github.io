import { describe, expect, test } from 'bun:test'
import { MEMORY_PIECES } from './memoryPieces'
import { cardForItem, planPiece, todaySession } from './memoryPlan'
import { scheduleNext, todayIso, type LearnCard } from './spaceRepetition'

const piece = MEMORY_PIECES[0]!
const plan = planPiece(piece)
const today = todayIso()
const bars = (items: Array<{ startMeasure: number; endMeasure: number }>) => items.map(i => `${i.startMeasure}-${i.endMeasure}`)

function graded(ids: string[], grade: 1 | 2 | 3 | 4, date = '2020-01-01', nextReview = '2999-01-01'): LearnCard[] {
  return ids.map(id => ({
    ...cardForItem(piece, plan.find(i => i.id === id)!, []),
    lastReview: date, nextReview, reviews: [{ date, grade, score: 0 }],
  }))
}

describe('planPiece', () => {
  test('20 sections, a join per seam inside each half, the halves, the whole', () => {
    const count = (kind: string) => plan.filter(i => i.kind === kind).length
    expect([count('section'), count('join'), count('part'), count('whole')]).toEqual([20, 18, 2, 1])
    expect(new Set(plan.map(i => i.id)).size).toBe(plan.length)
  })

  test('nothing is joined across the repeat bar', () => {
    expect(plan.some(i => i.kind === 'join' && i.startMeasure <= 54 && i.endMeasure >= 55)).toBe(false)
  })
})

describe('todaySession', () => {
  test('a new piece starts with its first three sections', () => {
    const s = todaySession(plan, [], today)
    expect(s.due).toEqual([])
    expect(bars(s.fresh)).toEqual(['1-3', '4-9', '9-11'])
  })

  test('sections started today use up the allowance', () => {
    const s = todaySession(plan, graded(['bach-presto#1-3'], 2, today), today)
    expect(bars(s.fresh)).toEqual(['4-9', '9-11'])
  })

  test('a join opens once both its sections are solid', () => {
    const solid = todaySession(plan, graded(['bach-presto#1-3', 'bach-presto#4-9'], 3), today)
    expect(bars(solid.fresh)[0]).toBe('1-9')
    const shaky = todaySession(plan, [...graded(['bach-presto#1-3'], 3), ...graded(['bach-presto#4-9'], 2)], today)
    expect(bars(shaky.fresh)).not.toContain('1-9')
  })

  test('the whole piece waits for both halves', () => {
    const parts = plan.filter(i => i.kind === 'part').map(i => i.id)
    const rest = plan.filter(i => i.kind === 'section' || i.kind === 'join').map(i => i.id)
    expect(todaySession(plan, graded(rest, 3), today).fresh.map(i => i.kind)).toEqual(['part', 'part'])
    expect(todaySession(plan, graded([...rest, ...parts], 3), today).fresh.map(i => i.kind)).toEqual(['whole'])
  })

  test('a due review comes back, and a graded card leaves the session', () => {
    const [card] = graded(['bach-presto#1-3'], 3, '2020-01-01', today)
    expect(bars(todaySession(plan, [card!], today).due)).toEqual(['1-3'])
    expect(todaySession(plan, [scheduleNext(card!, 3, 100)], today).due).toEqual([])
  })
})

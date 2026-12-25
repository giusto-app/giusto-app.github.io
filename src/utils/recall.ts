// Was it played from memory? Compares what the microphone heard with the notes
// of the score, bar by bar.
//
// Unlike dtw.ts, which stretches time to fit and accepts a semitone either
// side, this is an edit-distance alignment: a wrong note is wrong, a skipped
// bar is skipped, and the player is picked up again where they rejoin. That
// matters more than stopping at the first slip — a detector misreads the odd
// note, and what the player needs to know is WHICH bars did not come back.
import { buildPlaybackTimelineFromScore, type Score } from 'lilyjs'

export interface RecallNote {
  /** Rendered event ids sounding at this onset (two for a two-voice double stop). */
  eventIds: string[]
  /** Any one of these pitches satisfies the note. */
  midis: number[]
  /** 1-based written bar. */
  measure: number
}

export interface PlayedNote { midi: number; cents: number }

export type BarRecall = 'known' | 'shaky' | 'lost'

export interface RecallResult {
  /** One entry per expected note. */
  notes: Array<'correct' | 'wrong' | 'missed'>
  bars: Array<{ measure: number; recall: BarRecall }>
  correctCount: number
  /** Notes recalled, 0–100. */
  score: number
  /** Average distance from the pitch over the correct notes; null when there are none. */
  avgAbsCents: number | null
  /** First bar that was mostly gone. */
  firstLostBar: number | null
}

/** The written notes in order: first time through each repeat, chords as one note. */
export function recallNotes(score: Score, partIndex = 0): RecallNote[] {
  const events = buildPlaybackTimelineFromScore(score).events
    .filter(e => e.partIndex === partIndex && e.occurrenceIndex === 0 && !e.isRest && !e.isGrace && e.pitches.length > 0)
    .map(e => ({ e, start: e.startQN.num / e.startQN.den }))
    .sort((a, b) => a.start - b.start)
  const notes: RecallNote[] = []
  let lastStart = -1
  for (const { e, start } of events) {
    const midis = e.pitches.map(p => p.midi)
    if (notes.length > 0 && Math.abs(start - lastStart) < 1e-6) {
      const same = notes[notes.length - 1]!
      same.eventIds.push(e.eventId)
      same.midis.push(...midis)
    } else {
      notes.push({ eventIds: [e.eventId], midis, measure: e.measureIndex + 1 })
    }
    lastStart = start
  }
  return notes
}

export function notesInBars(notes: readonly RecallNote[], startMeasure: number, endMeasure: number): RecallNote[] {
  return notes.filter(n => n.measure >= startMeasure && n.measure <= endMeasure)
}

/** Same pitch, or the same note in another octave: detectors slip by octaves, memories rarely do. */
function matches(expected: RecallNote, played: PlayedNote): boolean {
  return expected.midis.some(m => (m - played.midi) % 12 === 0)
}

const MISSED = 1
const EXTRA = 1
const WRONG = 1.2

/** A bar with up to this share of its notes gone still counts as remembered, shakily. */
const SHAKY_SHARE = 1 / 3

export function evaluateRecall(expected: readonly RecallNote[], played: readonly PlayedNote[]): RecallResult {
  const n = expected.length
  const m = played.length
  // cost[i][j]: cheapest alignment of the first i expected with the first j played.
  const cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1))
  for (let i = 1; i <= n; i++) cost[i]![0] = i * MISSED
  for (let j = 1; j <= m; j++) cost[0]![j] = j * EXTRA
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const pair = matches(expected[i - 1]!, played[j - 1]!) ? 0 : WRONG
      cost[i]![j] = Math.min(cost[i - 1]![j - 1]! + pair, cost[i - 1]![j]! + MISSED, cost[i]![j - 1]! + EXTRA)
    }
  }

  const notes: RecallResult['notes'] = new Array(n).fill('missed')
  let cents = 0
  let correctCount = 0
  let i = n
  let j = m
  while (i > 0 && j > 0) {
    const hit = matches(expected[i - 1]!, played[j - 1]!)
    const here = cost[i]![j]!
    if (Math.abs(here - (cost[i - 1]![j - 1]! + (hit ? 0 : WRONG))) < 1e-9) {
      notes[i - 1] = hit ? 'correct' : 'wrong'
      if (hit) { correctCount++; cents += Math.abs(played[j - 1]!.cents) }
      i--; j--
    } else if (Math.abs(here - (cost[i - 1]![j]! + MISSED)) < 1e-9) {
      i--
    } else {
      j--
    }
  }

  const perBar = new Map<number, { total: number; gone: number }>()
  expected.forEach((note, k) => {
    const bar = perBar.get(note.measure) ?? { total: 0, gone: 0 }
    bar.total++
    if (notes[k] !== 'correct') bar.gone++
    perBar.set(note.measure, bar)
  })
  const bars = [...perBar].map(([measure, { total, gone }]) => ({
    measure,
    recall: (gone === 0 ? 'known' : gone / total <= SHAKY_SHARE ? 'shaky' : 'lost') as BarRecall,
  }))

  return {
    notes,
    bars,
    correctCount,
    score: n > 0 ? Math.round((100 * correctCount) / n) : 0,
    avgAbsCents: correctCount > 0 ? cents / correctCount : null,
    firstLostBar: bars.find(b => b.recall === 'lost')?.measure ?? null,
  }
}

export type Help = 'none' | 'first-bar' | 'score'

/** The grade to suggest. Needing help caps it: recall with the score open is not recall. */
export function suggestGrade(result: RecallResult, help: Help): 1 | 2 | 3 | 4 {
  const anyLost = result.firstLostBar !== null
  const earned = !anyLost && result.score >= 95 ? 4 : !anyLost && result.score >= 80 ? 3 : result.score >= 50 ? 2 : 1
  const cap = help === 'none' ? 4 : help === 'first-bar' ? 3 : 2
  return Math.min(earned, cap) as 1 | 2 | 3 | 4
}

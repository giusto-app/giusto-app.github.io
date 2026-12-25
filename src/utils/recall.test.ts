import { describe, expect, test } from 'bun:test'
import { parseSource, type Score } from 'lilyjs'
import { NoteDetector } from './audioAnalysis'
import { MEMORY_PIECES } from './memoryPieces'
import { evaluateRecall, notesInBars, recallNotes, suggestGrade, type PlayedNote, type RecallNote } from './recall'

const source = await Bun.file(new URL('../../public/tunes/Bach-Presto-BWV-1001.ly', import.meta.url)).text()
const block = parseSource(source).document!.blocks.find(b => b.type === 'score') as { score: Score }
const presto = recallNotes(block.score)

const play = (notes: readonly RecallNote[]): PlayedNote[] => notes.map(n => ({ midi: n.midis[0]!, cents: 0 }))

describe('the Presto score', () => {
  test('is 136 bars, six onsets in every bar but the cadences', () => {
    const perBar = new Map<number, number>()
    for (const n of presto) perBar.set(n.measure, (perBar.get(n.measure) ?? 0) + 1)
    expect(perBar.size).toBe(136)
    expect([...perBar].filter(([, count]) => count !== 6)).toEqual([[53, 4], [54, 1], [135, 4], [136, 1]])
  })

  test('has a section for every bar', () => {
    const { sections } = MEMORY_PIECES[0]!
    for (let bar = 1; bar <= 136; bar++) {
      expect(sections.some(s => bar >= s.startMeasure && bar <= s.endMeasure)).toBe(true)
    }
  })
})

describe('evaluateRecall', () => {
  const bars = notesInBars(presto, 4, 9)

  test('a clean take is all known', () => {
    const r = evaluateRecall(bars, play(bars))
    expect(r.score).toBe(100)
    expect(r.firstLostBar).toBeNull()
    expect(suggestGrade(r, 'none')).toBe(4)
  })

  test('a note a semitone off is wrong, and one slip leaves the bar shaky, not lost', () => {
    const played = play(bars)
    played[8] = { ...played[8]!, midi: played[8]!.midi + 1 }
    const r = evaluateRecall(bars, played)
    expect(r.notes[8]).toBe('wrong')
    expect(r.bars.map(b => b.recall)).toEqual(['known', 'shaky', 'known', 'known', 'known', 'known'])
    expect(r.firstLostBar).toBeNull()
  })

  test('a skipped bar is the only one lost: the player is picked up after it', () => {
    const r = evaluateRecall(bars, play(bars.filter(n => n.measure !== 6)))
    expect(r.firstLostBar).toBe(6)
    expect(r.bars.filter(b => b.recall === 'lost')).toHaveLength(1)
  })

  test('stopping early loses the rest', () => {
    const r = evaluateRecall(bars, play(notesInBars(bars, 4, 6)))
    expect(r.bars.filter(b => b.recall === 'lost').map(b => b.measure)).toEqual([7, 8, 9])
    expect(suggestGrade(r, 'none')).toBe(2)
  })

  test('a false start then the whole passage costs nothing', () => {
    const r = evaluateRecall(bars, [...play(bars.slice(0, 5)), ...play(bars)])
    expect(r.score).toBe(100)
  })

  test('silence recalls nothing', () => {
    const r = evaluateRecall(bars, [])
    expect(r.score).toBe(0)
    expect(suggestGrade(r, 'none')).toBe(1)
  })

  test('help caps the suggested grade', () => {
    const r = evaluateRecall(bars, play(bars))
    expect(suggestGrade(r, 'first-bar')).toBe(3)
    expect(suggestGrade(r, 'score')).toBe(2)
  })
})

/** What the detector hears of a bowed-string-like tone (falling harmonics) with 25¢ of vibrato. */
function listenTo(midis: number[], noteMs: number, a4 = 440): NoteDetector {
  const sampleRate = 44100
  const perNote = Math.round((noteMs / 1000) * sampleRate)
  const data = new Float32Array(perNote * midis.length + sampleRate / 4)
  let phase = 0
  midis.forEach((midi, k) => {
    for (let i = 0; i < perNote; i++) {
      const at = k * perNote + i
      const cents = 25 * Math.sin((2 * Math.PI * 5.5 * at) / sampleRate)
      phase += (2 * Math.PI * a4 * Math.pow(2, (midi - 69 + cents / 100) / 12)) / sampleRate
      let v = 0
      for (let h = 1; h <= 6; h++) v += Math.sin(phase * h) / h
      const edge = Math.min(1, i / 200, (perNote - i) / 200)
      data[at] = 0.2 * v * edge
    }
  })
  const detector = new NoteDetector(sampleRate, { concertPitchHz: a4 })
  detector.push(data)
  return detector
}

describe('from sound to recall', () => {
  const hear = (notes: RecallNote[], noteMs: number, a4 = 440) =>
    listenTo(notes.map(n => n.midis[0]!), noteMs, a4).finish()
      .map(n => ({ midi: n.midiNote, cents: n.avgCents }))

  for (const noteMs of [250, 150, 100]) {
    test(`bars 32–42, full of half steps, are heard at ${noteMs} ms a note`, () => {
      const bars = notesInBars(presto, 32, 42)
      const r = evaluateRecall(bars, hear(bars, noteMs))
      expect(r.score).toBeGreaterThanOrEqual(95)
      expect(r.firstLostBar).toBeNull()
    })
  }

  test('at baroque pitch the notes are the same notes', () => {
    const bars = notesInBars(presto, 1, 3)
    expect(evaluateRecall(bars, hear(bars, 200, 415)).score).toBe(100)
  })
})

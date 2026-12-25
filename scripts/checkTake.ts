// Scores a recording against a memorized piece, as the Learn tab would:
//
//   bun run scripts/checkTake.ts ~/Desktop/presto.m4a 1-11 [concert pitch]
//
// For checking the note detector on a real violin. Uses macOS's afconvert, so it
// reads whatever QuickTime or Voice Memos saves.
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseSource, type Score } from 'lilyjs'
import { NoteDetector } from '../src/utils/audioAnalysis'
import { MEMORY_PIECES } from '../src/utils/memoryPieces'
import { evaluateRecall, notesInBars, recallNotes } from '../src/utils/recall'

const [file, bars = '', pitch = '440'] = process.argv.slice(2)
const range = /^(\d+)-(\d+)$/.exec(bars)
if (!file || !range) {
  console.error('Usage: bun run scripts/checkTake.ts <recording> <first bar>-<last bar> [concert pitch]')
  process.exit(1)
}

const RATE = 48000
const dir = await mkdtemp(join(tmpdir(), 'giusto-take-'))
let samples: Float32Array
try {
  const raw = join(dir, 'take.wav')
  await Bun.$`afconvert -f WAVE -d LEF32@${RATE} -c 1 ${file} ${raw}`
  const bytes = await Bun.file(raw).arrayBuffer()
  const view = new DataView(bytes)
  let at = 12
  while (view.getUint32(at) !== 0x64617461 /* 'data' */) at += 8 + view.getUint32(at + 4, true)
  samples = new Float32Array(bytes.slice(at + 8, at + 8 + view.getUint32(at + 4, true)))
} finally {
  await rm(dir, { recursive: true })
}

const piece = MEMORY_PIECES[0]!
const source = await Bun.file(new URL(`../public${piece.file}`, import.meta.url)).text()
const block = parseSource(source).document!.blocks.find(b => b.type === 'score') as { score: Score }
const expected = notesInBars(recallNotes(block.score), Number(range[1]), Number(range[2]))

const started = performance.now()
const detector = new NoteDetector(RATE, { concertPitchHz: Number(pitch) })
detector.push(samples)
const heard = detector.finish()
const ms = performance.now() - started
const result = evaluateRecall(expected, heard.map(n => ({ midi: n.midiNote, cents: n.avgCents })))

const seconds = samples.length / RATE
console.log(`${piece.title}, bars ${bars}`)
console.log(`${heard.length} notes heard, ${expected.length} written, ${result.correctCount} matched: ${result.score}%`)
for (const { measure, recall } of result.bars) {
  const marks = expected.flatMap((n, k) => (n.measure === measure ? [{ correct: '✓', wrong: '✗', missed: '·' }[result.notes[k]!]] : []))
  console.log(`  bar ${String(measure).padStart(3)}  ${marks.join(' ')}  ${recall}`)
}
console.log(`Analyzed ${seconds.toFixed(1)} s of sound in ${ms.toFixed(0)} ms (${(seconds * 1000 / ms).toFixed(0)}x faster than playing)`)

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useIsActiveTab } from '../../activeTab'
import { useMeasureRecorder } from '../../hooks/useMeasureRecorder'
import type { LoadedPiece } from '../../hooks/useMemoryPiece'
import type { MemoryPiece } from '../../utils/memoryPieces'
import { barsLabel, cardForItem, type MemoryItem } from '../../utils/memoryPlan'
import { advance, countsForSchedule, type Grade } from '../../utils/memorySession'
import { evaluateRecall, notesInBars, suggestGrade, type Help, type RecallResult } from '../../utils/recall'
import { daysUntilReview, scheduleNext, todayIso, type LearnCard } from '../../utils/spaceRepetition'
import LilyScore from '../practice/LilyScore'

const COUNT_IN_MS = 3000

const MM_PER_PX = 25.4 / 96
/** Printed size over screen size: a little smaller than paper, for more bars per line. */
const PAPER_SCALE = 1.25

const GRADES: Array<{ grade: Grade; label: string; color: string }> = [
  { grade: 1, label: 'Again', color: 'text-red-400' },
  { grade: 2, label: 'Hard', color: 'text-amber-400' },
  { grade: 3, label: 'Good', color: 'text-emerald-400' },
  { grade: 4, label: 'Easy', color: 'text-blue-400' },
]

interface MemorySessionProps {
  piece: MemoryPiece
  data: LoadedPiece
  /** What to play, in order. */
  items: MemoryItem[]
  cards: LearnCard[]
  concertPitch: number
  onGrade: (card: LearnCard, grade: Grade, score: number) => void
  onExit: () => void
}

type Phase = 'study' | 'cue' | 'result'

/** One card after another: study it if it is new, play it from memory, see what came back. */
export default function MemorySession({ piece, data, items, cards, concertPitch, onGrade, onExit }: MemorySessionProps) {
  const [queue, setQueue] = useState(items)
  const [played, setPlayed] = useState(0)
  const item = queue[0]
  const isNew = (i: MemoryItem | undefined) => i !== undefined && !cards.some(c => c.id === i.id)

  const [phase, setPhase] = useState<Phase>(isNew(item) ? 'study' : 'cue')
  const [help, setHelp] = useState<Help>('none')
  const [result, setResult] = useState<RecallResult | null>(null)

  const { recorderState, countIn, notesHeard, startRecording, stopRecording, detectedNotes, errorMessage, reset } =
    useMeasureRecorder({ concertPitchHz: concertPitch, countInMs: COUNT_IN_MS, autoStop: true })

  const expected = useMemo(
    () => (item ? notesInBars(data.notes, item.startMeasure, item.endMeasure) : []), [data, item])

  useEffect(() => {
    if (recorderState !== 'done' || detectedNotes.length === 0) return
    setResult(evaluateRecall(expected, detectedNotes.map(n => ({ midi: n.midiNote, cents: n.avgCents }))))
    setPhase('result')
    reset()
  }, [recorderState, detectedNotes, expected, reset])

  // Tabs stay mounted: do not keep listening from behind another one.
  const visible = useIsActiveTab('learn')
  useEffect(() => { if (!visible) reset() }, [visible, reset])

  const eventIds = useMemo(() => expected.map(n => n.eventIds), [expected])

  if (!item) {
    return (
      <Frame title={piece.title} subtitle="Session finished" onExit={onExit}>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          <p className="text-lg font-bold text-[color:var(--neu-fg)]">Done</p>
          <p className="text-sm text-[color:var(--neu-fg2)]">
            {played === 1 ? '1 passage' : `${played} passages`} played from memory.
          </p>
        </div>
        <PrimaryButton onClick={onExit}>Back to the piece</PrimaryButton>
      </Frame>
    )
  }

  const card = cardForItem(piece, item, cards)
  const bars = barsLabel(item.startMeasure, item.endMeasure)
  const left = queue.length > 1 ? `${queue.length} left` : 'Last one'
  const frame = { title: item.name, subtitle: `${bars} · ${left}`, onExit }

  function retry() {
    reset()
    setResult(null)
    setHelp('none')
    setPhase('cue')
  }

  function grade(g: Grade) {
    if (!result) return
    if (countsForSchedule(card, g, todayIso())) onGrade(card, g, result.score)
    const next = advance(queue, g)
    setQueue(next)
    setPlayed(n => n + 1)
    setResult(null)
    setHelp('none')
    // `cards` does not hold the card just graded yet, so compare by id.
    setPhase(next[0] && next[0].id !== item!.id && isNew(next[0]) ? 'study' : 'cue')
  }

  // ── Study: a new passage, with the score ───────────────────────────────────
  if (phase === 'study') {
    return (
      <Frame {...frame}>
        {item.tip && <p className="text-sm text-[color:var(--neu-fg)] leading-relaxed">{item.tip}</p>}
        <ScoreCard source={data.source} item={item} />
        <p className="text-xs text-[color:var(--neu-fg2)] leading-relaxed">
          Play it with the score until it feels easy, slowly first. Then hide the score.
        </p>
        <PrimaryButton onClick={() => setPhase('cue')}>Play it from memory</PrimaryButton>
      </Frame>
    )
  }

  // ── Result ─────────────────────────────────────────────────────────────────
  if (phase === 'result' && result) {
    const suggested = suggestGrade(result, help)
    const today = todayIso()
    return (
      <Frame {...frame}>
        <div className="neu-surface rounded-2xl px-4 py-4 flex items-center gap-4">
          <p id="recall-score" className="text-3xl font-bold tabular-nums text-[color:var(--neu-fg)]">{result.score}%</p>
          <div className="text-sm text-[color:var(--neu-fg2)] leading-snug">
            <p>{result.correctCount} of {expected.length} notes recalled</p>
            {result.firstLostBar !== null
              ? <p>Memory gave way at bar {result.firstLostBar}</p>
              : result.avgAbsCents !== null && <p>{Math.round(result.avgAbsCents)}¢ from equal temperament on average</p>}
          </div>
        </div>

        <ul id="recall-bars" aria-label="Bar by bar" className="flex flex-wrap gap-1.5">
          {result.bars.map(b => (
            <li
              key={b.measure}
              aria-label={`Bar ${b.measure}: ${b.recall}`}
              className={`min-w-9 text-center text-xs font-semibold rounded-lg px-2 py-1 border ${
                b.recall === 'known' ? 'text-emerald-400 border-emerald-500/50'
                : b.recall === 'shaky' ? 'text-amber-400 border-amber-500/60'
                : 'text-white bg-red-600 border-red-600'}`}
            >
              {b.measure}
            </li>
          ))}
        </ul>
        <p className="text-xs text-[color:var(--neu-fg2)]">Green: known. Amber: a slip. Red: did not come back. Missed notes are red on the score.</p>

        <ScoreCard source={data.source} item={item} marks={{ eventIds, notes: result.notes }} />

        <div className="flex flex-col gap-2 mt-auto">
          <p className="text-xs text-[color:var(--neu-fg2)] text-center">
            {help === 'score' ? 'Played with the score open, so “Hard” at most is suggested.'
              : help === 'first-bar' ? 'Played with the first bar shown, so “Good” at most is suggested.'
              : 'How did it feel? The suggestion is marked.'}
          </p>
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map(({ grade: g, label, color }) => {
              const counts = countsForSchedule(card, g, today)
              const days = daysUntilReview(counts ? scheduleNext(card, g, result.score) : card)
              return (
                <button
                  key={g}
                  onClick={() => grade(g)}
                  aria-label={`${label}${g === suggested ? ', suggested' : ''}`}
                  className={`neu-btn rounded-2xl py-2.5 flex flex-col items-center ${color} ${g === suggested ? 'outline-2 -outline-offset-2 outline-current' : ''}`}
                >
                  <span className="text-sm font-bold">{label}</span>
                  <span className="text-[10px] text-[color:var(--neu-fg2)]">{g === 1 ? 'this session' : days <= 1 ? 'tomorrow' : `${days} days`}</span>
                </button>
              )
            })}
          </div>
          <button onClick={retry} className="py-2 text-xs text-[color:var(--neu-fg2)]">Discard this take and play again</button>
        </div>
      </Frame>
    )
  }

  // ── Cue and playing ────────────────────────────────────────────────────────
  const busy = recorderState === 'starting' || recorderState === 'counting' || recorderState === 'recording' || recorderState === 'analyzing'
  const heardNothing = recorderState === 'done' && detectedNotes.length === 0

  return (
    <Frame {...frame}>
      {help !== 'none' && (
        <ScoreCard
          source={data.source}
          item={help === 'first-bar' ? { ...item, endMeasure: item.startMeasure } : item}
        />
      )}

      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center min-h-48" aria-live="polite">
        {recorderState === 'starting' && <p className="text-sm text-[color:var(--neu-fg2)]">Waiting for the microphone…</p>}
        {recorderState === 'counting' && (
          <>
            <p className="text-7xl font-bold tabular-nums text-[color:var(--neu-fg)]">{countIn}</p>
            <p className="text-sm text-[color:var(--neu-fg2)]">Violin up</p>
          </>
        )}
        {recorderState === 'recording' && (
          <>
            <span className="w-5 h-5 rounded-full bg-red-500 animate-pulse" />
            <p className="text-lg font-bold text-[color:var(--neu-fg)]">Play {bars.toLowerCase()}</p>
            <p className="text-sm text-[color:var(--neu-fg2)]">
              {notesHeard > 0 ? `${notesHeard} notes heard. Stop playing and I’ll check it.` : 'Listening…'}
            </p>
          </>
        )}
        {recorderState === 'analyzing' && <p className="text-sm text-[color:var(--neu-fg2)]">Checking…</p>}
        {!busy && (
          <>
            <p className="text-2xl font-bold text-[color:var(--neu-fg)]">{bars}</p>
            {heardNothing ? (
              <p className="text-sm text-red-400 max-w-xs">I heard no notes. Move closer to the microphone and try again.</p>
            ) : errorMessage ? (
              <p className="text-sm text-red-400 max-w-xs">{errorMessage}</p>
            ) : (
              <p className="text-sm text-[color:var(--neu-fg2)] max-w-xs">
                Hear the opening in your head first. You get a 3-second count-in, and it stops by itself when you do.
              </p>
            )}
          </>
        )}
      </div>

      {busy ? (
        <div className="flex gap-3">
          <button onClick={reset} className="flex-1 neu-btn rounded-2xl py-4 text-sm text-[color:var(--neu-fg2)]">Cancel</button>
          <button
            onClick={stopRecording}
            disabled={recorderState !== 'recording'}
            className="flex-1 neu-btn rounded-2xl py-4 text-sm font-bold text-red-400 disabled:opacity-40"
          >
            Done
          </button>
        </div>
      ) : (
        <>
          <PrimaryButton onClick={() => { void startRecording() }}>Start</PrimaryButton>
          <div className="flex justify-center gap-6 text-xs text-[color:var(--neu-fg2)]">
            {help === 'none' && <button onClick={() => setHelp('first-bar')} className="py-2 underline underline-offset-4">Show the first bar</button>}
            {help !== 'score' && <button onClick={() => setHelp('score')} className="py-2 underline underline-offset-4">Show the score</button>}
          </div>
        </>
      )}
    </Frame>
  )
}

function Frame({ title, subtitle, onExit, children }: {
  title: string
  subtitle: string
  onExit: () => void
  children: React.ReactNode
}) {
  return (
    <div id="memory-session" className="min-h-full flex flex-col px-4 py-6 gap-4 max-w-2xl w-full mx-auto">
      {/* pr: the theme switch floats over the top right corner. */}
      <header className="flex items-center gap-3 pr-28">
        <button onClick={onExit} aria-label="Leave the session" className="neu-btn rounded-full p-2 text-[color:var(--neu-fg2)]">
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-semibold text-[color:var(--neu-fg)] leading-tight">{title}</h1>
          <p className="text-xs text-[color:var(--neu-fg2)]">{subtitle}</p>
        </div>
      </header>
      {children}
    </div>
  )
}

function PrimaryButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="w-full neu-btn rounded-2xl py-4 text-sm font-bold text-emerald-400">
      {children}
    </button>
  )
}

interface Marks {
  /** Rendered ids of each expected note… */
  eventIds: string[][]
  /** …and what became of it. */
  notes: RecallResult['notes']
}

function ScoreCard({ source, item, marks }: {
  source: string
  item: Pick<MemoryItem, 'startMeasure' | 'endMeasure'>
  marks?: Marks
}) {
  const box = useRef<HTMLDivElement>(null)
  // Lines are broken for the width shown, so notes keep a readable size on a
  // phone. As in LilyPond, line length is the paper's, not a render option.
  // `split` crops each system, or the passage would sit on a full page.
  const [paperMm, setPaperMm] = useState(0)
  useLayoutEffect(() => {
    const el = box.current
    if (el) setPaperMm(Math.round(Math.min(190, (el.clientWidth - 24) * MM_PER_PX * PAPER_SCALE)))
  }, [])
  const sized = useMemo(() =>
    `${source}\n\\paper { paper-width = ${paperMm}\\mm left-margin = 0\\mm right-margin = 0\\mm indent = 0\\mm }\n`, [source, paperMm])

  // After every render: lilyjs draws again once its fonts load, or the theme changes.
  const paint = useCallback(() => {
    if (!box.current || !marks) return
    const gone = new Set(marks.eventIds.flatMap((ids, k) => (marks.notes[k] === 'correct' ? [] : ids)))
    for (const el of box.current.querySelectorAll<SVGElement>('[data-lily-event-id]')) {
      el.classList.toggle('giusto-note-gone', gone.has(el.dataset.lilyEventId ?? ''))
    }
  }, [marks])

  return (
    <div ref={box} className="neu-inset rounded-2xl p-3 overflow-hidden">
      {paperMm > 0 && (
        <LilyScore
          source={sized}
          split
          startMeasure={item.startMeasure}
          endMeasure={item.endMeasure}
          onRendered={paint}
          onTimeMap={paint}
        />
      )}
    </div>
  )
}

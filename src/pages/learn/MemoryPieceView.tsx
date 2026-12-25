import { useMemo, useState } from 'react'
import { useMemoryPiece } from '../../hooks/useMemoryPiece'
import { type MemoryPiece } from '../../utils/memoryPieces'
import { barsLabel, isSolid, planPiece, todaySession, type MemoryItem } from '../../utils/memoryPlan'
import { type Grade } from '../../utils/memorySession'
import { daysUntilReview, todayIso, type LearnCard } from '../../utils/spaceRepetition'
import MemorySession from './MemorySession'

interface MemoryPieceViewProps {
  piece: MemoryPiece
  cards: LearnCard[]
  concertPitch: number
  onGrade: (card: LearnCard, grade: Grade, score: number) => void
  onBack: () => void
}

/** Progress through a piece learned by section, and the way into a session. */
export default function MemoryPieceView({ piece, cards, concertPitch, onGrade, onBack }: MemoryPieceViewProps) {
  const { data, failed, retry } = useMemoryPiece(piece)
  const [session, setSession] = useState<MemoryItem[] | null>(null)
  const items = useMemo(() => planPiece(piece), [piece])
  const byId = useMemo(() => new Map(cards.map(c => [c.id, c])), [cards])

  if (session && data) {
    return (
      <MemorySession
        piece={piece}
        data={data}
        items={session}
        cards={cards}
        concertPitch={concertPitch}
        onGrade={onGrade}
        onExit={() => setSession(null)}
      />
    )
  }

  const { due, fresh } = todaySession(items, cards, todayIso())
  const today = [...due, ...fresh]
  const sections = items.filter(i => i.kind === 'section')
  const solid = sections.filter(i => isSolid(byId.get(i.id))).length
  const whole = items.find(i => i.kind === 'whole')
  const started = cards.some(c => c.tuneId === piece.id && c.segment)

  return (
    <div id="memory-piece" className="min-h-full flex flex-col px-4 py-6 gap-5 max-w-2xl w-full mx-auto">
      <header className="flex items-center gap-3 pr-28">
        <button onClick={onBack} aria-label="Back to Learn" className="neu-btn rounded-full p-2 text-[color:var(--neu-fg2)]">
          <BackIcon />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-bold text-[color:var(--neu-fg)] leading-tight">{piece.title}</h1>
          <p className="text-xs text-[color:var(--neu-fg2)]">{piece.composer} · from memory, section by section</p>
        </div>
      </header>

      <div className="neu-surface rounded-2xl px-4 py-4 flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-[color:var(--neu-fg)]">{solid} of {sections.length} sections solid</p>
          <p className="text-xs text-[color:var(--neu-fg2)]">{due.length} due · {fresh.length} new today</p>
        </div>
        <div className="h-2 rounded-full neu-inset overflow-hidden" aria-hidden>
          <div className="h-full bg-emerald-500" style={{ width: `${(100 * solid) / sections.length}%` }} />
        </div>
        {!started && (
          <p className="text-xs text-[color:var(--neu-fg2)] leading-relaxed">
            Study a section, then play it without the score. Giusto listens and shows which bars did not
            come back. When two neighbouring sections are solid, you connect them.
          </p>
        )}
        {failed ? (
          <button onClick={retry} className="neu-btn rounded-2xl py-3 text-sm font-semibold text-red-400">
            The score did not load. Try again
          </button>
        ) : today.length > 0 ? (
          <button
            onClick={() => setSession(today)}
            disabled={!data}
            className="neu-btn rounded-2xl py-3 text-sm font-bold text-emerald-400 disabled:opacity-50"
          >
            {data ? `Start today’s session · ${today.length}` : 'Loading the score…'}
          </button>
        ) : (
          <p className="text-sm text-[color:var(--neu-fg2)]">Done for today. Tap any section below to play it again.</p>
        )}
      </div>

      {piece.parts.map(part => {
        const inPart = items.filter(i => i.kind !== 'whole' && i.startMeasure >= part.startMeasure && i.endMeasure <= part.endMeasure)
        return (
          <section key={part.name} className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-widest uppercase text-[color:var(--neu-fg2)]">
              {part.name} · bars {part.startMeasure}–{part.endMeasure}
            </h2>
            {inPart.map(item => (
              <ItemRow key={item.id} item={item} cards={byId} ready={data !== null} onPress={() => setSession([item])} />
            ))}
          </section>
        )
      })}
      {whole && <ItemRow item={whole} cards={byId} ready={data !== null} onPress={() => setSession([whole])} />}
    </div>
  )
}

function ItemRow({ item, cards, ready, onPress }: {
  item: MemoryItem
  cards: Map<string, LearnCard>
  ready: boolean
  onPress: () => void
}) {
  const card = cards.get(item.id)
  const open = card !== undefined || item.requires.every(id => isSolid(cards.get(id)))
  // A join nobody can play yet is noise; the halves and the whole are goals worth seeing.
  if (!open && item.kind === 'join') return null

  const solid = isSolid(card)
  const days = card ? daysUntilReview(card) : 0
  const status = !open ? 'Locked' : !card ? 'New' : days <= 0 ? 'Due' : days === 1 ? 'Tomorrow' : `In ${days} days`
  const color = !card ? 'text-[color:var(--neu-fg2)]' : days <= 0 ? 'text-amber-400' : solid ? 'text-emerald-400' : 'text-[color:var(--neu-fg2)]'

  return (
    <button
      onClick={onPress}
      disabled={!open || !ready}
      className="neu-surface rounded-2xl px-4 py-3 w-full text-left flex items-center gap-3 disabled:opacity-50"
    >
      <span
        aria-hidden
        className={`shrink-0 w-2.5 h-2.5 rounded-full ${solid ? 'bg-emerald-500' : card ? 'bg-amber-500' : 'border border-[color:var(--neu-fg2)]'}`}
      />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-[color:var(--neu-fg)]">{item.name}</span>
        <span className="block text-xs text-[color:var(--neu-fg2)]">
          {barsLabel(item.startMeasure, item.endMeasure)}
          {!open && item.kind === 'part' && ' · opens when its sections and joins are solid'}
          {!open && item.kind === 'whole' && ' · opens when both halves are solid'}
        </span>
      </span>
      <span className={`shrink-0 text-xs font-medium ${color}`}>{status}</span>
    </button>
  )
}

function BackIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}

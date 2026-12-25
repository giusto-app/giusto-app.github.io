// Which cards a piece is learned through, and in what order they open up.
//
// Sections first; as soon as two neighbours are both solid, the join across
// their seam opens; then each part, then the whole piece. New cards arrive a
// few a day, so starting a 136-bar movement does not put 40 cards in the queue.
import type { MemoryPiece } from './memoryPieces'
import { createCard, getDueCards, type LearnCard } from './spaceRepetition'

export const NEW_CARDS_PER_DAY = 3

export interface MemoryItem {
  /** Also the LearnCard id, so progress survives a rename of the section. */
  id: string
  kind: 'section' | 'join' | 'part' | 'whole'
  startMeasure: number
  endMeasure: number
  name: string
  tip?: string
  /** Items that must be solid before this one opens. */
  requires: string[]
}

export function barsLabel(startMeasure: number, endMeasure: number): string {
  return startMeasure === endMeasure ? `Bar ${startMeasure}` : `Bars ${startMeasure}–${endMeasure}`
}

export function planPiece(piece: MemoryPiece): MemoryItem[] {
  const make = (
    kind: MemoryItem['kind'], startMeasure: number, endMeasure: number,
    name: string, requires: string[], tip?: string,
  ): MemoryItem => ({ id: `${piece.id}#${startMeasure}-${endMeasure}`, kind, startMeasure, endMeasure, name, requires, tip })

  const items: MemoryItem[] = []
  const partItems: MemoryItem[] = []
  for (const part of piece.parts) {
    const inPart = piece.sections.filter(s => s.startMeasure >= part.startMeasure && s.endMeasure <= part.endMeasure)
    const own: MemoryItem[] = []
    let previous: MemoryItem | null = null
    for (const s of inPart) {
      const section = make('section', s.startMeasure, s.endMeasure, s.name, [], s.tip)
      own.push(section)
      if (previous) {
        own.push(make('join', previous.startMeasure, section.endMeasure, 'Connect two sections', [previous.id, section.id]))
      }
      previous = section
    }
    items.push(...own)
    const whole = make('part', part.startMeasure, part.endMeasure, part.name, own.map(i => i.id))
    partItems.push(whole)
    items.push(whole)
  }
  if (partItems.length > 1) {
    items.push(make(
      'whole', piece.parts[0]!.startMeasure, piece.parts[piece.parts.length - 1]!.endMeasure,
      'Whole piece', partItems.map(i => i.id),
    ))
  }
  return items
}

/** Solid = the latest attempt was graded Good or Easy. */
export function isSolid(card: LearnCard | undefined): boolean {
  const last = card?.reviews[card.reviews.length - 1]
  return last !== undefined && last.grade >= 3
}

export interface TodaySession {
  due: MemoryItem[]
  fresh: MemoryItem[]
}

/** What to play today: reviews that are due, then the next few new items. */
export function todaySession(
  items: readonly MemoryItem[],
  cards: readonly LearnCard[],
  today: string,
  newPerDay = NEW_CARDS_PER_DAY,
): TodaySession {
  const byId = new Map(cards.map(c => [c.id, c]))
  const itemById = new Map(items.map(i => [i.id, i]))
  const due = getDueCards(cards.filter(c => itemById.has(c.id)), today).map(c => itemById.get(c.id)!)
  const startedToday = items.filter(i => byId.get(i.id)?.reviews[0]?.date === today).length
  const open = items.filter(i => !byId.has(i.id) && i.requires.every(id => isSolid(byId.get(id))))
  return { due, fresh: open.slice(0, Math.max(0, newPerDay - startedToday)) }
}

/** The stored card for an item, or a new unsaved one. */
export function cardForItem(piece: MemoryPiece, item: MemoryItem, cards: readonly LearnCard[]): LearnCard {
  return cards.find(c => c.id === item.id) ?? {
    ...createCard(piece.id, piece.title, barsLabel(item.startMeasure, item.endMeasure)),
    id: item.id,
    segment: { startMeasure: item.startMeasure, endMeasure: item.endMeasure },
  }
}

import { useCallback, useState } from 'react'
import {
  type LearnCard,
  createCard,
  scheduleNext,
} from '../utils/spaceRepetition'
import { getCards, saveCard, deleteCard } from '../utils/learnStorage'
import { type TuneCatalogEntry } from './useTuneCatalog'

export interface LearnQueueResult {
  allCards: LearnCard[]
  addTune: (tune: TuneCatalogEntry, sectionLabel?: string) => LearnCard
  removeCard: (id: string) => void
  submitGrade: (card: LearnCard, grade: 1 | 2 | 3 | 4, score: number) => void
}

export function useLearnQueue(): LearnQueueResult {
  const [allCards, setAllCards] = useState<LearnCard[]>(() => getCards())

  const addTune = useCallback((tune: TuneCatalogEntry, sectionLabel = 'Full tune'): LearnCard => {
    const card = createCard(tune.tune_folder, tune.title, sectionLabel)
    saveCard(card)
    setAllCards(prev => [card, ...prev])
    return card
  }, [])

  const removeCard = useCallback((id: string) => {
    deleteCard(id)
    setAllCards(prev => prev.filter(c => c.id !== id))
  }, [])

  const submitGrade = useCallback((card: LearnCard, grade: 1 | 2 | 3 | 4, score: number) => {
    const updated = scheduleNext(card, grade, score)
    saveCard(updated)
    setAllCards(prev => prev.some(c => c.id === updated.id)
      ? prev.map(c => c.id === updated.id ? updated : c)
      : [updated, ...prev])
  }, [])

  return { allCards, addTune, removeCard, submitGrade }
}

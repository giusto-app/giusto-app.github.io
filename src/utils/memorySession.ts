// The order of a memorization session: today's cards, with failed ones coming
// back once something else has been played in between.
import type { LearnCard } from './spaceRepetition'

export type Grade = 1 | 2 | 3 | 4

/** Cards played before a failed one returns: recall right after a look proves little. */
export const REQUEUE_AFTER = 2

/** The queue once its first card has been graded. */
export function advance<T>(queue: readonly T[], grade: Grade): T[] {
  const [current, ...rest] = queue
  if (current === undefined || grade !== 1) return rest
  return [...rest.slice(0, REQUEUE_AFTER), current, ...rest.slice(REQUEUE_AFTER)]
}

/**
 * Does this grade move the review date? Extra practice on a card that is not due
 * must not push it further away; forgetting it always counts, though only once
 * a day, or a few retries would bury the record of the first attempt.
 */
export function countsForSchedule(card: LearnCard, grade: Grade, today: string): boolean {
  const last = card.reviews[card.reviews.length - 1]
  if (last === undefined || card.nextReview <= today) return true
  return grade === 1 && !(last.date === today && last.grade === 1)
}

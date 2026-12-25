// When does a take stop by itself? The player's hands are on the violin.
import type { DetectedNote } from './audioAnalysis'

/** Longer than any rest or bow retake inside a section. */
export const SILENCE_TO_STOP_MS = 2500

export interface TakeProgress {
  elapsedMs: number
  /** End of the last playing heard; null before any. */
  lastPlayedMs: number | null
}

/** Only once something was played after the count-in: thinking first is fine. */
export function shouldStop({ elapsedMs, lastPlayedMs }: TakeProgress, countInMs: number): boolean {
  if (lastPlayedMs === null || lastPlayedMs <= countInMs) return false
  return elapsedMs - lastPlayedMs >= SILENCE_TO_STOP_MS
}

/** Tuning a string or finding the place during the count-in is not the take. */
export function afterCountIn(notes: readonly DetectedNote[], countInMs: number): DetectedNote[] {
  return notes.filter(n => n.endMs > countInMs)
}

/** 3, 2, 1, then 0 when playing starts. */
export function countInNumber(elapsedMs: number, countInMs: number): number {
  return Math.max(0, Math.ceil((countInMs - elapsedMs) / 1000))
}

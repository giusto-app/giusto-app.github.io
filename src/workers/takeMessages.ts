import type { DetectedNote } from '../utils/audioAnalysis'

/** Page → note detector worker. `port` delivers the microphone's samples. */
export type ToDetector =
  | { type: 'start'; sampleRate: number; concertPitchHz: number; port: MessagePort }
  | { type: 'finish' }

export type FromDetector =
  | { type: 'progress'; elapsedMs: number; noteCount: number; lastPlayedMs: number | null }
  | { type: 'notes'; notes: DetectedNote[] }

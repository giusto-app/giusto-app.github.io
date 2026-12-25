// Sound in, notes out: runs pitchy over a violin recording and cuts the pitch
// track into notes. It takes sound in pieces of any size, so a worker can keep
// up while the player plays (workers/noteDetector.worker.ts); the result does
// not depend on how the sound was cut up.

import { PitchDetector } from 'pitchy'

export interface DetectedNote {
  midiNote: number
  avgFrequency: number
  avgCents: number     // deviation from nearest equal-temperament semitone (±50¢)
  startMs: number
  endMs: number
}

// Violin practical range: G3 (55) to E6 (88)
const MIDI_MIN = 43 // G3 with some slack
const MIDI_MAX = 92 // E6 with some slack

const NEW_NOTE_SEMITONES = 0.7
/** Shorter than any playable note: a glitch between two notes. */
const MIN_NOTE_MS = 25

function freqToMidi(frequency: number, concertPitchHz: number): number {
  return Math.round(69 + 12 * Math.log2(frequency / concertPitchHz))
}

function freqToCents(frequency: number, midiNote: number, concertPitchHz: number): number {
  const expectedFreq = concertPitchHz * Math.pow(2, (midiNote - 69) / 12)
  return 1200 * Math.log2(frequency / expectedFreq)
}

/** ~23 ms: the longest window that still fits inside a fast note (100 ms and under). */
export const WINDOW_SAMPLES = 1024
export const HOP_SAMPLES = 256

/** RMS under this is room noise. Clarity ignores loudness: mains hum is very clear. */
const NOISE_FLOOR = 0.0015
/** Playing, as opposed to a string ringing on or the room: this share of the loudest so far. */
const PLAYING_SHARE = 0.05

export interface NoteDetectorOptions {
  concertPitchHz?: number
  windowSize?: number
  hopSamples?: number
}

// State machine: SILENCE ↔ NOTE
// SILENCE→NOTE: clarity > 0.85 sustained ≥ 3 frames
// NOTE→SILENCE: clarity < 0.70 for ≥ 7 frames
// NOTE→NOTE: pitch moves > 0.7 semitone from the note so far for ≥ 3 frames —
// under a half step, so scale steps split, but wider than vibrato
export class NoteDetector {
  /** Notes finished so far. */
  readonly notes: DetectedNote[] = []
  /** End of the last frame that was loud enough to be playing; null before any. */
  lastPlayedMs: number | null = null

  private readonly detector: PitchDetector<Float32Array>
  private readonly window: Float32Array
  private readonly msPerFrame: number
  private readonly confirmFrames: number
  private readonly silenceFrames: number
  private readonly pitchShiftFrames: number
  private readonly concertPitchHz: number
  private readonly hop: number

  private filled = 0
  private frameIndex = 0
  private loudest = 0

  private inNote = false
  private pendingClarityCount = 0
  private pendingPitchShiftCount = 0
  private pendingFreqSum = 0
  private silenceCount = 0
  private noteStartMs = 0
  private noteFreqSum = 0
  private noteFreqCount = 0

  constructor(private readonly sampleRate: number, options: NoteDetectorOptions = {}) {
    const { concertPitchHz = 440, windowSize = WINDOW_SAMPLES, hopSamples = HOP_SAMPLES } = options
    this.concertPitchHz = concertPitchHz
    this.hop = hopSamples
    this.detector = PitchDetector.forFloat32Array(windowSize)
    this.window = new Float32Array(windowSize)
    this.msPerFrame = (hopSamples / sampleRate) * 1000
    this.confirmFrames = Math.max(3, Math.round(15 / this.msPerFrame))    // ~15ms to confirm note start
    this.silenceFrames = Math.max(7, Math.round(40 / this.msPerFrame))    // ~40ms silence to end note
    this.pitchShiftFrames = Math.max(3, Math.round(15 / this.msPerFrame)) // ~15ms to confirm pitch change
  }

  /** Sound received so far. */
  get elapsedMs(): number {
    return ((this.frameIndex * this.hop + this.filled) / this.sampleRate) * 1000
  }

  push(samples: Float32Array): void {
    let at = 0
    while (at < samples.length) {
      const n = Math.min(this.window.length - this.filled, samples.length - at)
      this.window.set(samples.subarray(at, at + n), this.filled)
      this.filled += n
      at += n
      if (this.filled < this.window.length) return
      this.frame()
      this.window.copyWithin(0, this.hop)
      this.filled -= this.hop
      this.frameIndex++
    }
  }

  /** The take is over: closes the note still sounding and returns them all. */
  finish(): DetectedNote[] {
    if (this.inNote) {
      this.commitNote(Math.max(0, this.frameIndex - 1) * this.msPerFrame)
      this.inNote = false
    }
    return this.notes
  }

  private frame(): void {
    const timeMs = this.frameIndex * this.msPerFrame
    let sum = 0
    for (let i = 0; i < this.window.length; i++) sum += this.window[i]! * this.window[i]!
    const rms = Math.sqrt(sum / this.window.length)
    if (rms < NOISE_FLOOR) {
      this.step(timeMs, 0, false)
      return
    }
    const [frequency, clarity] = this.detector.findPitch(this.window, this.sampleRate)
    const voiced = clarity > 0.85 && frequency > 55 && frequency < 5000
    if (voiced) this.loudest = Math.max(this.loudest, rms)
    if (voiced && rms >= PLAYING_SHARE * this.loudest) {
      this.lastPlayedMs = timeMs + (this.window.length / this.sampleRate) * 1000
    }
    this.step(timeMs, frequency, voiced)
  }

  private step(timeMs: number, frequency: number, voiced: boolean): void {
    if (!this.inNote) {
      if (!voiced) {
        this.pendingClarityCount = 0
        return
      }
      this.pendingClarityCount++
      if (this.pendingClarityCount < this.confirmFrames) return
      // Back-date the start to when clarity first appeared.
      this.inNote = true
      this.noteStartMs = timeMs - (this.pendingClarityCount - 1) * this.msPerFrame
      this.silenceCount = 0
      this.pendingPitchShiftCount = 0
      this.pendingFreqSum = 0
      this.noteFreqSum = frequency
      this.noteFreqCount = 1
      return
    }

    if (!voiced) {
      this.silenceCount++
      if (this.silenceCount >= this.silenceFrames) {
        this.commitNote(timeMs - (this.silenceCount - 1) * this.msPerFrame)
        this.inNote = false
        this.pendingClarityCount = 0
        this.silenceCount = 0
      }
      return
    }

    this.silenceCount = 0
    const heard = this.noteFreqSum / this.noteFreqCount
    if (Math.abs(12 * Math.log2(frequency / heard)) <= NEW_NOTE_SEMITONES) {
      this.pendingPitchShiftCount = 0
      this.pendingFreqSum = 0
      this.noteFreqSum += frequency
      this.noteFreqCount++
      return
    }
    // Held apart until confirmed, so neither note's average is skewed.
    this.pendingPitchShiftCount++
    this.pendingFreqSum += frequency
    if (this.pendingPitchShiftCount < this.pitchShiftFrames) return
    const startMs = timeMs - (this.pendingPitchShiftCount - 1) * this.msPerFrame
    this.commitNote(startMs)
    this.noteStartMs = startMs
    this.noteFreqSum = this.pendingFreqSum
    this.noteFreqCount = this.pendingPitchShiftCount
    this.pendingPitchShiftCount = 0
    this.pendingFreqSum = 0
  }

  private commitNote(endMs: number): void {
    if (this.noteFreqCount === 0) return
    const avgFrequency = this.noteFreqSum / this.noteFreqCount
    this.noteFreqSum = 0
    this.noteFreqCount = 0
    if (endMs - this.noteStartMs < MIN_NOTE_MS) return
    const midiNote = freqToMidi(avgFrequency, this.concertPitchHz)
    if (midiNote < MIDI_MIN || midiNote > MIDI_MAX) return
    const avgCents = freqToCents(avgFrequency, midiNote, this.concertPitchHz)
    this.notes.push({ midiNote, avgFrequency, avgCents, startMs: this.noteStartMs, endMs })
  }
}

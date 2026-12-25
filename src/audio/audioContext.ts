// Shared AudioContext singleton.
//
// Browsers limit the number of AudioContexts and each context has its own
// clock, so every sound source in the app (drone, metronome, chord drone)
// must share this one — otherwise scheduled events can drift apart.
//
// The context starts suspended until a user gesture; call `resumeAudioContext()`
// from inside a click/tap handler before scheduling anything.
//
// Sound sources connect to `getOutputNode()`, never to `ctx.destination`
// directly: that master bus carries the analyser the audibility monitor taps
// (src/audio/audibility.ts). A source wired straight to `destination` is
// audible but invisible to the "you won't hear this" banner.

import { configureAudioSession } from './audioSession'
import { AWAY_MS, channelRate, needsOwnChannel, shouldRenew } from './outputChannel'

// ~186 ms of history at 44.1 kHz — longer than the monitor's poll interval, so
// consecutive reads overlap and a short metronome click cannot slip between two
// samples and read as silence.
const MONITOR_FFT_SIZE = 8192

let ctx: AudioContext | null = null
let output: GainNode | null = null
let outputAnalyser: AnalyserNode | null = null

const loadedAt = Date.now()
let channelCount = 0
let wasAway = false
let hiddenAt: number | null = null

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now()
    } else {
      if (hiddenAt !== null && Date.now() - hiddenAt >= AWAY_MS) markAway()
      hiddenAt = null
    }
  })
}

/** The page was away or frozen: Safari's output may be dead (see outputChannel.ts). */
export function markAway(): void {
  if (ctx) wasAway = true
}

function createContext(): AudioContext {
  wasAway = false
  if (!needsOwnChannel()) return new AudioContext()
  try {
    return new AudioContext({ sampleRate: channelRate(loadedAt, channelCount++) })
  } catch {
    return new AudioContext()
  }
}

/**
 * Replace the context if Safari may have stopped playing it. Call it from a tap
 * or key press: a new context may only start inside one. `claims` is what is
 * sounding now. Returns true when the context was replaced.
 */
export function renewIfDead(claims: Iterable<string>): boolean {
  if (!ctx || !needsOwnChannel()) return false
  if (!shouldRenew({ wasAway, ageS: ctx.currentTime, claims })) return false
  ctx.close().catch(() => {})
  ctx = null
  getAudioContext()
  return true
}

export function getAudioContext(): AudioContext {
  if (!ctx || ctx.state === 'closed') {
    ctx = createContext()
    output = null
    outputAnalyser = null
    // Opt out of the iOS ringer switch as early as the context exists.
    configureAudioSession()
  }
  return ctx
}

/** The live context, or null when nothing has made sound yet. */
export function peekAudioContext(): AudioContext | null {
  return ctx && ctx.state !== 'closed' ? ctx : null
}

/** Master bus. Every audible node connects here instead of ctx.destination. */
export function getOutputNode(): GainNode {
  const c = getAudioContext()
  if (!output) {
    output = c.createGain()
    outputAnalyser = c.createAnalyser()
    outputAnalyser.fftSize = MONITOR_FFT_SIZE
    output.connect(outputAnalyser)
    outputAnalyser.connect(c.destination)
  }
  return output
}

/**
 * Analyser sitting on the master bus, after every app-side gain and before the
 * device. It sees what Giusto sends the operating system — not what the
 * speaker actually produces, which no browser API exposes.
 */
export function getOutputAnalyser(): AnalyserNode {
  getOutputNode()
  return outputAnalyser as AnalyserNode
}

export async function resumeAudioContext(): Promise<AudioContext> {
  const c = getAudioContext()
  configureAudioSession()
  // Safari parks the context in 'interrupted' after a phone call; resume()
  // is what brings it back, same as from 'suspended'.
  if (c.state !== 'running') {
    await c.resume()
  }
  return c
}

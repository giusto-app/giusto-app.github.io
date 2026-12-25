// Safari's output channel can die for good while everything looks healthy.
//
// WebKit plays all of a page process's contexts through one shared channel per
// sample rate: the page writes into a 2-second ring buffer, a separate process
// reads it. The reader only moves on when it finds the frame it wants, so once
// the page has fallen more than 2 s behind (a frozen or throttled page, or many
// small dropouts) that frame has been overwritten and the reader waits for it
// forever. The context still says 'running', its clock advances, the tab shows
// the speaker icon, and nothing is heard. Suspend/resume, a new AudioContext
// and even a reload can all rejoin the same dead channel (seen in Safari 18.6,
// 2026-12-24).
//
// The page cannot detect it. What it can do is ask for a sample rate nobody has
// used, which always gets a new channel; Safari resamples, so pitch is
// unaffected. Each new channel costs Safari a thread, hence only when the
// current one may have died.

/** Away at least this long and the page may have been frozen or throttled. */
export const AWAY_MS = 5000

/** A visible page whose 100 ms timer skips this long was frozen. */
export const FREEZE_MS = 1500

/** A channel this old may have added up 2 s of dropouts: renew at the next start. */
export const OLD_CHANNEL_S = 300

const BASE_RATE = 48000
const RATES = 900

/** A rate for the n-th channel of a page loaded at `loadedAt`; a reload gets others. */
export function channelRate(loadedAt: number, n: number): number {
  return BASE_RATE + 1 + ((Math.floor(loadedAt / 1000) + n) % RATES)
}

/** Every iOS browser is WebKit too, and reports the same vendor. */
export function needsOwnChannel(): boolean {
  return typeof navigator !== 'undefined' && navigator.vendor === 'Apple Computer, Inc.'
}

export interface ChannelUse {
  /** The page was away or frozen while this channel was open. */
  wasAway: boolean
  ageS: number
  /** What is sounding now (audibility claims). */
  claims: Iterable<string>
}

/**
 * Renewing closes the context under everything that plays. Drones restart
 * themselves on the new one; a practice take cannot, so it is left alone.
 */
export function shouldRenew({ wasAway, ageS, claims }: ChannelUse): boolean {
  const playing = [...claims]
  if (wasAway) return playing.every(id => id.startsWith('drone'))
  return ageS >= OLD_CHANNEL_S && playing.length === 0
}

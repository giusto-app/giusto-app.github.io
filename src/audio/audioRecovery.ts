// Bringing the sound back after a break.
//
// While the page is away (screen locked, laptop asleep, another app holding
// the audio route) the browser may park the AudioContext and not restart it on
// return. The oscillators are still wired up and the UI still says "Playing",
// but nothing sounds until someone calls resume().
//
// There is also a quieter failure, seen mostly in Safari: the context reports
// 'running' while its clock stands still. resume() does nothing for that one;
// a suspend/resume cycle is what restarts the hardware.

export type RecoverableContext = Pick<AudioContext, 'state' | 'currentTime' | 'resume' | 'suspend'>

/** Long enough for a healthy context to advance, even on slow Bluetooth output. */
export const STALL_PROBE_MS = 500

const sleep = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms) })

const probing = new WeakSet<RecoverableContext>()

/**
 * Resume a parked context, then restart it if its clock is stalled. Safe to
 * call repeatedly: resume() is always issued synchronously, so a call from a
 * tap counts as a user gesture, while only one stall probe runs at a time.
 */
export async function recoverContext(ctx: RecoverableContext, wait = sleep): Promise<void> {
  if (ctx.state === 'closed') return
  // Not awaited: the promise can stay pending until the next user gesture.
  if (ctx.state !== 'running') ctx.resume().catch(() => {})

  if (probing.has(ctx)) return
  probing.add(ctx)
  try {
    const before = ctx.currentTime
    await wait(STALL_PROBE_MS)
    if (ctx.state !== 'running' || ctx.currentTime !== before) return
    // Bounded: suspend() on a wedged context may never settle.
    await Promise.race([ctx.suspend().catch(() => {}), wait(STALL_PROBE_MS)])
    ctx.resume().catch(() => {})
  } finally {
    probing.delete(ctx)
  }
}

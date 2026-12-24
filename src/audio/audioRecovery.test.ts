import { describe, expect, test } from 'bun:test'
import { recoverContext, type RecoverableContext } from './audioRecovery'

function fakeContext(state: string, stalled = false) {
  const calls: string[] = []
  const ctx = {
    state,
    currentTime: 10,
    resume() { calls.push('resume'); ctx.state = 'running'; return Promise.resolve() },
    suspend() { calls.push('suspend'); ctx.state = 'suspended'; return Promise.resolve() },
  }
  const wait = async () => { if (!stalled && ctx.state === 'running') ctx.currentTime += 0.5 }
  return { ctx: ctx as unknown as RecoverableContext, calls, wait }
}

describe('recoverContext', () => {
  for (const state of ['suspended', 'interrupted']) {
    test(`resumes a context left ${state}`, async () => {
      const { ctx, calls, wait } = fakeContext(state)
      await recoverContext(ctx, wait)
      expect(calls).toEqual(['resume'])
    })
  }

  test('leaves healthy playback alone', async () => {
    const { ctx, calls, wait } = fakeContext('running')
    await recoverContext(ctx, wait)
    expect(calls).toEqual([])
  })

  test('restarts a context that claims to run while its clock stands still', async () => {
    const { ctx, calls, wait } = fakeContext('running', true)
    await recoverContext(ctx, wait)
    expect(calls).toEqual(['suspend', 'resume'])
  })

  test('a tap during a pending probe still resumes', async () => {
    const { ctx, calls, wait } = fakeContext('suspended')
    ctx.resume = () => { calls.push('resume'); return new Promise<void>(() => {}) }
    const first = recoverContext(ctx, wait)
    const second = recoverContext(ctx, wait)
    expect(calls).toEqual(['resume', 'resume'])
    await Promise.all([first, second])
  })

  test('never touches a closed context', async () => {
    const { ctx, calls, wait } = fakeContext('closed')
    await recoverContext(ctx, wait)
    expect(calls).toEqual([])
  })
})

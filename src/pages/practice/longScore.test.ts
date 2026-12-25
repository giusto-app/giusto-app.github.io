import { describe, expect, it } from 'bun:test'
import { LONG_SCORE_BARS, splitsSystems, viewBoxAspectRatio, scoreMaxWidth } from './longScore'

describe('longScore', () => {
  it('splits only scores longer than the threshold', () => {
    expect(splitsSystems(8)).toBe(false)
    expect(splitsSystems(LONG_SCORE_BARS)).toBe(false)
    expect(splitsSystems(LONG_SCORE_BARS + 1)).toBe(true)
  })

  it('reads a system wrapper\'s aspect ratio from its viewBox', () => {
    expect(viewBoxAspectRatio('0 120.5 720 86')).toBe('720 / 86')
    expect(viewBoxAspectRatio('0,0,720,86')).toBe('720 / 86')
    expect(viewBoxAspectRatio('0 0 720 0')).toBeNull()
    expect(viewBoxAspectRatio(null)).toBeNull()
  })
})

describe('scoreMaxWidth', () => {
  it('leaves an A4 score the full column (978 px at its widest)', () => {
    expect(parseInt(scoreMaxWidth('0 0 721.01 362.19')!)).toBeGreaterThanOrEqual(978)
  })
  it('holds A6 paper to about half of it', () => {
    expect(scoreMaxWidth('0 0 358.52 609.18')).toBe('488px')
  })
  it('sets nothing without a usable viewBox', () => {
    expect(scoreMaxWidth(null)).toBeNull()
    expect(scoreMaxWidth('0 0 0 10')).toBeNull()
  })
})

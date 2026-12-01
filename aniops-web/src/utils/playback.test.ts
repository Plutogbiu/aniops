import { describe, expect, it } from 'vitest'
import { formatTime, isProgress, matchesBlockedWord, normalizeProgress } from './playback'
import { getPlayback, getRecommendations } from '../api/playback'

describe('playback boundaries', () => {
  it('rejects invalid media values and clamps seek positions', () => {
    expect(normalizeProgress('1', 'v1', 3, Infinity)).toBeUndefined()
    expect(normalizeProgress('1', 'v1', NaN, 24)).toBeUndefined()
    expect(normalizeProgress('1', 'v1', 3, 0)).toBeUndefined()
    expect(normalizeProgress('1', 'v1', -5, 24)?.position).toBe(0)
    expect(normalizeProgress('1', 'v1', 99, 24)).toMatchObject({ position: 24, completed: true })
  })
  it('marks the last ten seconds completed while short clips require ended', () => {
    expect(normalizeProgress('1', 'v1', 13, 24)?.completed).toBe(false)
    expect(normalizeProgress('1', 'v1', 14, 24)?.completed).toBe(true)
    expect(normalizeProgress('1', 'v1', 8, 9)?.completed).toBe(false)
    expect(normalizeProgress('1', 'v1', 9, 9, true)?.completed).toBe(true)
  })
  it('discards corrupted history values', () => {
    const valid = normalizeProgress('1', 'v1', 5, 24)!
    expect(isProgress(valid)).toBe(true)
    for (const value of [
      null,
      [],
      {},
      { ...valid, position: 99 },
      { ...valid, duration: -1 },
      { ...valid, updatedAt: 'yesterday' },
    ])
      expect(isProgress(value)).toBe(false)
  })
  it('formats time safely and matches blocked words without interpreting HTML', () => {
    expect(formatTime(Infinity)).toBe('00:00')
    expect(formatTime(125.8)).toBe('02:05')
    expect(matchesBlockedWord('Hello 世界', ['HELLO'])).toBe(true)
    expect(matchesBlockedWord('Hello 世界', ['世界'])).toBe(true)
    expect(matchesBlockedWord('hello', ['', '  '])).toBe(false)
  })
  it('navigates across chapters but never across unrelated titles', () => {
    expect(getPlayback('1-1-1')?.previous).toBeUndefined()
    expect(getPlayback('1-1-3')?.next?.id).toBe('1-2-1')
    expect(getPlayback('1-2-1')?.next).toBeUndefined()
    expect(getPlayback('unknown')).toBeUndefined()
    expect(getRecommendations('1')).toHaveLength(6)
    expect(getRecommendations('1').some((item) => item.id === '1')).toBe(false)
  })
})

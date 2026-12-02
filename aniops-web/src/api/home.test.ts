import { describe, expect, it } from 'vitest'
import { getContinueWatching, getHomeContent } from './home'
import type { WatchProgress } from '../types/playback'

function record(episodeId: string, updatedAt: number, overrides: Partial<WatchProgress> = {}): WatchProgress {
  return {
    episodeId,
    updatedAt,
    resourceVersion: 'local-demo-v1',
    position: 8,
    duration: 24,
    completed: false,
    ...overrides,
  }
}

describe('homepage content and resume selection', () => {
  it('preserves configured recommendations and limits sorted sections', async () => {
    const content = await getHomeContent()
    expect(content.featured.map((item) => item.id)).toEqual(['12', '1', '8'])
    expect(content.latest).toHaveLength(6)
    expect(content.popular).toHaveLength(6)
    expect(content.latest.every((item, i) => !i || item.updatedAt <= content.latest[i - 1]!.updatedAt)).toBe(
      true,
    )
    expect(
      content.popular.every((item, i) => !i || item.weeklyViews <= content.popular[i - 1]!.weeklyViews),
    ).toBe(true)
  })

  it('cancels homepage requests when the page is left', async () => {
    const controller = new AbortController()
    const request = getHomeContent(controller.signal)
    controller.abort()
    await expect(request).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('keeps only the most recent episode per title and does not reorder stored history', () => {
    const records = [record('1-1-1', 1), record('12-1-1', 3), record('1-1-2', 4)]
    expect(getContinueWatching(records).map((item) => item.episode.id)).toEqual(['1-1-2', '12-1-1'])
    expect(records.map((item) => item.updatedAt)).toEqual([1, 3, 4])
  })

  it('does not bring back an old unfinished episode after the latest one is completed', () => {
    const records = [record('1-1-1', 1), record('1-1-2', 2, { completed: true, position: 24 })]
    expect(getContinueWatching(records)).toEqual([])
  })

  it('omits unavailable media, changed resources and positions without a resume prompt', () => {
    expect(getContinueWatching([record('missing', 1)])).toEqual([])
    expect(getContinueWatching([record('1-1-1', 1, { resourceVersion: 'old' })])).toEqual([])
    expect(getContinueWatching([record('1-1-1', 1, { position: 1 })])).toEqual([])
    expect(getContinueWatching([])).toEqual([])
  })
})

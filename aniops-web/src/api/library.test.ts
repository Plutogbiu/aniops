import { describe, expect, it } from 'vitest'
import { animeFixtures } from '../mock/anime'
import { filterLibrary, getAnimeList, readQuery, writeQuery } from './library'
import type { Anime } from '../types/anime'

describe('library queries', () => {
  it('combines case-insensitive alias search with multiple filters', () => {
    const query = readQuery({ q: '  blood  ', year: '2000', tag: '恐怖', format: '剧场版' })
    expect(filterLibrary(animeFixtures, query).results.map(item => item.id)).toEqual(['2'])
    expect(filterLibrary(animeFixtures, { ...query, tag: '校园' }).count).toBe(0)
  })
  it('normalizes unknown values and unsafe page numbers', () => {
    const query = readQuery({ q: ['ONE OUTS', 'ignore'], sort: 'bad', tag: '<script>', page: 'Infinity', quarter: '6' })
    expect(query).toMatchObject({ q: 'ONE OUTS', sort: 'latest', tag: '', page: 1, quarter: '' })
    expect(readQuery({ page: '-3' }).page).toBe(1)
    expect(readQuery({ q: 'x'.repeat(200) }).q).toHaveLength(100)
  })
  it('round-trips URL state without serializing default filters', () => {
    const query = readQuery({ year: '2026', sort: 'rating', page: '2' })
    expect(readQuery(writeQuery(query))).toEqual(query)
    expect(writeQuery(readQuery({}))).toEqual({})
  })
  it('handles unrated items and tie breakers without multiplying rows', () => {
    const base = animeFixtures[0]!
    const items: Anime[] = [
      { ...base, id: '1', score: null, weeklyViews: 99 },
      { ...base, id: '2', score: 9, ratingCount: 3, weeklyViews: 10 },
      { ...base, id: '3', score: 9, ratingCount: 4, weeklyViews: 10 },
      { ...base, id: '4', score: 9, ratingCount: 4, weeklyViews: 20 },
    ]
    expect(filterLibrary(items, readQuery({ sort: 'rating' })).results.map(item => item.id)).toEqual(['4', '3', '2', '1'])
    expect(filterLibrary(items, readQuery({ sort: 'popular' })).results[0]!.id).toBe('1')
  })
  it('clamps page bounds and keeps unknown years separate from zero', () => {
    const result = filterLibrary(animeFixtures, readQuery({ page: '999' }))
    expect(result.page).toBe(2)
    expect(result.results).toHaveLength(1)
    expect(filterLibrary(animeFixtures, readQuery({ year: 'unknown' })).results.map(item => item.year)).toEqual([null])
    const empty = filterLibrary(animeFixtures, readQuery({ q: 'nothing matches', page: '9' }))
    expect(empty).toMatchObject({ results: [], page: 1, totalPages: 1, count: 0 })
  })
  it('cancels obsolete async requests', async () => {
    const abort = new AbortController()
    const request = getAnimeList(readQuery({}), abort.signal)
    abort.abort()
    await expect(request).rejects.toMatchObject({ name: 'AbortError' })
  })
})

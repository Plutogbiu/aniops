import { animeFixtures } from '../mock/anime'
import type { Anime, LibraryQuery, LibraryResult } from '../types/anime'

export const PAGE_SIZE = 24
export const tagOptions = ['喜剧', '爱情', '恐怖', '动作', '科幻', '剧情', '战争', '奇幻', '冒险', '悬疑', '校园', '后宫', '热血', '运动', '职场', '百合', '乙女', '机甲', '日常', '魔法少女', '异世界', '爱抖露', '音乐', '萌']
export const formatOptions = ['TV番', '泡面番', 'OVA', 'ONA', '剧场版', '特别篇']
export const sourceOptions = ['小说改', '漫画改', '游戏改', '原创', '其他／未知']
export const yearOptions = [...new Set(animeFixtures.map(item => item.year).filter((year): year is number => year !== null))].sort((a, b) => b - a).map(String)

export function readQuery(input: Record<string, unknown>): LibraryQuery {
  const first = (key: string) => {
    const value = Array.isArray(input[key]) ? input[key][0] : input[key]
    return typeof value === 'string' ? value : ''
  }
  const allowed = (key: string, values: string[]) => values.includes(first(key)) ? first(key) : ''
  const page = Number(first('page'))
  return {
    q: first('q').trim().slice(0, 100),
    year: allowed('year', [...yearOptions, 'unknown']),
    quarter: allowed('quarter', ['1', '4', '7', '10']),
    tag: allowed('tag', tagOptions), format: allowed('format', formatOptions), source: allowed('source', sourceOptions),
    sort: first('sort') === 'popular' || first('sort') === 'rating' ? first('sort') as LibraryQuery['sort'] : 'latest',
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 10000) : 1,
  }
}

export function writeQuery(query: LibraryQuery): Record<string, string> {
  return Object.fromEntries(Object.entries(query).filter(([key, value]) => value !== '' && !(key === 'sort' && value === 'latest') && !(key === 'page' && value === 1)).map(([key, value]) => [key, String(value)]))
}

export function filterLibrary(items: Anime[], query: LibraryQuery): LibraryResult {
  const keyword = query.q.toLocaleLowerCase()
  const matched = items.filter(item =>
    (!keyword || [item.title, ...item.aliases].some(title => title.toLocaleLowerCase().includes(keyword))) &&
    (!query.year || (query.year === 'unknown' ? item.year === null : item.year === Number(query.year))) &&
    (!query.quarter || item.quarter === query.quarter) && (!query.tag || item.tags.includes(query.tag)) &&
    (!query.format || item.format === query.format) && (!query.source || item.source === query.source),
  )
  const latest = (a: Anime, b: Anime) => b.updatedAt.localeCompare(a.updatedAt)
  const rating = (a: Anime, b: Anime) => (b.score ?? -1) - (a.score ?? -1) || b.ratingCount - a.ratingCount
  matched.sort((a, b) => {
    if (query.sort === 'popular') return b.weeklyViews - a.weeklyViews || rating(a, b) || latest(a, b) || Number(a.id) - Number(b.id)
    if (query.sort === 'rating') return rating(a, b) || b.weeklyViews - a.weeklyViews || Number(a.id) - Number(b.id)
    return latest(a, b) || Number(b.id) - Number(a.id)
  })
  const totalPages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE))
  const page = Math.min(query.page, totalPages)
  return { results: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), count: matched.length, page, pageSize: PAGE_SIZE, totalPages }
}

function delay(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new DOMException('Aborted', 'AbortError')); return }
    const onAbort = () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')) }
    const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve() }, 120)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

// Keep mock data behind this boundary so views do not change when HTTP is connected.
export async function getAnimeList(query: LibraryQuery, signal?: AbortSignal): Promise<LibraryResult> {
  await delay(signal)
  return filterLibrary(animeFixtures, query)
}

export async function getAnime(id: string): Promise<Anime | undefined> {
  return animeFixtures.find(item => item.id === id)
}

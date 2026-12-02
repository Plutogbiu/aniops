import { featuredAnimeIds } from '../mock/home'
import type { Anime } from '../types/anime'
import type { WatchProgress } from '../types/playback'
import { getAnime, getAnimeList, readQuery } from './library'
import { getPlayback } from './playback'

export interface HomeContent {
  featured: Anime[]
  latest: Anime[]
  popular: Anime[]
}

export async function getHomeContent(signal?: AbortSignal): Promise<HomeContent> {
  const [featured, latest, popular] = await Promise.all([
    Promise.all([...new Set(featuredAnimeIds)].slice(0, 12).map((id) => getAnime(id))),
    getAnimeList(readQuery({ sort: 'latest' }), signal),
    getAnimeList(readQuery({ sort: 'popular' }), signal),
  ])
  return {
    featured: featured.filter((item): item is Anime => Boolean(item)),
    latest: latest.results.slice(0, 6),
    popular: popular.results.slice(0, 6),
  }
}

export function getContinueWatching(progress: readonly WatchProgress[]) {
  const seen = new Set<string>()
  const rows = []
  for (const item of [...progress].sort((a, b) => b.updatedAt - a.updatedAt)) {
    const data = getPlayback(item.episodeId)
    if (!data || seen.has(data.anime.id)) continue
    // A finished latest episode should not resurrect an older unfinished one.
    seen.add(data.anime.id)
    if (item.completed || item.position <= 1 || item.resourceVersion !== data.episode.resourceVersion)
      continue
    rows.push({ progress: item, anime: data.anime, episode: data.episode })
    if (rows.length === 3) break
  }
  return rows
}

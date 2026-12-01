import { animeFixtures } from '../mock/anime'
import type { Episode } from '../types/playback'

// Each selection deliberately reuses the original 24-second technical demo clip.
// These are not the actual episodes of the listed anime.
export const demoEpisodes: Episode[] = [
  ...[1, 2, 3].map((number) => ({ animeId: '1', season: 1, number })),
  { animeId: '1', season: 2, number: 1 },
  { animeId: '12', season: 1, number: 1 },
].map((item) => ({
  ...item,
  id: `${item.animeId}-${item.season}-${item.number}`,
  title: `第${String(item.number).padStart(2, '0')}集 · 播放演示`,
  src: '/videos/aniops-demo.webm',
  poster: '/videos/aniops-demo.webp',
  resourceVersion: 'local-demo-v1',
}))

export function getEpisodes(animeId: string): Episode[] {
  return demoEpisodes.filter((item) => item.animeId === animeId)
}

export function getPlayback(episodeId: string) {
  const episode = demoEpisodes.find((item) => item.id === episodeId)
  const anime = episode && animeFixtures.find((item) => item.id === episode.animeId)
  if (!episode || !anime) return undefined
  const episodes = getEpisodes(anime.id)
  const index = episodes.findIndex((item) => item.id === episodeId)
  return { episode, anime, episodes, previous: episodes[index - 1], next: episodes[index + 1] }
}

export function getRecommendations(animeId: string) {
  const current = animeFixtures.find((item) => item.id === animeId)
  if (!current) return []
  const overlap = (tags: string[]) => tags.filter((tag) => current.tags.includes(tag)).length
  return animeFixtures
    .filter((item) => item.id !== animeId)
    .sort(
      (a, b) =>
        overlap(b.tags) - overlap(a.tags) || b.weeklyViews - a.weeklyViews || Number(a.id) - Number(b.id),
    )
    .slice(0, 6)
}

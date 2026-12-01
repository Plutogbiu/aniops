export interface Episode {
  id: string
  animeId: string
  season: number
  number: number
  title: string
  src: string
  poster: string
  resourceVersion: string
}

export interface WatchProgress {
  episodeId: string
  resourceVersion: string
  position: number
  duration: number
  completed: boolean
  updatedAt: number
}

export interface LocalComment {
  id: string
  text: string
  createdAt: number
}
export interface Danmaku {
  id: string
  text: string
  time: number
  color: string
  position: 'scroll' | 'top' | 'bottom'
}

export interface Anime {
  id: string
  title: string
  aliases: string[]
  cover: string | null
  year: number | null
  quarter: string
  tags: string[]
  format: string
  source: string
  score: number | null
  ratingCount: number
  weeklyViews: number
  updatedAt: string
  statusText: string
  description: string
}

export type SortOrder = 'latest' | 'popular' | 'rating'
export interface LibraryQuery {
  q: string
  year: string
  quarter: string
  tag: string
  format: string
  source: string
  sort: SortOrder
  page: number
}
export interface LibraryResult {
  results: Anime[]
  count: number
  page: number
  pageSize: number
  totalPages: number
}

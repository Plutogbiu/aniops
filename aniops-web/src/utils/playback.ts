import type { WatchProgress } from '../types/playback'

export function formatTime(value: number): string {
  const seconds = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function normalizeProgress(
  episodeId: string,
  version: string,
  position: number,
  duration: number,
  ended = false,
): WatchProgress | undefined {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position)) return undefined
  const safePosition = Math.max(0, Math.min(position, duration))
  return {
    episodeId,
    resourceVersion: version,
    position: safePosition,
    duration,
    completed: ended || (duration >= 20 && duration - safePosition <= 10),
    updatedAt: Date.now(),
  }
}

export function isProgress(value: unknown): value is WatchProgress {
  if (!value || typeof value !== 'object') return false
  const item = value as WatchProgress
  return (
    typeof item.episodeId === 'string' &&
    typeof item.resourceVersion === 'string' &&
    Number.isFinite(item.position) &&
    Number.isFinite(item.duration) &&
    item.duration > 0 &&
    item.position >= 0 &&
    item.position <= item.duration &&
    typeof item.completed === 'boolean' &&
    Number.isFinite(item.updatedAt)
  )
}

export function matchesBlockedWord(text: string, words: string[]) {
  const normalized = text.toLocaleLowerCase()
  return words.some((word) => word.trim() && normalized.includes(word.toLocaleLowerCase()))
}

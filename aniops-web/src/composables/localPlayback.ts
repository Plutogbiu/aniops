import { readonly, ref } from 'vue'
import type { WatchProgress, LocalComment, Danmaku } from '../types/playback'
import { isProgress, normalizeProgress } from '../utils/playback'

const prefix = 'aniops:playback:v1:'
export const storageWarning = ref('')
function read<T>(key: string, guard: (value: unknown) => value is T): T[] {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(prefix + key) ?? '[]')
    return Array.isArray(items) ? items.filter(guard) : []
  } catch {
    return []
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value))
    storageWarning.value = ''
  } catch {
    storageWarning.value = '浏览器存储不可用，本次记录仅在当前页面有效。'
  }
}
const progress = ref<WatchProgress[]>(
  read('history', isProgress)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 50),
)
export function useHistory() {
  return {
    progress: readonly(progress),
    save(episodeId: string, version: string, position: number, duration: number, ended = false) {
      const item = normalizeProgress(episodeId, version, position, duration, ended)
      if (!item) return
      progress.value = [item, ...progress.value.filter((old) => old.episodeId !== episodeId)].slice(0, 50)
      write('history', progress.value)
    },
    remove(id: string) {
      progress.value = progress.value.filter((item) => item.episodeId !== id)
      write('history', progress.value)
    },
    clear() {
      progress.value = []
      write('history', [])
    },
  }
}

export const danmakuColors = ['#ffffff', '#ffe066', '#ff7373', '#ff91b0', '#83c7ff', '#83e4ad']
export const danmakuPositions = ['scroll', 'top', 'bottom'] as const
export function readComments(episodeId: string) {
  return read<LocalComment>(`comments:${episodeId}`, (value): value is LocalComment => {
    if (!value || typeof value !== 'object') return false
    const item = value as LocalComment
    return (
      typeof item.id === 'string' &&
      typeof item.text === 'string' &&
      item.text.length <= 500 &&
      Number.isFinite(item.createdAt)
    )
  }).slice(0, 100)
}
export function writeComments(episodeId: string, items: LocalComment[]) {
  write(`comments:${episodeId}`, items.slice(0, 100))
}
export function readDanmaku(episodeId: string) {
  return read<Danmaku>(`danmaku:${episodeId}`, (value): value is Danmaku => {
    if (!value || typeof value !== 'object') return false
    const item = value as Danmaku
    return (
      typeof item.id === 'string' &&
      typeof item.text === 'string' &&
      item.text.length <= 100 &&
      Number.isFinite(item.time) &&
      item.time >= 0 &&
      danmakuColors.includes(item.color) &&
      danmakuPositions.includes(item.position)
    )
  }).slice(0, 500)
}
export function writeDanmaku(episodeId: string, items: Danmaku[]) {
  write(`danmaku:${episodeId}`, items.slice(0, 500))
}
export function readBlockedWords() {
  return read<string>(
    'blocked',
    (value): value is string => typeof value === 'string' && value.length > 0 && value.length <= 20,
  ).slice(0, 50)
}
export function writeBlockedWords(words: string[]) {
  write('blocked', words.slice(0, 50))
}

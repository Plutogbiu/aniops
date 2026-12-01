import { ref, watch } from 'vue'

export function readPreference(key: string, fallback: string): string {
  try { return localStorage.getItem(`aniops:${key}:v1`) ?? fallback } catch { return fallback }
}
export function savePreference(key: string, value: string): void {
  try { localStorage.setItem(`aniops:${key}:v1`, value) } catch { /* Storage may be unavailable in private browsers. */ }
}

const theme = ref(readPreference('theme', 'dark') === 'light' ? 'light' : 'dark')
watch(theme, value => {
  document.documentElement.dataset.theme = value
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', value === 'dark' ? '#141414' : '#f5f6f8')
  savePreference('theme', value)
}, { immediate: true })

export function useTheme() {
  return { theme, toggleTheme: () => { theme.value = theme.value === 'dark' ? 'light' : 'dark' } }
}

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bookmark, CalendarDays, ChartNoAxesColumnIncreasing, Clock3, Heart, House, Maximize, Menu, Moon, Play, Search, Sun, UserRound, X } from '@lucide/vue'
import { useTheme } from '../composables/preferences'
const route = useRoute()
const router = useRouter()
const { theme, toggleTheme } = useTheme()
const search = ref('')
const mobileOpen = ref(false)
const notice = ref('')
const fullscreen = ref(false)
const canFullscreen = computed(() => typeof document !== 'undefined' && document.fullscreenEnabled)
const links = [
  { label: '首页', icon: House, path: '/' }, { label: '番剧', icon: Play, path: '/anime' },
  { label: '时间表', icon: CalendarDays, path: '/schedule' }, { label: '排行榜', icon: ChartNoAxesColumnIncreasing, path: '/rankings' },
  { label: '追番', icon: Heart, path: '/following' }, { label: '收藏', icon: Bookmark, path: '/favorites' },
]
function isNavActive(path: string) {
  return path === '/' ? route.path === '/' : path === '/anime' && (route.path.startsWith('/anime') || route.path.startsWith('/watch/'))
}
watch(() => route.query.q, q => { search.value = typeof q === 'string' ? q : '' }, { immediate: true })
watch(() => route.fullPath, () => { mobileOpen.value = false })
function submitSearch() {
  const query = { ...route.query, q: search.value.trim().slice(0, 100) || undefined, page: undefined }
  void router.push({ path: '/anime', query })
  mobileOpen.value = false
}
async function toggleFullscreen() {
  notice.value = ''
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { notice.value = '当前浏览器暂时无法进入全屏。' }
}
function syncFullscreen() { fullscreen.value = Boolean(document.fullscreenElement) }
function escapeMenu(event: KeyboardEvent) { if (event.key === 'Escape') mobileOpen.value = false }
onMounted(() => { document.addEventListener('fullscreenchange', syncFullscreen); document.addEventListener('keydown', escapeMenu) })
onBeforeUnmount(() => { document.removeEventListener('fullscreenchange', syncFullscreen); document.removeEventListener('keydown', escapeMenu) })
</script>

<template>
  <header class="site-header">
    <div class="header-inner page-container">
      <RouterLink to="/" class="brand" aria-label="AniOps 首页">
        <span class="brand-mark"><Play :size="18" fill="currentColor" :stroke-width="0" /></span>
        <span>AniOps<span class="accent-dot">.</span><small>JUST ONE MORE EPISODE</small></span>
      </RouterLink>
      <nav class="desktop-nav" aria-label="主导航">
        <template v-for="item in links" :key="item.label">
          <RouterLink v-if="item.path === '/' || item.path === '/anime'" :to="item.path" class="nav-item" :class="{ active: isNavActive(item.path) }" :aria-current="isNavActive(item.path) ? 'page' : undefined"><component :is="item.icon" :size="18" />{{ item.label }}</RouterLink>
          <span v-else class="nav-pending" :title="`${item.label}页面尚未开放`"><button class="nav-item" disabled><component :is="item.icon" :size="18" />{{ item.label }}</button></span>
        </template>
      </nav>
      <form class="header-search" role="search" @submit.prevent="submitSearch">
        <input v-model="search" aria-label="搜索番剧" placeholder="搜索番剧，发现新的心动" maxlength="100" type="search" />
        <button type="submit" class="icon-button" aria-label="提交搜索"><Search :size="21" /></button>
      </form>
      <div class="header-actions">
        <RouterLink to="/history" class="icon-button" aria-label="观看历史" title="观看历史"><Clock3 :size="19" /></RouterLink>
        <button class="icon-button fullscreen-button" :disabled="!canFullscreen" :title="canFullscreen ? (fullscreen ? '退出全屏' : '页面全屏') : '当前浏览器不支持全屏'" :aria-label="fullscreen ? '退出全屏' : '页面全屏'" @click="toggleFullscreen"><Maximize :size="19" /></button>
        <button class="icon-button" :aria-label="theme === 'dark' ? '切换浅色主题' : '切换深色主题'" :title="theme === 'dark' ? '切换浅色主题' : '切换深色主题'" @click="toggleTheme"><Moon v-if="theme === 'dark'" :size="20" /><Sun v-else :size="20" /></button>
        <span class="login-pending" title="账号功能尚未开放"><button class="login-button" disabled><UserRound :size="18" />登录</button></span>
        <button class="icon-button mobile-menu-toggle" aria-label="导航菜单" :aria-expanded="mobileOpen" aria-controls="mobile-nav" @click="mobileOpen = !mobileOpen"><X v-if="mobileOpen" :size="22" /><Menu v-else :size="22" /></button>
      </div>
    </div>
    <nav v-if="mobileOpen" id="mobile-nav" class="mobile-nav page-container" aria-label="移动导航">
      <template v-for="item in links" :key="item.path">
        <RouterLink v-if="item.path === '/' || item.path === '/anime'" class="nav-item" :class="{ active: isNavActive(item.path) }" :aria-current="isNavActive(item.path) ? 'page' : undefined" :to="item.path" @click="mobileOpen = false"><component :is="item.icon" :size="18" />{{ item.label }}</RouterLink>
        <button v-else class="nav-item" disabled><component :is="item.icon" :size="18" />{{ item.label }}<small>待开放</small></button>
      </template>
      <button class="nav-item" disabled><UserRound :size="18" />登录<small>待开放</small></button>
    </nav>
    <p v-if="notice" class="header-notice page-container" role="status">{{ notice }}</p>
  </header>
</template>

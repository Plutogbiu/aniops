<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, RotateCcw, SearchX, X } from '@lucide/vue'
import AnimeCard from '../components/AnimeCard.vue'
import FilterPanel from '../components/FilterPanel.vue'
import { getAnimeList, readQuery, writeQuery } from '../api/library'
import type { LibraryQuery, LibraryResult } from '../types/anime'
const route = useRoute()
const router = useRouter()
const query = computed(() => readQuery(route.query))
const result = ref<LibraryResult>()
const loading = ref(true)
const error = ref('')
let controller: AbortController | undefined
const selectedFilters = computed(() => {
  const names: Record<string, string> = { year: '年份', quarter: '季度', tag: '类型', format: '版本', source: '原作' }
  return ['year', 'quarter', 'tag', 'format', 'source'].filter(key => query.value[key as keyof LibraryQuery]).map(key => {
    const value = String(query.value[key as keyof LibraryQuery])
    return { key: key as keyof LibraryQuery, text: `${names[key]}：${value === 'unknown' ? '未知' : key === 'quarter' ? `${value}月` : value}` }
  })
})
async function load() {
  controller?.abort()
  const request = new AbortController()
  controller = request
  loading.value = true
  error.value = ''
  try {
    const data = await getAnimeList(query.value, request.signal)
    if (request.signal.aborted) return
    result.value = data
    const normalized = writeQuery({ ...query.value, page: data.page })
    const current = Object.fromEntries(Object.entries(route.query).sort())
    if (JSON.stringify(current) !== JSON.stringify(Object.fromEntries(Object.entries(normalized).sort()))) await router.replace({ path: '/anime', query: normalized })
  } catch (reason) {
    if (!request.signal.aborted) error.value = reason instanceof Error ? '番剧列表加载失败，请重试。' : '暂时无法加载番剧列表。'
  } finally { if (!request.signal.aborted) loading.value = false }
}
watch(() => route.fullPath, load, { immediate: true })
onBeforeUnmount(() => controller?.abort())
function changeFilter(key: keyof LibraryQuery, value: string) { void router.push({ path: '/anime', query: writeQuery({ ...query.value, [key]: value, page: 1 }) }) }
function reset() { void router.push({ path: '/anime' }) }
function changePage(page: number) { void router.push({ path: '/anime', query: writeQuery({ ...query.value, page }) }) }
</script>

<template>
  <section class="library-page" aria-labelledby="library-title">
    <div class="page-heading">
      <div><p class="eyebrow"><span></span>ANIME LIBRARY <b>·</b> 番剧索引</p><h1 id="library-title">{{ query.q ? '搜索结果' : '每一份热爱，都有回响' }}<span class="heading-dot">.</span></h1><p class="page-description">{{ query.q ? `关于「${query.q}」的故事，都在这里。` : '从类型、年份到风格，找到属于你的那一部。' }}</p></div>
      <button class="reset-button" @click="reset"><RotateCcw :size="16" />重置筛选</button>
    </div>
    <FilterPanel :query="query" @change="changeFilter" />
    <div class="list-toolbar">
      <div class="results-summary" aria-live="polite"><span class="section-mark"></span><strong>{{ query.q ? '搜索结果' : '全部番剧' }}</strong><span v-if="!loading && result" class="result-count">{{ result.count }} 部作品</span><span v-else class="result-count">正在寻找好故事…</span></div>
      <span class="sort-caption">{{ query.sort === 'latest' ? '最近更新' : query.sort === 'popular' ? '本周热门' : '评分优先' }}</span>
    </div>
    <div v-if="selectedFilters.length || query.q" class="active-filters" aria-label="已选筛选条件">
      <button v-if="query.q" @click="changeFilter('q', '')">搜索：{{ query.q }}<X :size="13" /></button><button v-for="filter in selectedFilters" :key="filter.key" @click="changeFilter(filter.key, '')">{{ filter.text }}<X :size="13" /></button>
    </div>
    <div v-if="loading" class="anime-grid" aria-label="正在加载番剧" aria-busy="true"><div v-for="index in 12" :key="index" class="skeleton-card"><div class="skeleton-poster"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></div></div>
    <div v-else-if="error" class="empty-state" role="alert"><SearchX :size="38" /><h2>暂时没有连接上</h2><p>{{ error }}</p><button class="primary-button" @click="load">重新加载</button></div>
    <template v-else-if="result && result.count">
      <div class="anime-grid" data-testid="anime-grid"><AnimeCard v-for="(anime, index) in result.results" :key="anime.id" :anime="anime" :eager="index < 6" /></div>
      <nav v-if="result.totalPages > 1" class="pagination" aria-label="番剧分页"><button class="page-arrow" aria-label="上一页" :disabled="result.page === 1" @click="changePage(result.page - 1)"><ArrowLeft :size="18" /></button><button v-for="page in result.totalPages" :key="page" class="page-number" :class="{ selected: page === result.page }" :aria-label="`第${page}页`" :aria-current="page === result.page ? 'page' : undefined" @click="changePage(page)">{{ page }}</button><button class="page-arrow" aria-label="下一页" :disabled="result.page === result.totalPages" @click="changePage(result.page + 1)"><ArrowRight :size="18" /></button><span>共 {{ result.count }} 部</span></nav>
    </template>
    <div v-else class="empty-state"><SearchX :size="38" :stroke-width="1.3" /><h2>还没有找到这部故事</h2><p>试试其他关键词，或减少一些筛选条件。</p><button class="primary-button" @click="reset">重置筛选，重新发现</button></div>
  </section>
</template>

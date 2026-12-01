<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowUpRight, ImageOff } from '@lucide/vue'
import type { Anime } from '../types/anime'
const props = defineProps<{ anime: Anime; eager?: boolean }>()
const route = useRoute()
const imageFailed = ref(false)
watch(() => props.anime.cover, () => { imageFailed.value = false })
</script>

<template>
  <RouterLink :to="{ path: `/anime/${anime.id}`, query: route.query }" class="anime-card" :aria-label="`查看${anime.title}的资料`">
    <div class="poster">
      <img v-if="anime.cover && !imageFailed" :src="anime.cover" :alt="`${anime.title}海报`" :loading="eager ? 'eager' : 'lazy'" decoding="async" width="320" height="480" @error="imageFailed = true" />
      <div v-else class="poster-placeholder"><ImageOff :size="30" :stroke-width="1" /><span>暂无封面</span><small>ANIOPS LIBRARY</small></div>
      <span v-if="anime.score !== null" class="score-badge">{{ anime.score.toFixed(1) }}</span>
      <span class="poster-hover-icon" aria-hidden="true"><ArrowUpRight :size="22" /></span>
      <div class="poster-caption"><span :class="{ 'update-dot': anime.statusText.startsWith('更新') }"></span>{{ anime.statusText }}</div>
    </div>
    <h2 class="card-title" :title="anime.title">{{ anime.title }}</h2>
    <div class="card-meta"><span>{{ anime.year ?? '年份未知' }}</span><span class="meta-divider">·</span><span>{{ anime.format }}</span><span v-if="anime.score === null" class="unrated">暂无评分</span></div>
  </RouterLink>
</template>

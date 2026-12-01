<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Episode } from '../types/playback'
const props = defineProps<{ episodes: Episode[]; activeId?: string }>()
const season = ref(1)
const seasons = computed(() => [...new Set(props.episodes.map((item) => item.season))])
const visible = computed(() => props.episodes.filter((item) => item.season === season.value))
watch(
  () => [props.activeId, props.episodes] as const,
  () => {
    season.value = props.episodes.find((item) => item.id === props.activeId)?.season ?? seasons.value[0] ?? 1
  },
  { immediate: true },
)
</script>
<template>
  <div class="episode-picker">
    <div v-if="seasons.length > 1" class="season-options" role="group" aria-label="选择篇章">
      <button
        v-for="value in seasons"
        :key="value"
        :aria-pressed="value === season"
        :class="{ selected: value === season }"
        @click="season = value"
      >
        篇章 {{ value }}
      </button>
    </div>
    <div class="episode-grid">
      <RouterLink
        v-for="episode in visible"
        :key="episode.id"
        :to="`/watch/${episode.id}`"
        :class="{ current: episode.id === activeId }"
        :aria-current="episode.id === activeId ? 'page' : undefined"
        :aria-label="`播放篇章${episode.season}第${episode.number}集`"
        >{{ String(episode.number).padStart(2, '0') }}</RouterLink
      >
    </div>
    <p v-if="!episodes.length" class="muted">暂无可播放剧集</p>
  </div>
</template>

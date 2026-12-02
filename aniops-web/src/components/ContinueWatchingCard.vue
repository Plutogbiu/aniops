<script setup lang="ts">
import { ref } from 'vue'
import { ImageOff, Play } from '@lucide/vue'
import type { Anime } from '../types/anime'
import type { Episode, WatchProgress } from '../types/playback'
import { formatTime } from '../utils/playback'

defineProps<{ anime: Anime; episode: Episode; progress: WatchProgress }>()
const failed = ref(false)
</script>

<template>
  <RouterLink
    :to="`/watch/${episode.id}`"
    class="continue-card"
    :aria-label="`继续观看${anime.title}，篇章${episode.season}第${episode.number}集`"
  >
    <div class="continue-cover">
      <img
        v-if="anime.cover && !failed"
        :src="anime.cover"
        alt=""
        width="320"
        height="480"
        loading="lazy"
        @error="failed = true"
      />
      <ImageOff v-else :size="24" />
    </div>
    <div class="continue-copy">
      <h3>{{ anime.title }}</h3>
      <p>篇章 {{ episode.season }} · 第{{ String(episode.number).padStart(2, '0') }}集</p>
      <progress
        :value="progress.position"
        :max="progress.duration"
        :aria-label="`${anime.title}已观看进度`"
      ></progress>
      <span
        >看到 {{ formatTime(progress.position) }} <span>/ {{ formatTime(progress.duration) }}</span></span
      >
    </div>
    <span class="continue-play" aria-hidden="true"><Play :size="17" /></span>
  </RouterLink>
</template>

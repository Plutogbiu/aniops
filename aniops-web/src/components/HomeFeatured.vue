<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowUpRight, ImageOff, Star } from '@lucide/vue'
import type { Anime } from '../types/anime'

const props = defineProps<{ items: Anime[] }>()
const main = computed(() => props.items[0])
const failed = ref(new Set<string>())
</script>

<template>
  <div v-if="main" class="home-featured" :class="{ 'single-feature': items.length === 1 }">
    <article class="home-feature-main">
      <div class="home-feature-copy">
        <p class="home-feature-label"><span></span>精选放映</p>
        <h3>{{ main.title }}</h3>
        <p v-if="main.aliases.length" class="home-feature-alias">{{ main.aliases[0] }}</p>
        <div class="home-feature-meta">
          <span v-if="main.score !== null" class="home-feature-score"
            ><Star :size="15" />{{ main.score.toFixed(1) }}</span
          >
          <span>{{ main.year ?? '年份未知' }}</span
          ><span>{{ main.format }}</span>
        </div>
        <p class="home-feature-description">{{ main.description }}</p>
        <div class="home-feature-tags">
          <span v-for="tag in main.tags" :key="tag">{{ tag }}</span>
        </div>
        <RouterLink :to="`/anime/${main.id}`" class="primary-button" :aria-label="`查看${main.title}的资料`"
          >查看详情<ArrowUpRight :size="17"
        /></RouterLink>
      </div>
      <div class="home-feature-art poster">
        <img
          v-if="main.cover && !failed.has(main.id)"
          :src="main.cover"
          :alt="`${main.title}海报`"
          width="320"
          height="480"
          fetchpriority="high"
          @error="failed.add(main.id)"
        />
        <div v-else class="poster-placeholder"><ImageOff :size="30" /><span>暂无封面</span></div>
      </div>
    </article>
    <div v-if="items.length > 1" class="home-feature-side">
      <RouterLink
        v-for="(anime, index) in items.slice(1)"
        :key="anime.id"
        :to="`/anime/${anime.id}`"
        class="home-feature-pick"
        :aria-label="`查看${anime.title}的资料`"
      >
        <div class="home-pick-art poster">
          <img
            v-if="anime.cover && !failed.has(anime.id)"
            :src="anime.cover"
            alt=""
            width="320"
            height="480"
            @error="failed.add(anime.id)"
          />
          <div v-else class="poster-placeholder"><ImageOff :size="22" /><span>暂无封面</span></div>
        </div>
        <div class="home-pick-copy">
          <p class="home-pick-number">精选 / {{ String(index + 2).padStart(2, '0') }}</p>
          <h3>{{ anime.title }}</h3>
          <p class="home-pick-meta">{{ anime.year ?? '年份未知' }} · {{ anime.format }}</p>
          <span class="home-pick-link">走进这个故事<ArrowUpRight :size="15" /></span>
        </div>
      </RouterLink>
    </div>
  </div>
  <p v-else class="home-section-empty">还没有推荐作品，先去番剧索引逛逛吧。</p>
</template>

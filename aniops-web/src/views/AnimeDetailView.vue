<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, ImageOff, Star } from '@lucide/vue'
import { getAnime } from '../api/library'
import { getEpisodes, getRecommendations } from '../api/playback'
import { useHistory } from '../composables/localPlayback'
import EpisodePicker from '../components/EpisodePicker.vue'
import AnimeCard from '../components/AnimeCard.vue'
import type { Anime } from '../types/anime'
const route = useRoute()
const anime = ref<Anime>()
const loading = ref(true)
const failed = ref(false)
const history = useHistory()
const episodes = computed(() => getEpisodes(String(route.params.id)))
const recommended = computed(() => getRecommendations(String(route.params.id)))
const latest = computed(() =>
  history.progress.value.find(
    (item) =>
      !item.completed &&
      episodes.value.some(
        (episode) => episode.id === item.episodeId && episode.resourceVersion === item.resourceVersion,
      ),
  ),
)
const playId = computed(() => latest.value?.episodeId ?? episodes.value[0]?.id)
watch(
  () => route.params.id,
  async (id) => {
    loading.value = true
    const value = await getAnime(String(id))
    if (String(route.params.id) !== String(id)) return
    anime.value = value
    failed.value = false
    loading.value = false
    document.title = `${value?.title ?? '作品未找到'} · AniOps`
  },
  { immediate: true },
)
</script>
<template>
  <section class="detail-page">
    <RouterLink :to="{ path: '/anime', query: route.query }" class="back-link"
      ><ArrowLeft :size="18" />返回番剧索引</RouterLink
    >
    <p v-if="loading" role="status">正在加载作品资料…</p>
    <template v-else-if="anime"
      ><div class="detail-layout">
        <div class="poster detail-poster">
          <img
            v-if="anime.cover && !failed"
            :src="anime.cover"
            :alt="`${anime.title}海报`"
            width="320"
            height="480"
            @error="failed = true"
          />
          <div v-else class="poster-placeholder"><ImageOff :size="32" /><span>暂无封面</span></div>
        </div>
        <div class="detail-copy">
          <p class="eyebrow">ANIME PROFILE · 番剧资料</p>
          <h1>{{ anime.title }}</h1>
          <p class="detail-alias">{{ anime.aliases.join(' / ') }}</p>
          <div class="detail-tags">
            <span>{{ anime.year ?? '年份未知' }}</span
            ><span>{{ anime.format }}</span
            ><span>{{ anime.source }}</span
            ><span v-for="tag in anime.tags" :key="tag">{{ tag }}</span>
          </div>
          <div class="detail-rating">
            <Star :size="21" /><strong>{{ anime.score?.toFixed(1) ?? '暂无评分' }}</strong
            ><span v-if="anime.score !== null">{{ anime.ratingCount }} 人评分</span>
          </div>
          <h2>故事简介</h2>
          <p class="detail-description">{{ anime.description }}</p>
          <div class="availability">
            <span class="section-mark"></span>
            <div>
              <strong>{{ episodes.length ? '本地演示播放已开放' : '暂无可播放剧集' }}</strong>
              <p>
                {{
                  episodes.length
                    ? '使用自制星空片段体验选集、弹幕与续播，并非作品正片。'
                    : '可以先浏览作品资料，稍后再来看看。'
                }}
              </p>
              <RouterLink v-if="playId" :to="`/watch/${playId}`" class="primary-button">{{
                latest ? '继续观看' : '开始播放'
              }}</RouterLink>
            </div>
          </div>
        </div>
      </div>
      <section v-if="episodes.length" class="detail-section">
        <div class="section-heading">
          <h2><span class="section-mark"></span>剧集列表</h2>
          <span>{{ episodes.length }} 集演示</span>
        </div>
        <EpisodePicker :episodes="episodes" />
      </section>
      <section class="detail-section">
        <div class="section-heading">
          <h2><span class="section-mark"></span>更多好故事</h2>
          <RouterLink to="/anime">浏览全部 →</RouterLink>
        </div>
        <div class="detail-recommendations">
          <AnimeCard v-for="item in recommended" :key="item.id" :anime="item" />
        </div>
      </section>
    </template>
    <div v-else class="empty-state">
      <h1>作品未找到</h1>
      <p>这部作品暂时不在番剧库中。</p>
      <RouterLink class="primary-button" to="/anime">返回番剧索引</RouterLink>
    </div>
  </section>
</template>

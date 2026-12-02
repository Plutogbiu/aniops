<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowRight, Clock3, Flame } from '@lucide/vue'
import { getContinueWatching, getHomeContent, type HomeContent } from '../api/home'
import { storageWarning, useHistory } from '../composables/localPlayback'
import AnimeCard from '../components/AnimeCard.vue'
import ContinueWatchingCard from '../components/ContinueWatchingCard.vue'
import HomeFeatured from '../components/HomeFeatured.vue'

const history = useHistory()
const continuing = computed(() => getContinueWatching(history.progress.value))
const content = ref<HomeContent>()
const state = ref<'loading' | 'ready' | 'error'>('loading')
let controller: AbortController | undefined

async function load() {
  controller?.abort()
  const request = new AbortController()
  controller = request
  state.value = 'loading'
  try {
    const result = await getHomeContent(request.signal)
    if (request.signal.aborted) return
    content.value = result
    state.value = 'ready'
  } catch {
    if (!request.signal.aborted) state.value = 'error'
  }
}
onMounted(load)
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <div class="home-page">
    <header class="home-heading">
      <div>
        <p class="eyebrow"><span></span>DISCOVER · 发现好故事</p>
        <h1>让喜欢的故事，陪你一会儿<span class="heading-dot">.</span></h1>
        <p class="page-description">从一部好番开始，把日常留一点给热爱。</p>
      </div>
      <RouterLink to="/anime" class="home-browse-link">浏览全部番剧<ArrowRight :size="17" /></RouterLink>
    </header>

    <p v-if="storageWarning" class="storage-warning" role="alert">{{ storageWarning }}</p>
    <section v-if="continuing.length" class="home-section home-continue" aria-labelledby="continue-heading">
      <div class="home-section-heading">
        <div>
          <h2 id="continue-heading"><Clock3 :size="20" />继续观看</h2>
          <p>上次的故事，还在等你。</p>
        </div>
        <RouterLink to="/history">全部历史<ArrowRight :size="15" /></RouterLink>
      </div>
      <div class="continue-grid">
        <ContinueWatchingCard
          v-for="item in continuing"
          :key="item.episode.id"
          :anime="item.anime"
          :episode="item.episode"
          :progress="item.progress"
        />
      </div>
    </section>

    <div v-if="state === 'loading'" class="home-loading" role="status" aria-label="正在加载首页">
      <div class="home-hero-skeleton skeleton-card" aria-hidden="true"></div>
      <div class="home-card-grid" aria-hidden="true">
        <div v-for="index in 6" :key="index" class="skeleton-card">
          <div class="skeleton-poster"></div>
          <div class="skeleton-line"></div>
        </div>
      </div>
    </div>
    <section v-else-if="state === 'error'" class="empty-state" role="alert">
      <h2>首页暂时没能加载</h2>
      <p>请重试，或前往番剧索引继续浏览。</p>
      <div class="home-error-actions">
        <button class="primary-button" @click="load">重新加载</button
        ><RouterLink to="/anime" class="secondary-button">浏览番剧</RouterLink>
      </div>
    </section>
    <template v-else-if="content">
      <section class="home-section" aria-labelledby="featured-heading">
        <div class="home-section-heading">
          <div>
            <h2 id="featured-heading"><span class="section-mark"></span>精选推荐</h2>
            <p>换一个故事，遇见新的心动。</p>
          </div>
          <RouterLink to="/anime">发现更多<ArrowRight :size="15" /></RouterLink>
        </div>
        <HomeFeatured :items="content.featured" />
      </section>
      <section class="home-section" aria-labelledby="latest-heading">
        <div class="home-section-heading">
          <div>
            <h2 id="latest-heading"><span class="section-mark"></span>最近更新</h2>
            <p>最近更新的作品资料与故事。</p>
          </div>
          <RouterLink to="/anime">查看全部<ArrowRight :size="15" /></RouterLink>
        </div>
        <div v-if="content.latest.length" class="home-card-grid">
          <AnimeCard v-for="anime in content.latest" :key="anime.id" :anime="anime" />
        </div>
        <p v-else class="home-section-empty">暂时没有更新的作品。</p>
      </section>
      <section class="home-section" aria-labelledby="popular-heading">
        <div class="home-section-heading">
          <div>
            <h2 id="popular-heading"><Flame :size="20" />热门番剧</h2>
            <p>按近七日热度排序，发现大家在看的作品。</p>
          </div>
          <RouterLink to="/anime?sort=popular">查看全部<ArrowRight :size="15" /></RouterLink>
        </div>
        <div v-if="content.popular.length" class="home-card-grid">
          <AnimeCard v-for="anime in content.popular" :key="anime.id" :anime="anime" />
        </div>
        <p v-else class="home-section-empty">暂时没有热门作品。</p>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowUpRight, MessageSquare, Trash2, X } from '@lucide/vue'
import { getPlayback, getRecommendations } from '../api/playback'
import {
  readComments,
  writeComments,
  readDanmaku,
  writeDanmaku,
  readBlockedWords,
  writeBlockedWords,
  storageWarning,
} from '../composables/localPlayback'
import type { Danmaku, LocalComment } from '../types/playback'
import VideoPlayer from '../components/VideoPlayer.vue'
import EpisodePicker from '../components/EpisodePicker.vue'
import AnimeCard from '../components/AnimeCard.vue'
const route = useRoute()
const router = useRouter()
const data = computed(() => getPlayback(String(route.params.episodeId)))
const recommended = computed(() => (data.value ? getRecommendations(data.value.anime.id).slice(0, 3) : []))
const tab = ref('video')
const tabs = [
  { id: 'video', label: '视频' },
  { id: 'comments', label: '讨论' },
  { id: 'blocked', label: '屏蔽' },
]
function selectTab(id: string) {
  tab.value = id
  message.value = ''
}
function changeTab(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const index = tabs.findIndex((item) => item.id === tab.value)
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? tabs.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
  tab.value = tabs[next]!.id
  message.value = ''
  document.getElementById(`tab-${tab.value}`)?.focus()
}
const comments = ref<LocalComment[]>([])
const danmaku = ref<Danmaku[]>([])
const commentText = ref('')
const commentPage = ref(1)
const message = ref('')
const blocked = ref(readBlockedWords())
const keyword = ref('')
let lastComment = 0
watch(
  () => data.value?.episode.id,
  (id) => {
    comments.value = id ? readComments(id) : []
    danmaku.value = id ? readDanmaku(id) : []
    commentText.value = ''
    commentPage.value = 1
    message.value = ''
    lastComment = 0
    document.title = data.value
      ? `${data.value.anime.title} · ${data.value.episode.title} · AniOps`
      : '剧集未找到 · AniOps'
  },
  { immediate: true },
)
function addComment() {
  if (!data.value || !commentText.value.trim()) return
  if (Date.now() - lastComment < 5000) {
    message.value = '请稍等5秒后再发表评论。'
    return
  }
  if (comments.value.length >= 100) {
    message.value = '本集已达到100条本地评论上限。'
    return
  }
  comments.value.unshift({
    id: crypto.randomUUID(),
    text: commentText.value.trim().slice(0, 500),
    createdAt: Date.now(),
  })
  writeComments(data.value.episode.id, comments.value)
  commentText.value = ''
  commentPage.value = 1
  lastComment = Date.now()
  message.value = storageWarning.value || '评论已保存在本机。'
}
function removeComment(id: string) {
  comments.value = comments.value.filter((item) => item.id !== id)
  commentPage.value = Math.min(commentPage.value, Math.max(1, Math.ceil(comments.value.length / 20)))
  if (data.value) writeComments(data.value.episode.id, comments.value)
}
function addDanmaku(item: Omit<Danmaku, 'id'>) {
  if (!data.value) return
  danmaku.value.push({ ...item, id: crypto.randomUUID() })
  writeDanmaku(data.value.episode.id, danmaku.value)
}
function addKeyword() {
  const value = keyword.value.trim()
  if (!value) return
  if (blocked.value.length >= 50) {
    message.value = '最多添加50个屏蔽词。'
    return
  }
  if (blocked.value.some((word) => word.toLocaleLowerCase() === value.toLocaleLowerCase())) {
    message.value = '这个关键词已添加。'
    return
  }
  blocked.value.push(value.slice(0, 20))
  writeBlockedWords(blocked.value)
  keyword.value = ''
  message.value = ''
}
function removeKeyword(value: string) {
  blocked.value = blocked.value.filter((word) => word !== value)
  writeBlockedWords(blocked.value)
}
</script>

<template>
  <section v-if="data" class="watch-page">
    <div class="watch-breadcrumb">
      <RouterLink :to="`/anime/${data.anime.id}`"><ArrowLeft :size="16" />{{ data.anime.title }}</RouterLink
      ><span>/</span><span>{{ data.episode.title }}</span
      ><RouterLink to="/history" class="history-shortcut">观看历史</RouterLink>
    </div>
    <p v-if="storageWarning" class="storage-warning" role="alert">{{ storageWarning }}</p>
    <div class="watch-layout">
      <div class="watch-main">
        <VideoPlayer
          :key="data.episode.id"
          :episode="data.episode"
          :title="data.anime.title"
          :previous="data.previous?.id"
          :next="data.next?.id"
          :danmaku="danmaku"
          :blocked="blocked"
          @navigate="(id) => router.push(`/watch/${id}`)"
          @send="addDanmaku"
        />
        <section class="watch-description">
          <div class="source-line"><span>本地演示视频</span><small>约24秒 · 原创无声片段</small></div>
          <h1>
            {{ data.anime.title }}
            <small>篇章 {{ data.episode.season }} / {{ String(data.episode.number).padStart(2, '0') }}</small>
          </h1>
          <p>{{ data.anime.description }}</p>
          <p class="demo-explanation">
            当前各集使用同一段自制星空片段演示播放功能，并非作品正片。进度、评论和弹幕仅保存在当前浏览器。
          </p>
        </section>
      </div>
      <aside class="watch-sidebar">
        <div class="watch-tabs" role="tablist" aria-label="播放侧栏">
          <button
            v-for="item in tabs"
            :id="`tab-${item.id}`"
            :key="item.id"
            role="tab"
            :tabindex="tab === item.id ? 0 : -1"
            @keydown="changeTab"
            :aria-selected="tab === item.id"
            :aria-controls="`panel-${item.id}`"
            :class="{ selected: tab === item.id }"
            @click="selectTab(item.id)"
          >
            {{ item.label }}
          </button>
        </div>
        <div
          v-if="tab === 'video'"
          id="panel-video"
          role="tabpanel"
          aria-labelledby="tab-video"
          class="sidebar-content"
        >
          <p class="eyebrow">NOW PLAYING · 放映中</p>
          <h2>{{ data.anime.title }}</h2>
          <RouterLink class="sidebar-detail-link" :to="`/anime/${data.anime.id}`"
            >番剧详情<ArrowUpRight :size="17"
          /></RouterLink>
          <h3>选集</h3>
          <p class="sidebar-caption">播放源：本地演示片段</p>
          <EpisodePicker :episodes="data.episodes" :active-id="data.episode.id" />
          <h3 class="recommend-heading"><span class="section-mark"></span>猜你喜欢</h3>
          <div class="sidebar-recommendations">
            <AnimeCard v-for="anime in recommended" :key="anime.id" :anime="anime" />
          </div>
        </div>
        <div
          v-else-if="tab === 'comments'"
          id="panel-comments"
          role="tabpanel"
          aria-labelledby="tab-comments"
          class="sidebar-content"
        >
          <h2>这一集，聊聊吧</h2>
          <p class="sidebar-caption">本机讨论演示 · 第{{ data.episode.number }}集</p>
          <form class="comment-form" @submit.prevent="addComment">
            <label for="comment-input">你的看法</label
            ><textarea
              id="comment-input"
              v-model="commentText"
              maxlength="500"
              placeholder="写下你的感受…"
              rows="4"
            ></textarea>
            <div>
              <span>{{ commentText.length }}/500</span
              ><button class="primary-button" :disabled="!commentText.trim()" type="submit">发表评论</button>
            </div>
          </form>
          <p v-if="!comments.length" class="sidebar-empty">
            <MessageSquare :size="28" />还没有留言，写下第一条感想吧。
          </p>
          <article
            v-for="comment in comments.slice((commentPage - 1) * 20, commentPage * 20)"
            :key="comment.id"
            class="comment-item"
          >
            <header>
              <strong>本机访客</strong
              ><button class="icon-button" aria-label="删除这条评论" @click="removeComment(comment.id)">
                <Trash2 :size="15" />
              </button>
            </header>
            <p>{{ comment.text }}</p>
            <time>{{ new Date(comment.createdAt).toLocaleString('zh-CN') }}</time>
          </article>
          <nav v-if="comments.length > 20" class="comment-pagination" aria-label="评论分页">
            <button :disabled="commentPage === 1" @click="commentPage--">上一页</button
            ><span>{{ commentPage }} / {{ Math.ceil(comments.length / 20) }}</span
            ><button :disabled="commentPage * 20 >= comments.length" @click="commentPage++">下一页</button>
          </nav>
        </div>
        <div v-else id="panel-blocked" role="tabpanel" aria-labelledby="tab-blocked" class="sidebar-content">
          <h2>让弹幕更合心意</h2>
          <p class="sidebar-caption">包含关键词的弹幕将不再显示，仅影响当前浏览器。</p>
          <form class="keyword-form" @submit.prevent="addKeyword">
            <label for="keyword">屏蔽关键词</label>
            <div>
              <input id="keyword" v-model="keyword" maxlength="20" placeholder="输入关键词" /><button
                class="primary-button"
                :disabled="!keyword.trim()"
                type="submit"
              >
                添加
              </button>
            </div>
          </form>
          <p class="sidebar-caption">{{ blocked.length }}/50 个关键词</p>
          <div class="blocked-words">
            <button
              v-for="word in blocked"
              :key="word"
              :aria-label="`移除屏蔽词${word}`"
              @click="removeKeyword(word)"
            >
              {{ word }}<X :size="14" />
            </button>
          </div>
          <p v-if="!blocked.length" class="sidebar-empty">还没有添加屏蔽词。</p>
        </div>
        <p v-if="message" class="sidebar-message" role="status">{{ message }}</p>
      </aside>
    </div>
  </section>
  <section v-else class="empty-state">
    <h1>剧集暂不可用</h1>
    <p>请返回作品页面选择可播放的剧集。</p>
    <RouterLink to="/anime" class="primary-button">浏览番剧</RouterLink>
  </section>
</template>

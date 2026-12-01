<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Clock3, Play, Trash2 } from '@lucide/vue'
import { useHistory, storageWarning } from '../composables/localPlayback'
import { getPlayback } from '../api/playback'
import { formatTime } from '../utils/playback'
const history = useHistory()
const dialog = ref<HTMLDialogElement>()
const confirmButton = ref<HTMLButtonElement>()
const clearButton = ref<HTMLButtonElement>()
const rows = computed(() =>
  history.progress.value.map((progress) => ({ progress, data: getPlayback(progress.episodeId) })),
)
function showClear() {
  dialog.value?.showModal()
  confirmButton.value?.focus()
}
function closeClear() {
  dialog.value?.close()
  clearButton.value?.focus()
}
function clear() {
  history.clear()
  closeClear()
}
onMounted(() => {
  document.title = '观看历史 · AniOps'
})
</script>
<template>
  <section class="history-page">
    <div class="page-heading">
      <div>
        <p class="eyebrow">WATCH HISTORY · 观看足迹</p>
        <h1>好故事，接着看<span class="heading-dot">.</span></h1>
        <p class="page-description">保留当前浏览器最近50集的观看记录。</p>
      </div>
      <button ref="clearButton" class="reset-button" :disabled="!rows.length" @click="showClear">
        <Trash2 :size="16" />清空历史
      </button>
    </div>
    <p v-if="storageWarning" role="alert" class="storage-warning">{{ storageWarning }}</p>
    <div v-if="rows.length" class="history-list">
      <article v-for="row in rows" :key="row.progress.episodeId" class="history-item">
        <div class="history-thumbnail">
          <img v-if="row.data" :src="row.data.episode.poster" alt="原创星空演示片段" /><Clock3
            v-else
            :size="28"
          />
        </div>
        <div class="history-copy">
          <h2>{{ row.data?.anime.title ?? '作品已不可用' }}</h2>
          <p>
            {{ row.data?.episode.title ?? '无法继续播放' }}
            <span
              >· {{ row.progress.completed ? '已看完' : `看到 ${formatTime(row.progress.position)}` }}</span
            >
          </p>
          <progress
            :value="row.progress.position"
            :max="row.progress.duration"
            aria-label="已观看进度"
          ></progress
          ><time>{{ new Date(row.progress.updatedAt).toLocaleString('zh-CN') }}</time>
        </div>
        <div class="history-actions">
          <RouterLink v-if="row.data" :to="`/watch/${row.data.episode.id}`" class="primary-button"
            ><Play :size="15" />{{ row.progress.completed ? '重新观看' : '继续观看' }}</RouterLink
          ><button
            class="icon-button"
            :aria-label="`删除${row.data?.episode.title ?? '不可用剧集'}的记录`"
            @click="history.remove(row.progress.episodeId)"
          >
            <Trash2 :size="17" />
          </button>
        </div>
      </article>
    </div>
    <div v-else class="empty-state">
      <Clock3 :size="38" />
      <h2>还没有留下观看足迹</h2>
      <p>播放一段喜欢的故事，下次从这里继续。</p>
      <RouterLink to="/anime/1" class="primary-button">体验本地播放</RouterLink>
    </div>
    <dialog
      ref="dialog"
      class="confirm-dialog"
      aria-labelledby="clear-history-title"
      @close="clearButton?.focus()"
    >
      <h2 id="clear-history-title">清空观看历史？</h2>
      <p>将移除当前浏览器的全部观看进度，评论和弹幕会保留。</p>
      <div>
        <button ref="confirmButton" class="secondary-button" @click="closeClear">取消</button
        ><button class="primary-button" @click="clear">确认清空</button>
      </div>
    </dialog>
  </section>
</template>

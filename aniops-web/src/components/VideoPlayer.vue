<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  PictureInPicture2,
  PanelTop,
  Settings2,
  MessageSquare,
  Send,
} from '@lucide/vue'
import type { Danmaku, Episode } from '../types/playback'
import { danmakuColors, danmakuPositions, storageWarning, useHistory } from '../composables/localPlayback'
import { readPreference, savePreference } from '../composables/preferences'
import { formatTime } from '../utils/playback'
import DanmakuLayer from './DanmakuLayer.vue'

const props = defineProps<{
  episode: Episode
  title: string
  previous?: string
  next?: string
  danmaku: Danmaku[]
  blocked: string[]
}>()
const emit = defineEmits<{ navigate: [id: string]; send: [item: Omit<Danmaku, 'id'>] }>()
const root = ref<HTMLElement>()
const video = ref<HTMLVideoElement>()
const history = useHistory()
const saved = history.progress.value.find(
  (item) => item.episodeId === props.episode.id && item.resourceVersion === props.episode.resourceVersion,
)
const resumePosition = ref(saved && !saved.completed && saved.position > 1 ? saved.position : 0)
const ready = ref(false)
const playing = ref(false)
const buffering = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const volume = ref(1)
const muted = ref(false)
const rate = ref(1)
const failure = ref('')
const notice = ref('')
const theater = ref(false)
const fullscreen = ref(false)
const pipAvailable = ref(false)
const settingsOpen = ref(false)
const enabled = ref(readPreference('danmaku-enabled', 'true') !== 'false')
const storedOpacity = Number(readPreference('danmaku-opacity', '85'))
const opacity = ref(Number.isFinite(storedOpacity) ? Math.min(100, Math.max(25, storedOpacity)) : 85)
const storedSize = Number(readPreference('danmaku-size', '22'))
const fontSize = ref([18, 22, 28].includes(storedSize) ? storedSize : 22)
const text = ref('')
const color = ref('#ffffff')
const position = ref<Danmaku['position']>('scroll')
const canFullscreen = computed(() => document.fullscreenEnabled)
let frame = 0
let lastSaved = 0
let interacted = false
let disposed = false
let lastSent = 0
let timer: ReturnType<typeof setInterval> | undefined

function persist(ended = false) {
  const el = video.value
  if (interacted && el && Number.isFinite(el.duration) && !resumePosition.value)
    history.save(props.episode.id, props.episode.resourceVersion, el.currentTime, el.duration, ended)
}
function frameLoop() {
  const el = video.value
  if (!el || disposed) return
  currentTime.value = el.currentTime
  if (!el.paused && !el.ended) frame = requestAnimationFrame(frameLoop)
}
function onPlay() {
  playing.value = true
  buffering.value = false
  interacted = true
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(frameLoop)
}
function onPause() {
  playing.value = false
  cancelAnimationFrame(frame)
  persist()
}
function onEnded() {
  playing.value = false
  persist(true)
}
function onTime() {
  if (video.value) currentTime.value = video.value.currentTime
}
function onMetadata() {
  if (!video.value) return
  const d = video.value.duration
  if (Number.isFinite(d) && d > 0) {
    duration.value = d
    ready.value = true
    failure.value = ''
  }
}
function onError() {
  failure.value = '视频加载失败，请检查文件或重试。'
  buffering.value = false
  playing.value = false
  ready.value = false
}
async function togglePlay() {
  const el = video.value
  if (!el || !ready.value) return
  if (!el.paused) {
    el.pause()
    return
  }
  if (resumePosition.value) chooseResume(false)
  try {
    await el.play()
  } catch {
    if (!disposed) notice.value = '播放未能开始，请再次点击播放。'
  }
}
function seek(value: number) {
  if (!video.value || !ready.value) return
  resumePosition.value = 0
  interacted = true
  video.value.currentTime = Math.max(0, Math.min(value, duration.value))
  currentTime.value = video.value.currentTime
  persist()
}
function chooseResume(continueWatching: boolean) {
  const value = continueWatching ? resumePosition.value : 0
  resumePosition.value = 0
  seek(value)
}
function onVolume() {
  if (!video.value) return
  volume.value = video.value.volume
  muted.value = video.value.muted
}
function setVolume(value: number) {
  if (video.value) {
    video.value.volume = value
    video.value.muted = value === 0
  }
}
function toggleMute() {
  if (video.value) video.value.muted = !video.value.muted
}
function setRate(value: number) {
  if (video.value) {
    video.value.playbackRate = value
    rate.value = value
  }
}
function toggleDanmaku() {
  enabled.value = !enabled.value
  savePreference('danmaku-enabled', String(enabled.value))
}
function saveSettings() {
  savePreference('danmaku-opacity', String(opacity.value))
  savePreference('danmaku-size', String(fontSize.value))
}
async function toggleFullscreen() {
  notice.value = ''
  try {
    if (document.fullscreenElement === root.value) await document.exitFullscreen()
    else await root.value?.requestFullscreen()
  } catch {
    notice.value = '当前浏览器无法进入全屏，请使用网页全屏。'
  }
}
async function togglePip() {
  notice.value = ''
  try {
    if (document.pictureInPictureElement) await document.exitPictureInPicture()
    else await video.value?.requestPictureInPicture()
  } catch {
    notice.value = '当前视频暂时无法进入画中画。'
  }
}
function syncFullscreen() {
  fullscreen.value = document.fullscreenElement === root.value
}
function navigate(id?: string) {
  if (id) {
    persist()
    emit('navigate', id)
  }
}
function sendDanmaku() {
  const value = text.value.trim()
  if (!value || !ready.value) return
  if (Date.now() - lastSent < 3000) {
    notice.value = '请稍等3秒后再发送弹幕。'
    return
  }
  if (props.danmaku.length >= 500) {
    notice.value = '本集已达到500条本地弹幕上限。'
    return
  }
  emit('send', {
    text: value.slice(0, 100),
    time: currentTime.value,
    position: position.value,
    color: color.value,
  })
  text.value = ''
  lastSent = Date.now()
  notice.value = storageWarning.value || '弹幕已保存在本机。'
}
function keyboard(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  if (target.closest('input, textarea, select, button, a, [contenteditable]')) return
  const key = event.key.toLowerCase()
  if (key === 'escape') {
    theater.value = false
    settingsOpen.value = false
    return
  }
  if (![' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'm', 'f'].includes(key)) return
  event.preventDefault()
  if (key === ' ') void togglePlay()
  else if (key === 'arrowleft') seek(currentTime.value - 10)
  else if (key === 'arrowright') seek(currentTime.value + 10)
  else if (key === 'arrowup') setVolume(Math.min(1, volume.value + 0.1))
  else if (key === 'arrowdown') setVolume(Math.max(0, volume.value - 0.1))
  else if (key === 'm') toggleMute()
  else if (key === 'f') void toggleFullscreen()
}
function exitTheater(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    theater.value = false
    settingsOpen.value = false
  }
}
function retry() {
  failure.value = ''
  ready.value = false
  video.value?.load()
}
function visibilitySave() {
  if (document.visibilityState === 'hidden') persist()
}
onMounted(() => {
  pipAvailable.value = Boolean(document.pictureInPictureEnabled && video.value?.requestPictureInPicture)
  document.addEventListener('fullscreenchange', syncFullscreen)
  document.addEventListener('keydown', exitTheater)
  document.addEventListener('visibilitychange', visibilitySave)
  window.addEventListener('pagehide', persistOnHide)
  timer = setInterval(() => {
    if (playing.value && Date.now() - lastSaved >= 15000) {
      persist()
      lastSaved = Date.now()
    }
  }, 1000)
})
function persistOnHide() {
  persist()
}
onBeforeUnmount(() => {
  persist()
  disposed = true
  cancelAnimationFrame(frame)
  clearInterval(timer)
  video.value?.pause()
  if (document.pictureInPictureElement === video.value) void document.exitPictureInPicture().catch(() => {})
  document.removeEventListener('fullscreenchange', syncFullscreen)
  document.removeEventListener('keydown', exitTheater)
  document.removeEventListener('visibilitychange', visibilitySave)
  window.removeEventListener('pagehide', persistOnHide)
})
</script>

<template>
  <section
    ref="root"
    class="video-player"
    :class="{ theater }"
    aria-label="视频播放器"
    tabindex="0"
    @keydown="keyboard"
  >
    <div class="video-stage">
      <video
        ref="video"
        :src="episode.src"
        :poster="episode.poster"
        preload="metadata"
        playsinline
        aria-label="AniOps 本地演示视频"
        @loadedmetadata="onMetadata"
        @durationchange="onMetadata"
        @play="onPlay"
        @pause="onPause"
        @timeupdate="onTime"
        @seeking="onTime"
        @seeked="onTime"
        @waiting="buffering = true"
        @playing="buffering = false"
        @canplay="buffering = false"
        @volumechange="onVolume"
        @error="onError"
        @ended="onEnded"
      />
      <div class="video-topline">
        <div>
          <strong>{{ title }}</strong
          ><span
            >篇章 {{ episode.season }} · {{ String(episode.number).padStart(2, '0') }} / 本地演示片段</span
          >
        </div>
        <span class="speed-badge">{{ rate }}×</span>
      </div>
      <DanmakuLayer
        :items="danmaku"
        :time="currentTime"
        :enabled="enabled"
        :blocked="blocked"
        :opacity="opacity"
        :font-size="fontSize"
      />
      <div v-if="failure" class="video-message" role="alert">
        <p>{{ failure }}</p>
        <button class="primary-button" @click="retry">重试视频</button>
      </div>
      <div v-else-if="resumePosition && ready" class="resume-prompt">
        <span>上次看到 {{ formatTime(resumePosition) }}</span
        ><button @click="chooseResume(true)">继续观看</button
        ><button @click="chooseResume(false)">从头播放</button>
      </div>
      <button v-else-if="ready && !playing" class="central-play" aria-label="开始播放" @click="togglePlay">
        <Play :size="32" />
      </button>
      <span v-if="buffering || (!ready && !failure)" class="buffering-label" role="status">{{
        buffering ? '缓冲中…' : '正在加载视频…'
      }}</span>
    </div>
    <div class="player-controls">
      <div class="seek-row">
        <time>{{ formatTime(currentTime) }}</time
        ><input
          aria-label="播放进度"
          type="range"
          min="0"
          :max="duration || 1"
          step="0.1"
          :value="currentTime"
          :disabled="!ready"
          @input="seek(Number(($event.target as HTMLInputElement).value))"
        /><time>{{ formatTime(duration) }}</time>
      </div>
      <div class="controls-row">
        <button
          class="player-button play-control"
          :aria-label="playing ? '暂停' : '播放'"
          :disabled="!ready"
          @click="togglePlay"
        >
          <Pause v-if="playing" :size="20" /><Play v-else :size="20" />
        </button>
        <button class="player-button" aria-label="上一集" :disabled="!previous" @click="navigate(previous)">
          <SkipBack :size="18" />
        </button>
        <button class="player-button" aria-label="下一集" :disabled="!next" @click="navigate(next)">
          <SkipForward :size="18" />
        </button>
        <button
          class="player-button"
          aria-label="快退10秒"
          :disabled="!ready"
          @click="seek(currentTime - 10)"
        >
          <RotateCcw :size="18" /><small>10</small>
        </button>
        <button
          class="player-button"
          aria-label="快进10秒"
          :disabled="!ready"
          @click="seek(currentTime + 10)"
        >
          <RotateCw :size="18" /><small>10</small>
        </button>
        <div class="control-spacer"></div>
        <button class="player-button" :aria-label="muted ? '取消静音' : '静音'" @click="toggleMute">
          <VolumeX v-if="muted || volume === 0" :size="18" /><Volume2 v-else :size="18" />
        </button>
        <input
          class="volume-slider"
          aria-label="音量"
          type="range"
          min="0"
          max="1"
          step="0.05"
          :value="muted ? 0 : volume"
          @input="setVolume(Number(($event.target as HTMLInputElement).value))"
        />
        <select
          aria-label="播放速度"
          :value="rate"
          @change="setRate(Number(($event.target as HTMLSelectElement).value))"
        >
          <option v-for="value in [0.5, 1, 1.25, 1.5, 2]" :key="value" :value="value">{{ value }}×</option>
        </select>
        <button
          class="player-button"
          aria-label="弹幕显示"
          :aria-pressed="enabled"
          :class="{ 'control-active': enabled }"
          @click="toggleDanmaku"
        >
          <MessageSquare :size="18" />
        </button>
        <button
          class="player-button"
          aria-label="播放器设置"
          :aria-expanded="settingsOpen"
          aria-controls="player-settings"
          @click="settingsOpen = !settingsOpen"
        >
          <Settings2 :size="18" />
        </button>
        <button
          class="player-button pip-button"
          aria-label="画中画"
          :disabled="!pipAvailable || !ready"
          :title="pipAvailable ? '画中画' : '当前浏览器不支持画中画'"
          @click="togglePip"
        >
          <PictureInPicture2 :size="18" />
        </button>
        <button
          class="player-button"
          :aria-label="theater ? '退出网页全屏' : '网页全屏'"
          :aria-pressed="theater"
          @click="theater = !theater"
        >
          <PanelTop :size="18" />
        </button>
        <button
          class="player-button"
          :aria-label="fullscreen ? '退出播放器全屏' : '播放器全屏'"
          :disabled="!canFullscreen"
          :title="canFullscreen ? '全屏' : '当前浏览器不支持全屏'"
          @click="toggleFullscreen"
        >
          <Minimize v-if="fullscreen" :size="18" /><Maximize v-else :size="18" />
        </button>
      </div>
      <form class="danmaku-form" @submit.prevent="sendDanmaku">
        <input
          v-model="text"
          aria-label="弹幕内容"
          placeholder="发个弹幕，记录这一刻…"
          maxlength="100"
          :disabled="!ready"
        /><select v-model="color" aria-label="弹幕颜色">
          <option v-for="(value, index) in danmakuColors" :key="value" :value="value">
            {{ ['白色', '黄色', '红色', '粉色', '蓝色', '绿色'][index] }}
          </option></select
        ><select v-model="position" aria-label="弹幕位置">
          <option v-for="(value, index) in danmakuPositions" :key="value" :value="value">
            {{ ['滚动', '顶部', '底部'][index] }}
          </option></select
        ><button
          class="player-button play-control"
          type="submit"
          aria-label="发送弹幕"
          :disabled="!ready || !text.trim()"
        >
          <Send :size="18" />
        </button>
      </form>
      <div v-if="settingsOpen" id="player-settings" class="player-settings">
        <label
          >弹幕透明度 {{ opacity }}%<input
            v-model.number="opacity"
            type="range"
            min="25"
            max="100"
            aria-label="弹幕透明度"
            @input="saveSettings" /></label
        ><label
          >弹幕字号<select v-model.number="fontSize" @change="saveSettings">
            <option :value="18">小</option>
            <option :value="22">中</option>
            <option :value="28">大</option>
          </select></label
        >
      </div>
      <p v-if="notice" class="player-notice" role="status">{{ notice }}</p>
    </div>
  </section>
</template>

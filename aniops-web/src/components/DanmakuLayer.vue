<script setup lang="ts">
import { computed } from 'vue'
import type { Danmaku } from '../types/playback'
import { matchesBlockedWord } from '../utils/playback'
const props = defineProps<{
  items: Danmaku[]
  time: number
  enabled: boolean
  blocked: string[]
  opacity: number
  fontSize: number
}>()
const visible = computed(() =>
  props.enabled
    ? props.items
        .filter(
          (item) =>
            item.time <= props.time &&
            props.time - item.time < 6 &&
            !matchesBlockedWord(item.text, props.blocked),
        )
        .sort((a, b) => a.time - b.time || a.id.localeCompare(b.id))
        .slice(-30)
    : [],
)
function style(item: Danmaku, index: number) {
  const progress = (props.time - item.time) / 6
  const fixed = item.position !== 'scroll'
  const lane = index % 5
  return {
    color: item.color,
    opacity: props.opacity / 100,
    fontSize: `${props.fontSize}px`,
    left: fixed ? '50%' : `${100 - progress * 100}%`,
    top: item.position === 'bottom' ? undefined : `${16 + lane * 8}%`,
    bottom: item.position === 'bottom' ? `${18 + lane * 8}%` : undefined,
    transform: fixed ? 'translateX(-50%)' : `translateX(-${progress * 100}%)`,
  }
}
</script>
<template>
  <div class="danmaku-layer" aria-hidden="true">
    <span v-for="(item, index) in visible" :key="item.id" class="danmaku-item" :style="style(item, index)">{{
      item.text
    }}</span>
  </div>
</template>

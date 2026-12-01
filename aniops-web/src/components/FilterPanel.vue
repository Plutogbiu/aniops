<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronDown, SlidersHorizontal } from '@lucide/vue'
import { formatOptions, sourceOptions, tagOptions, yearOptions } from '../api/library'
import { readPreference, savePreference } from '../composables/preferences'
import type { LibraryQuery } from '../types/anime'
const props = defineProps<{ query: LibraryQuery }>()
const emit = defineEmits<{ change: [key: keyof LibraryQuery, value: string] }>()
const open = ref(readPreference('filters-open', 'false') === 'true')
watch(open, value => savePreference('filters-open', String(value)))
const count = computed(() => ['year', 'quarter', 'tag', 'format', 'source'].filter(key => props.query[key as keyof LibraryQuery] !== '').length)
const labels = (items: string[]) => items.map(value => ({ value, label: value }))
const groups: Array<{ key: keyof LibraryQuery; label: string; options: Array<{ value: string; label: string }> }> = [
  { key: 'sort', label: '排序', options: [{ value: 'latest', label: '最新' }, { value: 'popular', label: '最热' }, { value: 'rating', label: '评分' }] },
  { key: 'year', label: '年份', options: [{ value: '', label: '全部' }, ...labels(yearOptions), { value: 'unknown', label: '未知' }] },
  { key: 'quarter', label: '季度', options: [{ value: '', label: '全部' }, { value: '1', label: '一月' }, { value: '4', label: '四月' }, { value: '7', label: '七月' }, { value: '10', label: '十月' }] },
  { key: 'tag', label: '类型', options: [{ value: '', label: '全部' }, ...labels(tagOptions)] },
  { key: 'format', label: '版本', options: [{ value: '', label: '全部' }, ...labels(formatOptions)] },
  { key: 'source', label: '原作', options: [{ value: '', label: '全部' }, ...labels(sourceOptions)] },
]
</script>

<template>
  <section class="filter-panel" aria-label="番剧筛选">
    <button class="filter-toggle" :aria-expanded="open" aria-controls="filter-options" @click="open = !open">
      <SlidersHorizontal :size="18" /><strong>番剧筛选</strong><span v-if="count" class="filter-count">{{ count }}</span><span class="filter-toggle-hint">{{ open ? '收起筛选' : '从这里，找到你的下一部' }}</span><ChevronDown :size="19" class="filter-chevron" :class="{ expanded: open }" />
    </button>
    <div v-if="open" id="filter-options" class="filter-options">
      <div v-for="group in groups" :key="group.key" class="filter-row" role="group" :aria-label="group.label">
        <span class="filter-label">{{ group.label }}</span>
        <div class="filter-chips"><button v-for="option in group.options" :key="option.value" class="filter-chip" :class="{ selected: query[group.key] === option.value }" :aria-pressed="query[group.key] === option.value" @click="emit('change', group.key, option.value)">{{ option.label }}</button></div>
      </div>
    </div>
  </section>
</template>

<template>
  <div class="space-y-2 mb-4">
    <div
      v-if="filter.keywords.length > 0"
      class="flex flex-wrap gap-1"
    >
      <span
        v-for="(keyword, i) in filter.keywords"
        :key="i"
        class="max-w-full break-words px-2 py-1 rounded-md text-xs font-medium bg-slate-700 text-slate-300"
      >
        {{ keyword }}
      </span>
    </div>

    <div
      v-if="filter.priceRange"
      class="flex items-center text-sm text-slate-400"
    >
      <TagIcon class="w-4 h-4 mr-1" />
      <span>{{ filter.priceRange }}</span>
    </div>
    <div
      v-if="filter.location"
      class="flex items-center text-sm text-slate-400 "
    >
      <MapPinIcon class="w-4 h-4 mr-1" />
      <span>{{ filter.location }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { MapPinIcon, TagIcon } from 'lucide-vue-next'
import type { FilterFace } from '~/types/FilterType'

defineProps<{ filter: FilterFace }>()
</script>

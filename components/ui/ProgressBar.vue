<template>
  <div class="relative w-full">
    <!-- Progress bar container -->
    <div class="flex items-center justify-between mb-3">
      <span class="text-sm font-medium text-gray-500">{{ startLabel }}</span>
      <div>
        <UiTooltipHover
          :text="endTooltip"
          class="!justify-end"
        >
          <span class="text-sm font-medium text-gray-500">{{ endLabel }}</span>
        </UiTooltipHover>
      </div>
    </div>

    <div class="relative h-5 bg-slate-700 rounded-full overflow-hidden border-1">
      <div
        class="h-full rounded-full transition-all duration-300 ease-in-out bg-gradient-to-r from-indigo-500 to-purple-600"
        :style="{ width: `${progressPercentage}%` }"
      />
      <span class="absolute inset-0 flex items-center justify-center text-xs font-medium text-white">
        {{ progress }} ({{ Math.round(progressPercentage) }}%)
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface ProgressBarProps {
  progress: number
  min?: number
  max?: number
  startLabel?: string
  endLabel?: string
  endTooltip?: string
}

const props = withDefaults(defineProps<ProgressBarProps>(), {
  min: 0,
  max: 100,
  startLabel: '0',
  endLabel: '100%',
  color: 'primary',
  showPercentage: true,
  endTooltip: '',
})

// Calculate progress percentage within bounds
const progressPercentage = computed(() => {
  const range = props.max - props.min
  if (range <= 0)
    return 0
  const adjustedProgress = Math.max(props.min, Math.min(props.max, props.progress))
  return ((adjustedProgress - props.min) / range) * 100
})
</script>

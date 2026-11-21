<template>
  <div
    v-if="loading || error || url"
    class="mt-3 rounded-xl border border-slate-700 bg-slate-900/40 p-3"
    data-testid="reference-card"
    aria-live="polite"
  >
    <p
      v-if="loading"
      class="flex items-center gap-2 text-sm text-slate-300"
    >
      <UiIcon name="svg-spinners:90-ring-with-bg" />
      {{ $t('filterTree.reference.loading') }}
    </p>
    <p
      v-else-if="error"
      class="break-words text-sm text-rose-300"
      role="alert"
    >
      {{ error }}
    </p>
    <div
      v-if="url && !loading"
      class="flex items-center gap-3"
    >
      <img
        v-if="image"
        :src="image"
        alt=""
        class="size-12 shrink-0 rounded-lg object-cover"
      >
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-medium text-slate-100">
          {{ title || host }}
        </p>
        <p class="text-xs text-slate-400">
          {{ $t('filterTree.reference.from', { host }) }}
        </p>
      </div>
      <a
        :href="url"
        target="_blank"
        rel="noopener noreferrer"
        class="flex size-10 shrink-0 items-center justify-center rounded-md hover:bg-slate-700"
        :aria-label="$t('filterTree.reference.open')"
        :title="$t('filterTree.reference.open')"
      >
        <UiIcon name="tabler:external-link" />
      </a>
      <button
        type="button"
        class="flex size-10 shrink-0 items-center justify-center rounded-md hover:bg-slate-700"
        :aria-label="$t('filterTree.reference.remove')"
        :title="$t('filterTree.reference.remove')"
        @click="$emit('remove')"
      >
        <UiIcon name="tabler:x" />
      </button>
    </div>
    <div
      v-if="manualCardmarket && !loading"
      class="mt-3 space-y-2"
      data-testid="cardmarket-manual-reference"
    >
      <p class="text-sm text-slate-300">
        {{ $t('filterTree.reference.cardmarketManualHelp') }}
      </p>
      <label class="block text-sm text-slate-300">
        {{ $t('filterTree.reference.manualPrice') }}
        <input
          v-model="manualPrice"
          type="number"
          min="0.01"
          step="0.01"
          class="mt-1 block w-full rounded-lg border border-slate-600 bg-slate-700 p-2 text-white"
        >
      </label>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          :disabled="!validManualPrice"
          class="min-h-10 rounded-lg bg-indigo-600 px-3 text-sm text-white disabled:opacity-50"
          @click="$emit('manual-price', Number(manualPrice))"
        >
          {{ $t('filterTree.reference.applyManualPrice') }}
        </button>
        <button
          type="button"
          class="min-h-10 px-3 text-sm text-indigo-300 underline"
          @click="$emit('retry')"
        >
          {{ $t('filterTree.reference.retry') }}
        </button>
      </div>
      <p
        v-if="referencePrice > 0"
        role="status"
        class="text-sm text-green-300"
      >
        {{ $t('filterTree.reference.manualPriceSaved', { price: referencePrice }) }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { referenceHost } from '~/utils/referencePreview'

const props = withDefaults(defineProps<{ url: string, title: string, image?: string, loading: boolean, error: string, manualCardmarket?: boolean, referencePrice?: number }>(), { manualCardmarket: false, referencePrice: 0 })
defineEmits<{ (e: 'remove' | 'retry'): void, (e: 'manual-price', price: number): void }>()

const manualPrice = ref<number | string>(props.referencePrice || '')
watch(() => [props.url, props.referencePrice], () => {
  manualPrice.value = props.referencePrice || ''
})
const validManualPrice = computed(() => Number.isFinite(Number(manualPrice.value)) && Number(manualPrice.value) > 0)

const host = computed(() => referenceHost(props.url))
</script>

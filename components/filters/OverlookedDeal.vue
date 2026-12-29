<template>
  <div class="w-full flex flex-col gap-2 text-sm">
    <label class="flex items-center gap-2 font-medium">
      <input
        type="checkbox"
        :checked="!!model"
        class="accent-indigo-500"
        @change="model = model ? '' : 'auto'"
      >
      {{ $t('overlookedDeal.title') }}
    </label>
    <template v-if="model">
      <p class="text-slate-400">
        {{ $t('overlookedDeal.hint') }}
      </p>
      <label class="flex flex-wrap items-center gap-2">
        {{ $t('overlookedDeal.usualPrice') }} {{ currency ? `(${currency})` : '' }}
        <input
          type="text"
          inputmode="decimal"
          :value="model === 'auto' ? '' : model"
          :disabled="!currency"
          :aria-invalid="!validOverlookedDeal(model, currency)"
          class="w-32 rounded-lg bg-gray-800 border border-gray-700 px-3 py-1.5 disabled:opacity-50"
          @input="model = ($event.target as HTMLInputElement).value.replace(',', '.') || 'auto'"
        >
      </label>
      <p class="text-slate-400">
        {{ $t(currency ? 'overlookedDeal.priceHint' : 'overlookedDeal.currencyHint') }}
      </p>
      <p
        v-if="!validOverlookedDeal(model, currency)"
        class="text-red-400"
      >
        {{ $t('overlookedDeal.invalidPrice') }}
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { validOverlookedDeal } from '~/utils/overlookedDeal'

defineProps<{ currency: string }>()
const model = defineModel<string>({ required: true })
</script>

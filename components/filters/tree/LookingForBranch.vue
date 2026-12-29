<template>
  <div>
    <FiltersTreeSearchOmnibox
      ref="omnibox"
      v-model="model.searchValue"
      @import-url="$emit('import-url', $event)"
      @open-photo="$emit('open-photo')"
    />

    <p
      v-if="interpretation"
      class="mt-2 text-sm text-slate-400"
      data-testid="interpretation"
      aria-live="polite"
    >
      {{ interpretationText }}
    </p>

    <slot />

    <FiltersTreeAttributeChips
      v-if="attributesSupported"
      v-model="model.attributes"
      :buckets="interpretation?.buckets ?? {}"
    />

    <FiltersKeywordFilter
      class="mt-4"
      :model-value="model.blacklist"
      :label="$t('filterTree.looking.neverInclude')"
      :footer="$t('addblacklistKeywords')"
      :place-holder="$t('addBlackListPressEnter')"
    />

    <div
      v-if="scamProtectionSupported && !model.passthrough.some(entry => entry.name === 'IsBlacklist' || entry.name === 'IsFlipNotification')"
      class="mt-4 max-w-md"
    >
      <label
        for="scam-protection"
        class="block text-sm font-medium"
      >{{ $t('filterTree.scamProtection.title') }}</label>
      <input
        id="scam-protection"
        v-model="model.scamProtection"
        type="range"
        min="0"
        max="3"
        step="1"
        class="min-h-8 w-full accent-indigo-400"
        :aria-valuetext="$t(`filterTree.scamProtection.${model.scamProtection}.label`)"
        aria-describedby="scam-protection-hint"
      >
      <div
        aria-hidden="true"
        class="flex justify-between gap-2 text-xs text-slate-400"
      >
        <span
          v-for="level in ['0', '1', '2', '3']"
          :key="level"
          :class="{ 'font-semibold text-indigo-200': model.scamProtection === level }"
        >{{ $t(`filterTree.scamProtection.${level}.label`) }}</span>
      </div>
      <p
        id="scam-protection-hint"
        class="mt-2 text-sm text-slate-300"
      >
        {{ $t(`filterTree.scamProtection.${model.scamProtection}.hint`) }}
      </p>
      <NuxtLink
        :to="localePath('/guides/scam-protection')"
        target="_blank"
        class="mt-1 inline-block text-sm text-indigo-300 underline hover:text-white"
      >
        {{ $t('filterTree.scamProtection.guide') }}
      </NuxtLink>
    </div>

    <FiltersOverlookedDeal
      v-if="model.passthrough.some(entry => entry.name === 'IsFlipNotification')"
      v-model="model.overlookedDeal"
      :currency="model.referenceCurrency"
      class="mt-4"
    />

    <FiltersTreeMoreOptions
      v-model="model"
      :kleinanzeigen-options="kleinanzeigenOptions"
      :photo-open="photoOpen"
      :suggest-context="suggestContext"
      @open-photo="$emit('open-reference-photo')"
    />
  </div>
</template>

<script setup lang="ts">
import type { ClientModelStringStringKeyValuePair as StringStringKeyValuePair } from '~/src/api-client'
import type { FilterInterpretation } from '~/composables/useFilterInterpretation'
import type { Filter } from '~/types/FilterType'

const model = defineModel<Filter>({ required: true })
const props = defineProps<{
  interpretation: FilterInterpretation | null
  attributesSupported: boolean
  scamProtectionSupported: boolean
  kleinanzeigenOptions?: StringStringKeyValuePair[] | null
  photoOpen: boolean
  suggestContext: { searchTerm: string, filterNames: string[] }
}>()
defineEmits<{
  (e: 'import-url', url: string): void
  (e: 'open-photo' | 'open-reference-photo'): void
}>()

const { t } = useI18n()
const localePath = useLocalePath()
const omnibox = ref<{ focus: () => void } | null>(null)

const interpretationText = computed(() => {
  const info = props.interpretation
  if (!info) return ''
  return info.category
    ? t('filterTree.looking.understoodIn', { name: info.name, category: info.category })
    : t('filterTree.looking.understood', { name: info.name })
})

defineExpose({ focus: () => omnibox.value?.focus() })
</script>

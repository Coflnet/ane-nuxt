<template>
  <div
    v-if="noAuctions"
    class="py-12 text-center"
  >
    <Icon
      name="tabler:search"
      class="size-9 text-white"
    />
    <UiHeaderLabel :label="$t('noAuctions')" />
    <UiFooterLabel :label="$t('tryAdjustedFilters')" />
    <NuxtLink
      :to="localePath('/filters')"
      class="mt-4 inline-block text-indigo-300 underline"
    >
      {{ $t('manageFilters') }}
    </NuxtLink>
  </div>

  <div
    v-if="loading"
    role="status"
    class="text-center text-sm text-slate-500 py-6 flex flex-col items-center mt-8"
  >
    <Icon
      name="svg-spinners:90-ring-with-bg"
      class="size-8 mb-2"
    />
    {{ $t('loadMoreAuctions') }}
  </div>
</template>

<script setup lang="ts">
import { Icon } from '#components'

defineProps({ noAuctions: Boolean, loading: Boolean })
const localePath = useLocalePath()
</script>

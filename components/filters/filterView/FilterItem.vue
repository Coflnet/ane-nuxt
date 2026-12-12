<template>
  <div>
    <FiltersFilterViewItemHeader :filter="filter" />
    <span
      v-if="filter.isFlipNotification"
      class="inline-block text-xs font-medium px-2 py-0.5 rounded bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 mb-2"
    >
      {{ $t('flipNotification') }}
    </span>
    <div
      v-if="filter.pausedForInactivity || filter.needsPushSetup"
      class="flex flex-col gap-2 mb-3 p-2 rounded border border-amber-500/30 bg-amber-500/10"
    >
      <div class="text-xs font-medium text-amber-300">
        <p v-if="filter.pausedForInactivity">
          {{ $t('filterPausedInactive') }}
        </p>
        <p v-if="filter.needsPushSetup">
          {{ $t('pushDeviceMissing') }}
        </p>
      </div>
      <UiButton
        primary
        class="self-start text-sm"
        :proccessing="reactivating"
        @on-click="reactivate"
      >
        {{ $t(filter.pausedForInactivity ? 'reactivateFilter' : 'enablePushHere') }}
      </UiButton>
    </div>
    <span
      v-if="filter.disabledByError"
      class="inline-block text-xs font-medium px-2 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/30 mb-2"
    >
      {{ $t('filterDisabledError') }}
    </span>
    <a
      :aria-label="$t('editFilter') + ' ' + filter.name"
      :href="editHref"
    >
      <FiltersFilterViewItemSettings :filter="filter" />
      <div class="flex items-center justify-between pt-3 border-t border-slate-700">
        <div class="flex items-center space-x-2">
          <span class="text-sm text-slate-500 dark:text-slate-400">{{ filter.matchCount }} {{ $t('matches') }}</span>
        </div>
      </div>
    </a>
  </div>
</template>

<script setup lang="ts">
import type { FilterFace } from '~/types/FilterType'

const { t } = useI18n()
const localePath = useLocalePath()
const filterStore = useFilterStore()

const props = defineProps<{ filter: FilterFace }>()

const connectPushNotifications = usePushNotifications()
const reactivating = ref(false)

async function reactivate() {
  if (reactivating.value) return
  const filter = props.filter
  reactivating.value = true
  try {
    const token = filter.needsPushSetup ? await connectPushNotifications() : undefined
    if (filter.needsPushSetup && !token) return
    await filterStore.reactivateFilter(filter.id, token)
    push.success(t(filter.pausedForInactivity ? 'filterReactivated' : 'alertSaved'))
  }
  catch {
    push.error(t('filterReactivateFailed'))
  }
  finally {
    reactivating.value = false
  }
}

const editHref = computed(() => localePath(`/filters/create?id=${filterStore.getSimplifiedFilters[props.filter.id ?? '']![1]}`))
</script>

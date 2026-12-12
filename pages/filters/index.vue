<template>
  <div>
    <div class="flex flex-col md:flex-row justify-between items-start mb-8">
      <div>
        <h1>
          <UiHeaderLabel
            :label="$t('filters')"
            :xl="true"
          />
        </h1>
        <UiFooterLabel :label="$t('manageFilters')" />
      </div>

      <div class="flex flex-wrap items-center gap-4 mt-4 md:mt-0">
        <NuxtLink
          :to="localePath({ path: '/filters/create', query: { mode: 'style' } })"
          class="text-indigo-300 underline"
        >
          {{ $t('styleSearch.title') }}
        </NuxtLink>
        <UiCreateFilterButton />
      </div>
    </div>

    <UiDefaultContainer class="p-6">
      <UiHeaderLabel :label="$t('yourFilters')" />

      <p
        v-if="loading"
        class="py-12 text-center"
        role="status"
      >
        {{ $t('loading') }}
      </p>
      <div
        v-else-if="failed"
        class="py-12 text-center"
        role="alert"
      >
        <p>{{ $t('filterLoadFailed') }}</p>
        <UiButton
          primary
          class="mt-4"
          @on-click="loadFilters"
        >
          {{ $t('retry') }}
        </UiButton>
      </div>
      <UiGrid
        v-else-if="filters.length > 0"
        :grid-size="3"
        class="mt-4"
        :grid-shink="true"
      >
        <div
          v-for="filter in filters"
          :key="filter.id"
          class="border border-slate-700 rounded-lg overflow-hidden hover:shadow-md transition-shadow p-4"
        >
          <FiltersFilterViewFilterItem :filter="filter" />
        </div>
      </UiGrid>

      <div
        v-else
        class="py-12 text-center"
      >
        <Icon
          name="tabler:file-sad"
          class="size-11 text-white"
        />
        <UiHeaderLabel :label="$t('noFilters')" />
        <UiFooterLabel :label="$t('tryCreatingFilters')" />
      </div>

      <div class="mt-4 text-center sm:text-left">
        <FiltersSuggestFilterDialog :context="{ searchTerm: '', filterNames: [] }" />
      </div>
    </UiDefaultContainer>
  </div>
</template>

<script setup lang="ts">
import type { FilterFace } from '~/types/FilterType'
import { isDisabledByError, isPausedForInactivity, parseSearchState } from '~/utils/filterState'
import { parseFilters } from '~/utils/filterWire'
import { nearPart, priceAnswer } from '~/utils/filterSummary'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const filterStore = useFilterStore()

function flipCategory(value: string) {
  if (!value.startsWith('["')) return ''
  try {
    const parsed = JSON.parse(value)
    return parsed.length === 1 && typeof parsed[0] === 'string' ? parsed[0] : ''
  }
  catch {
    return ''
  }
}

const filters = computed<FilterFace[]>(() => filterStore.getUserFilters.map((i) => {
  const criteria = parseFilters(i.filters ?? [])
  const isFlipNotification = i.filters?.some(f => f.name === 'IsFlipNotification') ?? false
  const category = isFlipNotification && flipCategory(i.filters?.find(f => f.name === 'ContainsKeyWord')?.value ?? '')
  const terms = category || criteria.keywords
    .map(group => group.filter(Boolean).join(` ${t('and')} `))
    .filter(Boolean).join(` ${t('or')} `)
  const state = parseSearchState(i.state)
  const target = i.target?.trim()
  return {
    matchCount: i.matchCount ?? 0,
    id: i.id ?? 0,
    name: i.name ?? '',
    marketplace: criteria.marketplace === 'all' ? '' : criteria.marketplace.split(',').join(', '),
    keywords: [criteria.searchValue.trim(), ...Object.values(criteria.attributes).flat(), terms].filter(Boolean),
    active: state.length === 0,
    needsPushSetup: i.targetType === 'FireBase' && (!target || target === '-') && state.every(flag => flag === 'DisabledInactive'),
    pausedForInactivity: isPausedForInactivity(i.state),
    disabledByError: isDisabledByError(i.state),
    priceRange: priceAnswer(criteria, t, locale.value),
    location: nearPart(criteria, t),
    isFlipNotification,
  }
}))

const user = useUserStore()
const auth = useFirebaseAuth()
const loading = ref(true)
const failed = ref(false)

async function loadFilters() {
  loading.value = true
  try {
    await user.checkAuth(auth!)
    failed.value = !await filterStore.loadFilters()
  }
  catch {
    failed.value = true
  }
  finally {
    loading.value = false
  }
}

onMounted(loadFilters)

useSeoMeta({
  title: () => t('aneFilters'),
  ogTitle: () => t('aneFilters'),
  description: () => t('filtersDescription'),
  ogDescription: () => t('filtersDescription'),
})
</script>

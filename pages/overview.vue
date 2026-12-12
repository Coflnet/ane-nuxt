<template>
  <div>
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
      <div>
        <h1>
          <UiHeaderLabel
            :label="$t('dashboard')"
            :xl="true"
          />
        </h1>
        <UiFooterLabel :label="$t('monitorAuctionAndFilters')" />
      </div>
      <UiCreateFilterButton />
    </div>

    <UiDefaultContainer
      v-if="filtersFailed || matchesFailed"
      class="mb-6 p-4 flex flex-wrap items-center justify-between gap-3"
    >
      <div role="alert">
        <p v-if="filtersFailed">
          {{ $t('filterLoadFailed') }}
        </p>
        <p v-if="matchesFailed">
          {{ $t('matchesLoadFailed') }}
        </p>
      </div>
      <UiButton
        primary
        :proccessing="loading"
        @on-click="loadDashboard"
      >
        {{ $t('retry') }}
      </UiButton>
    </UiDefaultContainer>
    <OverviewStats
      v-if="!loading && !filtersFailed && !matchesFailed"
      :filter-count="filterCount"
      :matched-auctions="stats.matchedAuctions"
      :notificationper-hour="stats.notificationperHour"
    />

    <OverviewRecentMatchTable
      v-if="!matchesFailed"
      :matches="listingStore.recentMatches"
      :title="$t('recentMatches')"
      :overview="true"
      :loading="loading"
    />

    <UiGrid :grid-size="2">
      <OverviewTopFilters
        v-if="!filtersFailed"
        :top-filters="topFilters"
      />
      <OverviewPremiumSearchesRemaining />
    </UiGrid>
    <OverviewReferedPopup v-model="openRefered" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useIsWebView } from '~/composable/useIsWebView'
import type { ClientModelFilterMatch as FilterMatch } from '~/src/api-client'

import type { TopFilter } from '~/types/FilterType'

const { t } = useI18n()

const openRefered = ref(false)

const loading = ref(true)
const filtersFailed = ref(false)
const matchesFailed = ref(false)

const stats = ref({ matchedAuctions: 0, notificationperHour: 0 })

const filterStore = useFilterStore()
const listingStore = useListingStore()
const user = useUserStore()
const auth = useFirebaseAuth()

const filterCount = computed(() => {
  return filterStore.filters.length
})

const topFilters = ref<{ [id: string]: TopFilter }>({})

function loadStats() {
  getAverageMatchesPerHour(listingStore.recentMatches)

  topFilters.value = {}
  let matches = 0
  for (const i of filterStore.getUserFilters) {
    matches += i.matchCount ?? 0
    if (!Object.hasOwn(topFilters.value, i.id ?? '')) {
      topFilters.value[String(i.id) as string] = {
        name: i.name ?? '',
        id: String(i.id),
        matches: i.matchCount ?? 0,
        keywords: [],
      }
    }
  }

  stats.value.matchedAuctions = matches
}

function getAverageMatchesPerHour(matches: FilterMatch[]) {
  if (matches.length < 2) {
    stats.value.notificationperHour = matches.length
    return
  }

  const timestamps = matches.map(m => new Date(m.matchedAt ?? ''))

  timestamps.sort((a, b) => a.getTime() - b.getTime())
  const first = timestamps[0]!.getTime()
  const last = timestamps[timestamps.length - 1]!.getTime()

  const hours = (last - first) / (1000 * 60 * 60)
  const safeHours = hours == 0 ? 1 : hours

  stats.value.notificationperHour = Math.round(matches.length / safeHours)
  return
}

async function loadDashboard() {
  const initial = !filtersFailed.value && !matchesFailed.value
  loading.value = true
  await user.checkAuth(auth!)
  const [filters, matches] = await Promise.allSettled([
    initial || filtersFailed.value ? filterStore.loadFilters() : true,
    initial || matchesFailed.value ? listingStore.loadMatches() : undefined,
  ])
  filtersFailed.value = filters.status === 'rejected' || !filters.value
  matchesFailed.value = matches.status === 'rejected'
  loadStats()
  loading.value = false
}

onMounted(async () => {
  await loadDashboard()
  if (!user.isWebView)
    user.isWebView = useIsWebView().value
})

useSeoMeta({
  title: () => t('aneDashboard'),
  ogTitle: () => t('aneDashboard'),
  description: () => t('overviewDescription'),
  ogDescription: () => t('overviewDescription'),
})
</script>

<template>
  <div>
    <div class="mb-8">
      <UiHeaderLabel :label="$t('matchedAuctions')" />
      <UiFooterLabel :label="$t('auctionMatchedToFilters')" />
    </div>
    <UiDefaultContainer class="p-3 sm:p-6">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          v-for="auction in loadedAuctions"
          :key="auction.matchedAt ?? undefined"
          class="min-w-0 max-sm:[overflow-wrap:anywhere] border border-slate-700 rounded-lg hover:shadow-md transition-shadow"
        >
          <AuctionsItem :auction="auction" />
        </div>
      </div>
      <AuctionsLoadingState
        :no-auctions="finished && !loadedAuctions.length"
        :loading="loading"
      />
      <div
        v-if="!loading && !finished && (failed || loadedAuctions.length)"
        class="mt-6 text-center"
      >
        <p
          v-if="failed"
          class="mb-3 text-rose-300"
          role="alert"
        >
          {{ $t('matchesLoadFailed') }}
        </p>
        <UiButton
          primary
          @on-click="loadMore"
        >
          {{ $t(failed ? 'retry' : 'loadMore') }}
        </UiButton>
      </div>
    </UiDefaultContainer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { defaultWindow, useInfiniteScroll } from '@vueuse/core'
import { useListingStore } from '@/stores/listing'
import type { ClientModelFilterMatch as FilterMatch } from '~/src/api-client'

const { t } = useI18n()
const listingStore = useListingStore()
const filterStore = useFilterStore()
const user = useUserStore()
const auth = useFirebaseAuth()
const loadedAuctions = ref<FilterMatch[]>([])
const loading = ref(false)
const failed = ref(false)
const finished = ref(false)

async function loadMore() {
  if (loading.value || finished.value) return
  loading.value = true
  failed.value = false
  try {
    const before = loadedAuctions.value.at(-1)?.matchedAt ?? undefined
    if (!before) {
      await user.checkAuth(auth!)
      if (user.token && !filterStore.getUserFilters.length)
        void filterStore.loadFilters().catch(error => console.error('Could not load filter labels', error))
    }

    const limit = before ? 21 : 6
    const page = await listingStore.fetchMatches(limit, before)
    const older = before ? page.filter(match => Date.parse(match.matchedAt ?? '') < Date.parse(before)) : page
    loadedAuctions.value.push(...older)
    finished.value = page.length < limit || !older.at(-1)?.matchedAt
  }
  catch {
    failed.value = true
  }
  finally {
    loading.value = false
  }
}

onMounted(loadMore)
useInfiniteScroll(defaultWindow, loadMore, {
  distance: 300,
  canLoadMore: () => !!loadedAuctions.value.length && !loading.value && !finished.value && !failed.value,
})

useSeoMeta({
  title: () => t('aneAuctions'),
  ogTitle: () => t('aneAuctions'),
  description: () => t('auctionsDescription'),
  ogDescription: () => t('auctionsDescription'),
})
</script>
